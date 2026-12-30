'use client';
import { useTextos } from '@/componentes/textos';

export default function Erro({ reset }: { reset: () => void }) {
  const { t } = useTextos();
  return (
    <section className="folha">
      <div className="vazio centro">
        <strong>{t('Esta tela não abriu')}</strong>
        <p>{t('Seus dados continuam salvos. Tente de novo; se repetir, feche e abra o Money.')}</p>
        <button type="button" className="botao botao-primario" onClick={reset}>{t('Tentar de novo')}</button>
      </div>
    </section>
  );
}
