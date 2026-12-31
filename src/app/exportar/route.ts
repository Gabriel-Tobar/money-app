import { todos } from '@/banco/conexao';
import * as consultas from '@/banco/consultas';
import { diaCompleto, diaValido, hoje } from '@/lib/datas';
import { textos } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';

const TIPOS = { entrada: 'Entrada', saida: 'Gasto', transferencia: 'Transferência', fatura: 'Pagamento de fatura' } as const;

// Um texto começado por = + - @ viraria fórmula ao abrir na planilha.
const celula = (v: string) => `"${(/^[=+\-@\t]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

export async function GET(pedido: Request) {
  const u = await exigirUsuario();
  const q = new URL(pedido.url).searchParams;
  const periodo = (nome: string) => (diaValido(q.get(nome) ?? '') ? q.get(nome)! : undefined);

  if (q.get('formato') === 'json') {
    const tabela = (nome: string) => todos(`SELECT * FROM ${nome} WHERE usuario_id = ?`, u.id);
    const tudo = {
      exportado_em: new Date().toISOString(),
      observacao: 'Valores em centavos. Datas em AAAA-MM-DD.',
      perfil: { nome: u.nome, email: u.email, criado_em: u.criado_em, limite_mensal: consultas.limiteDoMes(u.id) },
      contas: tabela('contas'), cartoes: tabela('cartoes'), categorias: tabela('categorias'), recorrencias: tabela('recorrencias'),
      lancamentos: tabela('lancamentos'), orcamentos: tabela('orcamentos'), metas: tabela('metas'), metas_movimentos: consultas.movimentosDasMetas(u.id),
    };
    return arquivo(JSON.stringify(tudo, null, 2), 'application/json', `money-${hoje()}.json`);
  }

  // Cada idioma com a pontuação que a planilha dele espera: "1234,56" separado por ; ou "1234.56" separado por vírgula.
  const { t, dado, idioma } = await textos();
  const [separador, decimal] = idioma === 'en' ? [',', '.'] : [';', ','];
  const linhas = consultas.lancamentos(u.id, { de: periodo('de'), ate: periodo('ate') }, 1_000_000).map((l) => [
    diaCompleto(l.data), t(TIPOS[l.tipo]), celula(dado(l.descricao)), celula(dado(l.categoria_nome ?? '')), celula(l.cartao_nome ?? dado(l.conta_nome ?? '')), celula(dado(l.conta_destino_nome ?? '')),
    ((l.tipo === 'entrada' ? l.valor : -l.valor) / 100).toFixed(2).replace('.', decimal),
    l.pago_em ? t('Sim') : t('Não'), l.parcela_total ? t('{parte} de {total}', { parte: l.parcela_num!, total: l.parcela_total }) : '', celula(l.observacao ?? ''),
  ].join(separador));
  const cabecalho = [t('Data'), t('Tipo'), t('Descrição'), t('Categoria'), t('Conta ou cartão'), t('Conta de destino'), t('Valor'), t('Pago'), t('Parcela'), t('Observação')].join(separador);
  return arquivo(`\uFEFF${[cabecalho, ...linhas].join('\r\n')}`, 'text/csv', `money-${hoje()}.csv`);
}

const arquivo = (corpo: string, tipo: string, nome: string) =>
  new Response(corpo, { headers: { 'Content-Type': `${tipo}; charset=utf-8`, 'Content-Disposition': `attachment; filename="${nome}"`, 'Cache-Control': 'no-store' } });
