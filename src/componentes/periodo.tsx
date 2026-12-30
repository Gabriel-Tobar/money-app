'use client';

import { CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { ATALHOS, type Periodo } from '@/lib/periodo';
import { Calendario } from './calendario';
import { useFlutuante } from './flutuante';
import { useTextos } from './textos';

/** 7, 30 ou 90 dias, ou qualquer intervalo marcado no calendário. */
export function SeletorDePeriodo({ periodo: p, caminho }: { periodo: Periodo; caminho: string }) {
  const { t, diaCurto, diaPorExtenso } = useTextos();
  const router = useRouter();
  const calendario = useId();
  const [inicio, setInicio] = useState<string | null>(null);
  const { ancora, aberta, fechar, caixa } = useFlutuante({ largura: 316, altura: 430 });

  const escolher = (dia: string) => {
    if (!inicio) return setInicio(dia);
    const [de, ate] = [inicio, dia].sort();
    setInicio(null);
    fechar();
    router.push(`${caminho}?de=${de}&ate=${ate}`, { scroll: false });
  };

  return (
    <div className="segmentos periodo" role="group" aria-label={t('Período')}>
      {ATALHOS.map((n) => <Link key={n} href={n === 30 ? caminho : `${caminho}?dias=${n}`} scroll={false} aria-current={p.dias === n ? 'true' : undefined}>{t('{n} dias', { n })}</Link>)}
      <button ref={ancora} type="button" popoverTarget={calendario} aria-pressed={p.dias === null} onClick={() => setInicio(null)}>
        <CalendarDays size={16} aria-hidden />{p.dias === null ? t('{de} a {ate}', { de: diaCurto(p.de), ate: diaCurto(p.ate) }) : t('Escolher datas')}
      </button>
      <div {...caixa} id={calendario} className="flutuante">
        {aberta && (
          <>
            <p className="calendario-dica" aria-live="polite">{inicio ? t('De {dia} até quando?', { dia: diaPorExtenso(inicio) }) : t('Escolha o primeiro dia')}</p>
            <Calendario de={inicio ?? p.de} ate={inicio ? null : p.ate} aoEscolher={escolher} />
          </>
        )}
      </div>
    </div>
  );
}
