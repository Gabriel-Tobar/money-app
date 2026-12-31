'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { desconectar } from '@/acoes/muse';
import type { Conexao } from '@/banco/conexoes';
import { useAcao } from './interface';
import { useTextos } from './textos';

function Mensagem({ texto }: { texto: string }) {
  const { t } = useTextos();
  const [copiou, setCopiou] = useState(false);
  const copiar = async () => {
    await navigator.clipboard.writeText(texto);
    setCopiou(true);
    setTimeout(() => setCopiou(false), 2500);
  };
  return (
    <div className="mensagem-pronta">
      <p>{texto}</p>
      <button type="button" className="botao botao-p" onClick={copiar}>{copiou ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}<span aria-live="polite">{copiou ? t('Copiada') : t('Copiar mensagem')}</span></button>
    </div>
  );
}

/** `site` vazio: o Money está rodando no computador, aonde o Muse não chega. */
export function Muse({ site, conexoes }: { site: string | null; conexoes: (Conexao & { desde: string })[] }) {
  const { t } = useTextos();
  const { executar, pendente } = useAcao();
  if (!site) return <p>{t('O Muse, assistente da Meta no WhatsApp, só alcança o Money que está publicado na internet. Aqui no computador ele não funciona.')}</p>;
  return (
    <div className="pilha" style={{ gap: 14 }}>
      <p>{t('Converse com o Muse, assistente da Meta, e ele anota gastos e consulta o Money por você: “gastei 50 no mercado”, “quanto ainda posso gastar?”.')}</p>
      {conexoes.length > 0 && (
        <ul className="lista">
          {conexoes.map((c) => (
            <li key={c.id} className="linha conexao">
              <div className="linha-texto"><strong>{c.nome}</strong><small>{c.anotar ? t('Vê e anota, desde {dia}', { dia: c.desde }) : t('Só vê, desde {dia}', { dia: c.desde })}</small></div>
              <button type="button" className="botao botao-p" disabled={pendente} onClick={() => executar(() => desconectar(c.id), { errosEmAviso: true })}>{t('Desconectar')}</button>
            </li>
          ))}
        </ul>
      )}
      <details className="mais" open={conexoes.length === 0}>
        <summary>{t('Como conectar')}</summary>
        <ol className="passos-curtos">
          <li>{t('Abra a conversa com o Muse e envie esta mensagem:')}
            <Mensagem texto={t('Crie um conector personalizado chamado Money para eu controlar meus gastos por aqui. É um servidor MCP (Streamable HTTP) no endereço {endereco}. O login é OAuth com PKCE S256 e registro automático de cliente, escopo money. Não existe client ID nem chave para informar. Me mande o link para autorizar e, quando estiver pronto, me diga quanto ainda posso gastar este mês.', { endereco: `${site}/mcp` })} />
          </li>
          <li>{t('Toque no link que ele mandar, entre no Money e escolha o que o Muse pode fazer.')}</li>
          <li>{t('Quer que ele avise você? Envie também:')}
            <Mensagem texto={t('Todo dia às 9h, consulte o Money. Se alguma conta vencer hoje ou amanhã, ou se eu estiver perto do vermelho, me avise aqui. Se estiver tudo bem, não precisa escrever.')} />
          </li>
        </ol>
        <p className="dica">{t('O Muse está chegando aos poucos no WhatsApp. Se a conversa de lá não aceitar o conector, use o app do Muse ou muse.ai.')}</p>
      </details>
    </div>
  );
}
