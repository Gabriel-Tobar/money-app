import * as c from '@/banco/consultas';
import { MetaFolha, NovaMeta } from '@/componentes/metas';
import { Topo, Vazio } from '@/componentes/pagina';
import { hoje } from '@/lib/datas';
import { textos, titulo } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';

export const generateMetadata = titulo('Metas');

export default async function Metas() {
  const u = await exigirUsuario();
  const { t, rico, formatar } = await textos();
  const agora = hoje();
  const metas = c.metas(u.id);
  const movimentos = c.movimentosDasMetas(u.id);
  return (
    <>
      <Topo titulo={t('Metas')}><NovaMeta /></Topo>
      {metas.length === 0 ? (
        <section className="folha"><Vazio centro titulo={t('Nenhuma meta ainda')}><p>{t('Viagem, reserva de emergência, troca de carro: diga quanto quer juntar e até quando. O Money calcula quanto guardar por mês.')}</p></Vazio></section>
      ) : (
        <>
          <p style={{ marginBottom: 16, color: 'var(--tinta-2)' }}>{rico('Você já separou {valor}. O dinheiro continua nas suas contas; aqui você só marca o destino dele.', { valor: <strong className="num">{formatar(metas.reduce((s, m) => s + m.guardado, 0))}</strong> })}</p>
          <div className="grade">{metas.map((m) => <MetaFolha key={m.id} meta={m} hoje={agora} movimentos={movimentos.filter((v) => v.meta_id === m.id)} />)}</div>
        </>
      )}
    </>
  );
}
