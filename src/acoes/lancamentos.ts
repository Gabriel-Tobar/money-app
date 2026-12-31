'use server';

import { revalidatePath } from 'next/cache';
import { escolhas } from '@/banco/aparelhos';
import { rodar, todos, transacao, um } from '@/banco/conexao';
import * as consultas from '@/banco/consultas';
import { criarRecorrencia, inserir, inserirParcelado, pagoEm, type NovoLancamento, type Origem } from '@/banco/lancar';
import type { Lancamento } from '@/banco/tipos';
import { avisar } from '@/lib/avisar';
import {
  centavos, dia, ErroDeCampo, inteiro, opcao, origem, pertence, referencia, referenciaOpcional, tentar, texto, textoOpcional, type Resultado,
} from '@/lib/campos';
import { diaValido, hoje, mesDe, mesValido } from '@/lib/datas';
import { dividir } from '@/lib/dinheiro';
import { salvar } from '@/lib/gravar';
import { faturaDaCompra } from '@/lib/fatura';
import type { Chave } from '@/lib/idioma';
import { decodificar, lerExtrato } from '@/lib/importar';
import { adivinharCategoria, normalizar } from '@/lib/interpretar';
import { avisoDoGasto } from '@/lib/notificacoes';
import { textos } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';

const atualizar = () => revalidatePath('/', 'layout');
type Gasto = { descricao: string; valor: number };

export async function salvarLancamento(fd: FormData): Promise<Resultado> {
  const u = await exigirUsuario();
  // O gasto novo deste mês, para dizer quanto ainda dá para gastar.
  const deste: { gasto?: Gasto } = {};
  const r = await salvar(() => {
    delete deste.gasto;
    const agora = hoje();
    const id = Number(fd.get('id')) || null;
    const atual = id ? um<Lancamento>("SELECT * FROM lancamentos WHERE id = ? AND usuario_id = ? AND tipo <> 'fatura'", id, u.id) : undefined;
    if (id && !atual) return { ok: false, erro: 'Esse lançamento não existe mais.' };

    const tipo = opcao(fd, 'tipo', ['saida', 'entrada', 'transferencia'] as const);
    const valor = centavos(fd, 'valor', { faltou: 'Informe um valor maior que zero.' });
    const data = dia(fd, 'data');
    const pago = fd.get('pago') === '1';
    const observacao = textoOpcional(fd, 'observacao');

    if (tipo === 'transferencia') {
      const de = referencia(fd, 'conta', 'contas', u.id, 'Escolha de onde sai o dinheiro.');
      const para = referencia(fd, 'destino', 'contas', u.id, 'Escolha para onde vai o dinheiro.');
      if (de === para) throw new ErroDeCampo('destino', 'Escolha uma conta diferente da de origem.');
      const descricao = String(fd.get('descricao') ?? '').trim().slice(0, 80) || 'Transferência';
      const quando = pagoEm({ data, pago, origem: { conta: de } }, agora);
      if (id) {
        rodar(
          `UPDATE lancamentos SET tipo = 'transferencia', descricao = ?, valor = ?, data = ?, pago_em = ?, conta_id = ?, conta_destino_id = ?, observacao = ?,
             categoria_id = NULL, cartao_id = NULL, fatura = NULL WHERE id = ?`,
          descricao, valor, data, quando, de, para, observacao, id,
        );
      } else {
        rodar(
          "INSERT INTO lancamentos (usuario_id, tipo, descricao, valor, data, pago_em, conta_id, conta_destino_id, observacao) VALUES (?, 'transferencia', ?, ?, ?, ?, ?, ?, ?)",
          u.id, descricao, valor, data, quando, de, para, observacao,
        );
      }
      atualizar();
      return { ok: true, mensagem: id ? 'Transferência atualizada.' : 'Transferência registrada.' };
    }

    const novo: NovoLancamento = {
      tipo,
      descricao: texto(fd, 'descricao', 'Dê um nome ao lançamento.'),
      valor, data, pago, observacao,
      origem: origem(fd, 'origem', u.id),
      categoriaId: referenciaOpcional(fd, 'categoria', 'categorias', u.id),
    };

    if (atual) {
      const cartao = 'cartao' in novo.origem ? novo.origem.cartao : null;
      const conta = 'conta' in novo.origem ? novo.origem.conta : null;
      if (atual.recorrencia_id && um('SELECT 1 FROM lancamentos WHERE recorrencia_id = ? AND data = ? AND id <> ?', atual.recorrencia_id, data, atual.id)) {
        throw new ErroDeCampo('data', 'Já existe um lançamento desta conta fixa nesse dia.');
      }
      const mesmaCompra = cartao === atual.cartao_id && data === atual.data;
      const fatura = !cartao ? null : mesmaCompra ? atual.fatura : faturaDaCompra(data, um('SELECT dia_fechamento, dia_vencimento FROM cartoes WHERE id = ?', cartao)!);
      const quando = !cartao && pago && atual.pago_em && !atual.cartao_id && data === atual.data ? atual.pago_em : pagoEm(novo, agora);
      rodar(
        `UPDATE lancamentos SET tipo = ?, descricao = ?, valor = ?, data = ?, pago_em = ?, categoria_id = ?, conta_id = ?, conta_destino_id = NULL,
           cartao_id = ?, fatura = ?, observacao = ? WHERE id = ?`,
        tipo, novo.descricao, valor, data, quando, novo.categoriaId, conta, cartao, fatura, observacao, atual.id,
      );
      atualizar();
      return { ok: true, mensagem: 'Lançamento atualizado.' };
    }

    const repete = opcao(fd, 'repete', ['nao', 'semanal', 'mensal', 'anual', 'parcelado'] as const);
    if (repete === 'parcelado') {
      const parcelas = inteiro(fd, 'parcelas', 2, 48, 'Escolha de 2 a 48 parcelas.');
      if (valor < parcelas) throw new ErroDeCampo('valor', 'O valor é pequeno demais para tantas parcelas.');
      inserirParcelado(u.id, novo, parcelas, agora);
    } else if (repete === 'nao') inserir(u.id, novo, agora);
    else {
      criarRecorrencia(u.id, {
        tipo, descricao: novo.descricao, valor, categoriaId: novo.categoriaId, origem: novo.origem, frequencia: repete, inicio: data, fim: null,
      }, agora, pago);
    }
    if (tipo === 'saida' && mesDe(data) === mesDe(agora)) {
      deste.gasto = { descricao: novo.descricao, valor: repete === 'parcelado' ? dividir(valor, Number(fd.get('parcelas')))[0] : valor };
    }
    atualizar();
    return { ok: true, mensagem: tipo === 'entrada' ? 'Entrada registrada.' : 'Gasto registrado.' };
  });
  return r.ok && deste.gasto ? contarComoFicou(u.id, deste.gasto) : r;
}

