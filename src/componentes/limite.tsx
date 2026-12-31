import { Pencil, Target } from 'lucide-react';
import { inicioDoMes, fimDoMes, mesDe, somarMes } from '@/lib/datas';
import { resumo, situacao } from '@/banco/consultas';
import type { Textos } from '@/lib/idioma';
import type { Estado } from '@/lib/mes';
import { MudarLimiteDoMes } from './orcamento';
import { Etiqueta, Folha, Medidor, type Tom } from './pagina';

const COMO_ESTA = { otimo: ['Indo muito bem', 'bom'], bem: ['No caminho certo', 'bom'], atencao: ['Vá com calma', 'alerta'], vermelho: ['No vermelho', 'erro'] } as const satisfies Record<Estado, readonly [string, Tom]>;

/** Até quanto a pessoa quer gastar no mês e quanto disso ainda resta. */
export function LimiteDoMes({ usuarioId, hoje, x }: { usuarioId: number; hoje: string; x: Textos }) {
  const { t, formatar } = x;
  const s = situacao(usuarioId, hoje);
  const media = Math.round(resumo(usuarioId, inicioDoMes(somarMes(mesDe(hoje), -3)), fimDoMes(somarMes(mesDe(hoje), -1)), hoje).saidas / 3);
  if (!s) {
    return (
      <Folha className="c12 limite-convite">
        <div><h2>{t('Até quanto você quer gastar por mês?')}</h2><p>{t('Chegou nesse valor, você está no vermelho. O Money mostra quanto falta e avisa antes.')}</p></div>
        <MudarLimiteDoMes media={media}><Target size={17} aria-hidden />{t('Escolher limite')}</MudarLimiteDoMes>
      </Folha>
    );
  }
  const [rotulo, tom] = COMO_ESTA[s.estado];
  return (
    <Folha
      className="c12" titulo={t('Limite do mês')}
      acao={<div className="limite-estado"><Etiqueta tom={tom}>{t(rotulo)}</Etiqueta><MudarLimiteDoMes atual={s.limite} media={media}><Pencil size={16} aria-hidden /></MudarLimiteDoMes></div>}
    >
      <div className="limite-numeros">
        <div className="numero">
          <h2>{s.resta >= 0 ? t('Ainda pode gastar') : t('Passou do limite em')}</h2>
          <span className={`valor ${s.resta < 0 || s.estado === 'vermelho' ? 'ruim' : ''}`}>{formatar(Math.abs(s.resta))}</span>
        </div>
        {s.resta > 0 && <small>{t('{valor} por dia até o fim do mês', { valor: formatar(s.porDia) })}</small>}
      </div>
      <Medidor valor={s.gasto} previsto={s.previsto} total={s.limite} tom={tom === 'bom' ? undefined : tom} rotulo={t('Limite do mês')} />
      <div className="par leve" style={{ flexWrap: 'wrap', gap: '2px 12px', marginTop: 8 }}>
        <span className="num">{t('{valor} gastos', { valor: formatar(s.gasto) })}{s.previsto > 0 && ` · ${t('{valor} já agendados', { valor: formatar(s.previsto) })}`}</span>
        <span className="num">{t('limite de {valor}', { valor: formatar(s.limite) })}</span>
      </div>
    </Folha>
  );
}
