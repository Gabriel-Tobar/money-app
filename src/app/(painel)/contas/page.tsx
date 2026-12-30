import * as c from '@/banco/consultas';
import { ContaLinha, NovaConta } from '@/componentes/contas';
import { NovoLancamento } from '@/componentes/lancamento';
import { Folha, Topo } from '@/componentes/pagina';
import { hoje } from '@/lib/datas';
import { textos, titulo } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';

export const generateMetadata = titulo('Contas');

export default async function Contas() {
  const u = await exigirUsuario();
  const x = await textos();
  const { t, formatar } = x;
  const todas = c.contas(u.id, hoje(), true);
  const ativas = todas.filter((x) => !x.arquivada);
  const [somadas, fora, arquivadas] = [ativas.filter((x) => x.somar), ativas.filter((x) => !x.somar), todas.filter((x) => x.arquivada)];
  const guardado = c.metas(u.id).reduce((s, m) => s + m.guardado, 0);
  const total = c.saldoTotal(todas);
  const grupo = (titulo: string, detalhe: string, lista: typeof todas) => lista.length > 0 && (
    <Folha titulo={titulo} detalhe={detalhe}><ul className="lista">{lista.map((x) => <ContaLinha key={x.id} conta={x} unica={ativas.length === 1} />)}</ul></Folha>
  );
  return (
    <>
      <Topo titulo={t('Contas')}><NovaConta />{ativas.length > 1 && <NovoLancamento inicial={{ tipo: 'transferencia' }} rotulo={t('Transferir')} />}</Topo>
      <div className="grade">
        <section className="saldo c5" style={{ alignSelf: 'start' }}>
          <div><p>{t('Saldo somado')}</p><div className="valor">{formatar(total)}</div></div>
          <dl>
            <div><dt>{t('Separado em metas')}</dt><dd className="num">{formatar(guardado)}</dd></div>
            {fora.length > 0 && <div><dt>{t('Fora da soma')}</dt><dd className="num">{formatar(fora.reduce((s, x) => s + x.saldo, 0))}</dd></div>}
          </dl>
        </section>
        <div className="pilha c7" style={{ gap: 16 }}>
          {grupo(t('Suas contas'), t('O saldo é o de hoje. Clique no nome para corrigir.'), somadas)}
          {grupo(t('Fora da soma'), t('Não entram no saldo do Início.'), fora)}
          {grupo(t('Arquivadas'), t('Guardam o histórico, mas não aparecem nos lançamentos.'), arquivadas)}
        </div>
      </div>
    </>
  );
}