/** Depois do gasto: a notificação para quem ligou, e o aviso na tela com quanto sobrou. */
async function contarComoFicou(usuarioId: number, gasto: Gasto): Promise<Resultado> {
  const agora = hoje();
  if (escolhas(usuarioId).gastos) avisar(usuarioId, (x) => avisoDoGasto(x, usuarioId, gasto, agora));
  const s = consultas.situacao(usuarioId, agora);
  if (!s) return { ok: true, mensagem: 'Gasto registrado.' };
  if (s.estado === 'vermelho') return { ok: true, mensagem: 'Gasto registrado. Você está no vermelho.' };
  if (s.resta <= 0) return { ok: true, mensagem: 'Gasto registrado. O limite do mês já está todo comprometido.' };
  return { ok: true, mensagem: 'Gasto registrado. Ainda pode gastar {valor} este mês.', troca: { valor: (await textos()).formatar(s.resta) } };
}

export async function marcarPago(id: number, pago: boolean): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const l = um<Lancamento>("SELECT * FROM lancamentos WHERE id = ? AND usuario_id = ? AND cartao_id IS NULL", Number(id), u.id);
    if (!l) return { ok: false, erro: 'Esse lançamento não existe mais.' };
    rodar('UPDATE lancamentos SET pago_em = ? WHERE id = ?', pago ? hoje() : null, l.id);
    atualizar();
    return { ok: true, mensagem: !pago ? '{nome} voltou para pendente.' : l.tipo === 'entrada' ? '{nome}: recebido.' : '{nome}: pago.', troca: { nome: l.descricao } };
  });
}

export async function apagarLancamento(id: number, proximas: boolean): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const l = um<Lancamento>('SELECT * FROM lancamentos WHERE id = ? AND usuario_id = ?', Number(id), u.id);
    if (!l) return { ok: false, erro: 'Esse lançamento já tinha sido apagado.' };
    if (proximas && l.parcela_grupo) {
      const { mudou } = rodar('DELETE FROM lancamentos WHERE usuario_id = ? AND parcela_grupo = ? AND parcela_num >= ?', u.id, l.parcela_grupo, l.parcela_num);
      atualizar();
      return { ok: true, mensagem: '{n} parcelas apagadas.', troca: { n: mudou } };
    }
    rodar('DELETE FROM lancamentos WHERE id = ?', l.id);
    atualizar();
    return { ok: true, mensagem: l.tipo === 'fatura' ? 'Pagamento da fatura desfeito.' : 'Lançamento apagado.' };
  });
}

export async function pagarFatura(fd: FormData): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const cartao = referencia(fd, 'cartao', 'cartoes', u.id, 'Esse cartão não existe mais.');
    const conta = referencia(fd, 'conta', 'contas', u.id, 'Escolha a conta do pagamento.');
    const fatura = String(fd.get('fatura') ?? '');
    if (!mesValido(fatura)) throw new ErroDeCampo('fatura', 'Fatura inválida.');
    const valor = centavos(fd, 'valor', { faltou: 'Informe quanto foi pago.' });
    const data = dia(fd, 'data');
    if (data > hoje()) throw new ErroDeCampo('data', 'O pagamento não pode ter data futura.');
    const { nome } = um<{ nome: string }>('SELECT nome FROM cartoes WHERE id = ?', cartao)!;
    rodar(
      "INSERT INTO lancamentos (usuario_id, tipo, descricao, valor, data, pago_em, conta_id, cartao_id, fatura) VALUES (?, 'fatura', ?, ?, ?, ?, ?, ?, ?)",
      u.id, `Fatura ${nome}`, valor, data, data, conta, cartao, fatura,
    );
    atualizar();
    return { ok: true, mensagem: 'Pagamento da fatura registrado.' };
  });
}

