'use client';

import { Moon, Sun } from 'lucide-react';
import { useTransition } from 'react';
import { mudarIdioma, mudarTema } from '@/acoes/preferencias';
import { IDIOMAS, type Idioma } from '@/lib/idioma';
import type { Tema } from '@/lib/preferencias';
import { useTextos } from './textos';

export function Aparencia({ tema }: { tema: Tema }) {
  const { t, idioma } = useTextos();
  const [mudando, iniciar] = useTransition();
  // A cor troca na hora; o servidor só guarda a escolha.
  const trocarTema = (novo: Tema) => {
    document.documentElement.dataset.tema = novo;
    iniciar(() => mudarTema(novo));
  };
  return (
    <div className="campos">
      <div className="lado-a-lado">
        <div className="campo">
          <span className="rotulo" id="rotulo-tema">{t('Tema')}</span>
          <div className="segmentos" role="group" aria-labelledby="rotulo-tema">
            {([['claro', t('Claro'), Sun], ['escuro', t('Escuro'), Moon]] as const).map(([valor, nome, I]) => (
              <button key={valor} type="button" aria-pressed={tema === valor} onClick={() => trocarTema(valor)}><I size={16} aria-hidden />{nome}</button>
            ))}
          </div>
        </div>
        <div className="campo">
          <span className="rotulo" id="rotulo-idioma">{t('Idioma')}</span>
          <div className="segmentos" role="group" aria-labelledby="rotulo-idioma" aria-busy={mudando}>
            {Object.entries(IDIOMAS).map(([valor, nome]) => (
              <button key={valor} type="button" lang={valor === 'pt' ? 'pt-BR' : valor} aria-pressed={idioma === valor} onClick={() => iniciar(() => mudarIdioma(valor as Idioma))}>{nome}</button>
            ))}
          </div>
        </div>
      </div>
      <p className="dica">{t('Vale para este navegador. O que você escreveu não é traduzido.')}</p>
    </div>
  );
}
