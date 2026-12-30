import * as c from '@/banco/consultas';
import { FixaLinha, NovaFixa } from '@/componentes/fixas';
import { Folha, Topo, Valor, Vazio } from '@/componentes/pagina';
import { hoje } from '@/lib/datas';
import { pesoMensal } from '@/lib/recorrencia';
import { textos, titulo } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';

export const generateMetadata = titulo('Contas fixas');

export default async function ContasFixas() {
  const u = await exigirUsuario();
  const { t, formatar, porcento } = await textos();
  const agora = hoje();
  const lista = c.recorrencias(u.id, agora);
  const valendo = lista.filter((r) => r.ativa && (!r.fim || r.fim >= agora));
  const peso = (tipo: string) => valendo.filter((r) => r.tipo === tipo).reduce((s, r) => s + pesoMensal(r.valor, r.frequencia), 0);
  const [saidas, entradas] = [peso('saida'), peso('entrada')];
  const grupo = (titulo: string, itens: typeof lista) => itens.length > 0 && <Folha titulo={titulo}><ul className="lista">{itens.map((r) => <FixaLinha key={r.id} r={r} hoje={agora} />)}</ul></Folha>;

  return (
    <>
      <Topo titulo={t('Contas fixas')}><NovaFixa hoje={agora} /></Topo>
      {lista.length === 0 ? (
        <section className="folha"><Vazio centro titulo={t('Nada se repete ainda')}><p>{t('Cadastre aluguel, salário, internet e assinaturas uma única vez. O Money lança todo mês e avisa em Vencimentos.')}</p></Vazio></section>
      ) : (
        <div className="pilha" style={{ gap: 16 }}>
          <div className="numeros">
            <section className="folha numero"><h2>{t('Sai todo mês')}</h2><Valor>{formatar(saidas)}</Valor><small>{t('contas e assinaturas')}</small></section>
            <section className="folha numero"><h2>{t('Entra todo mês')}</h2><Valor>{formatar(entradas)}</Valor><small>{t('entradas fixas')}</small></section>
            <section className="folha numero"><h2>{t('Comprometido')}</h2><Valor ruim={entradas > 0 && saidas > entradas}>{entradas > 0 ? porcento(saidas / entradas) : formatar(saidas)}</Valor><small>{entradas > 0 ? t('das entradas já tem destino') : t('sem entradas fixas cadastradas')}</small></section>
          </div>
          {grupo(t('Gastos'), lista.filter((r) => r.tipo === 'saida' && r.ativa))}
          {grupo(t('Entradas'), lista.filter((r) => r.tipo === 'entrada' && r.ativa))}
          {grupo(t('Pausadas'), lista.filter((r) => !r.ativa))}
        </div>
      )}
    </>
  );
}
