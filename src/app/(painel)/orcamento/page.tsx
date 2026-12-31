import * as c from '@/banco/consultas';
import { DefinirLimite } from '@/componentes/orcamento';
import { Selo } from '@/componentes/icone';
import { LimiteDoMes } from '@/componentes/limite';
import { Etiqueta, Folha, Medidor, NavegaMes, Topo, Vazio } from '@/componentes/pagina';
import { diaDoMes, fimDoMes, hoje, inicioDoMes, mesDe, quantosDias, somarMes } from '@/lib/datas';
import { lerMes, type Busca } from '@/lib/painel';
import { textos, titulo } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';
import { tomDoOrcamento } from '@/lib/tom';

export const generateMetadata = titulo('Orçamento');

export default async function Orcamento({ searchParams }: { searchParams: Busca }) {
  const u = await exigirUsuario();
  const x = await textos();
  const { t, dado, formatar, nomeDoMes } = x;
  const agora = hoje();
  const mes = lerMes((await searchParams).mes);
  const lista = c.orcamentos(u.id, mes, agora);
  const limite = lista.reduce((s, o) => s + o.valor, 0);
  const gasto = lista.reduce((s, o) => s + o.gasto, 0);
  const previsto = lista.reduce((s, o) => s + o.previsto, 0);
  const resta = limite - gasto - previsto;
  const dias = quantosDias(mes) - diaDoMes(agora) + 1;
  // Com o limite do mês logo acima, o que vem depois precisa dizer que é por categoria.
  const comLimiteDoMes = mes === mesDe(agora) && c.limiteDoMes(u.id) !== null;

  // Média dos três meses anteriores, para sugerir um limite realista.
  const base = c.porCategoria(u.id, inicioDoMes(somarMes(mesDe(agora), -3)), fimDoMes(somarMes(mesDe(agora), -1)), agora);
  const medias = Object.fromEntries(base.filter((b) => b.categoria_id).map((b) => [b.categoria_id!, Math.round(b.total / 3)]));
  const comLimite = new Set(lista.map((o) => o.categoria_id));
  const livres = c.categorias(u.id).filter((k) => k.tipo === 'saida' && !comLimite.has(k.id)).map(({ id, nome, icone, cor }) => ({ id, nome, icone, cor }));
  const semLimite = c.porCategoria(u.id, inicioDoMes(mes), fimDoMes(mes), agora).filter((x) => !x.categoria_id || !comLimite.has(x.categoria_id));

  return (
    <>
      <Topo titulo={t('Orçamento')}><NavegaMes mes={mes} caminho="/orcamento" x={x} />{livres.length > 0 && <DefinirLimite categorias={livres} medias={medias} />}</Topo>
      {mes === mesDe(agora) && <div className="grade" style={{ marginBottom: 16 }}><LimiteDoMes usuarioId={u.id} hoje={agora} x={x} /></div>}
      {lista.length === 0 ? (
        <section className="folha"><Vazio centro titulo={comLimiteDoMes ? t('Nenhum limite por categoria') : t('Nenhum limite definido')}><p>{t('Escolha uma categoria e quanto quer gastar nela por mês. O Money mostra quanto falta antes de passar do ponto.')}</p></Vazio></section>
      ) : (
        <div className="grade">
          <Folha className="c12" titulo={comLimiteDoMes ? t('Limites por categoria') : undefined}>
            <div className="par" style={{ flexWrap: 'wrap', marginBottom: 12 }}>
              <div className="numero">
                <h2>{resta >= 0 ? t('Ainda pode gastar') : t('Passou do limite em')}</h2>
                <span className={`valor ${resta < 0 ? 'ruim' : ''}`} style={{ fontSize: 34 }}>{formatar(Math.abs(resta))}</span>
                <small>{mes === mesDe(agora) && resta > 0 ? t('{valor} por dia até o fim do mês', { valor: formatar(Math.floor(resta / dias)) }) : t('nas categorias com limite, em {mes}', { mes: nomeDoMes(mes) })}</small>
              </div>
              <span className="num" style={{ alignSelf: 'end' }}>{t('{parte} de {total}', { parte: formatar(gasto), total: formatar(limite) })}</span>
            </div>
            <Medidor valor={gasto} previsto={previsto} total={limite} tom={tomDoOrcamento(gasto, limite)} rotulo={t('Orçamento total')} />
            {previsto > 0 && <p className="dica" style={{ marginTop: 8 }}>{t('A parte mais clara da barra são {valor} já agendados para este mês.', { valor: formatar(previsto) })}</p>}
          </Folha>
          {lista.map((o) => {
            const sobra = o.valor - o.gasto;
            const tom = tomDoOrcamento(o.gasto, o.valor);
            return (
              <Folha key={o.id} className="c4 meia">
                <div className="linha" style={{ padding: 0, marginBottom: 14 }}>
                  <Selo icone={o.icone} cor={o.cor} />
                  <div className="linha-texto"><strong>{dado(o.nome)}</strong><small className="num">{t('limite de {valor}', { valor: formatar(o.valor) })}</small></div>
                  <DefinirLimite atual={o} categorias={[]} medias={medias} />
                </div>
                <Medidor valor={o.gasto} previsto={o.previsto} total={o.valor} tom={tom} rotulo={o.nome} />
                <div className="par" style={{ marginTop: 10 }}>
                  <span className="num">{formatar(o.gasto)}</span>
                  {tom ? <Etiqueta tom={tom}>{sobra < 0 ? t('Passou {valor}', { valor: formatar(-sobra) }) : t('Restam {valor}', { valor: formatar(sobra) })}</Etiqueta> : <span className="num" style={{ fontWeight: 400, color: 'var(--tinta-2)' }}>{t('restam {valor}', { valor: formatar(sobra) })}</span>}
                </div>
              </Folha>
            );
          })}
          {semLimite.length > 0 && (
            <Folha className="c12" titulo={t('Gastos sem limite')} detalhe={t('{valor} em {mes} fora do orçamento', { valor: formatar(semLimite.reduce((s, g) => s + g.total, 0)), mes: nomeDoMes(mes) })}>
              <ul className="lista">
                {semLimite.map((g) => (
                  <li key={g.nome} className="linha">
                    <Selo icone={g.icone} cor={g.cor} />
                    <div className="linha-texto"><strong>{dado(g.nome)}</strong><small>{g.categoria_id && medias[g.categoria_id] ? t('média de {valor} por mês', { valor: formatar(medias[g.categoria_id]) }) : g.quantidade === 1 ? t('1 lançamento') : t('{n} lançamentos', { n: g.quantidade })}</small></div>
                    <div className="linha-valor num">{formatar(g.total)}</div>
                    {g.categoria_id && <DefinirLimite categorias={[{ id: g.categoria_id, nome: g.nome }]} medias={medias} discreto />}
                  </li>
                ))}
              </ul>
            </Folha>
          )}
        </div>
      )}
    </>
  );
}