// ── Importação de extrato ──────────────────────────────────────────

export type LinhaParaImportar = {
  idExterno: string;
  data: string;
  descricao: string;
  valor: number;
  categoriaId: number | null;
  incluir: boolean;
  aviso: Chave | null;
};

const colunaDaOrigem = (o: Origem) => ('conta' in o ? (['conta_id', o.conta] as const) : (['cartao_id', o.cartao] as const));

function jaImportados(usuarioId: number, o: Origem): Set<string> {
  const [coluna, id] = colunaDaOrigem(o);
  return new Set(
    todos<{ id_externo: string }>(`SELECT id_externo FROM lancamentos WHERE usuario_id = ? AND ${coluna} = ? AND id_externo IS NOT NULL`, usuarioId, id).map((l) => l.id_externo),
  );
}

export async function lerArquivoDeExtrato(fd: FormData): Promise<Resultado<LinhaParaImportar[]>> {
  const u = await exigirUsuario();
  return tentar<LinhaParaImportar[]>(async () => {
    const destino = origem(fd, 'origem', u.id);
    const arquivo = fd.get('arquivo');
    if (!(arquivo instanceof File) || arquivo.size === 0) throw new ErroDeCampo('arquivo', 'Escolha o arquivo do extrato.');
    if (arquivo.size > 3_000_000) throw new ErroDeCampo('arquivo', 'O arquivo passa de 3 MB. Exporte um período menor.');
    const extrato = lerExtrato(decodificar(new Uint8Array(await arquivo.arrayBuffer())));
    if (!extrato.linhas.length) {
      throw new ErroDeCampo('arquivo', 'Não encontrei lançamentos nesse arquivo. Use o OFX do banco ou um CSV com colunas de data, descrição e valor.');
    }
    if (extrato.linhas.length > 2000) throw new ErroDeCampo('arquivo', 'São mais de 2.000 lançamentos. Exporte um período menor.');

    const noCartao = 'cartao' in destino;
    // CSV de cartão mostra compra como valor positivo; OFX mostra como negativo.
    const inverter = noCartao && extrato.formato === 'csv';
    const vistos = jaImportados(u.id, destino);
    const contexto = { categorias: consultas.categorias(u.id), historico: consultas.historicoDeCategorias(u.id) };
    const linhas = extrato.linhas.map((l): LinhaParaImportar => {
      const valor = inverter ? -l.valor : l.valor;
      const nome = normalizar(l.descricao);
      const aviso: Chave | null = vistos.has(l.idExterno) ? 'Já importado'
        : noCartao && valor > 0 && /pagamento|pagto/.test(nome) ? 'Pagamento de fatura: registre em Cartões'
        : !noCartao && valor < 0 && /fatura|cartao de credito|pagto cartao/.test(nome) ? 'Pagamento de fatura: registre em Cartões'
        : null;
      return {
        idExterno: l.idExterno, data: l.data, descricao: l.descricao.slice(0, 80), valor,
        categoriaId: adivinharCategoria(l.descricao, valor > 0 && !noCartao ? 'entrada' : 'saida', contexto),
        incluir: !aviso, aviso,
      };
    });
    return { ok: true, dados: linhas.sort((a, b) => (a.data < b.data ? 1 : -1)) };
  });
}

export async function importarExtrato(destinoTexto: string, linhas: LinhaParaImportar[]): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const fd = new FormData();
    fd.set('origem', String(destinoTexto));
    const destino = origem(fd, 'origem', u.id);
    if (!Array.isArray(linhas) || linhas.length > 2000) return { ok: false, erro: 'Não foi possível ler essa lista.' };
    const vistos = jaImportados(u.id, destino);
    const agora = hoje();
    let quantos = 0;
    transacao(() => {
      for (const l of linhas) {
        const idExterno = String(l.idExterno).slice(0, 300);
        if (vistos.has(idExterno) || !Number.isInteger(l.valor) || l.valor === 0 || !diaValido(String(l.data))) continue;
        inserir(u.id, {
          tipo: l.valor > 0 ? 'entrada' : 'saida',
          descricao: String(l.descricao).trim().slice(0, 80) || 'Sem descrição',
          valor: Math.abs(l.valor), data: l.data, pago: true, origem: destino, idExterno,
          categoriaId: l.categoriaId && pertence('categorias', Number(l.categoriaId), u.id) ? Number(l.categoriaId) : null,
        }, agora);
        vistos.add(idExterno);
        quantos++;
      }
    });
    atualizar();
    return { ok: true, mensagem: quantos === 1 ? '1 lançamento importado.' : '{n} lançamentos importados.', troca: { n: quantos } };
  });
}
