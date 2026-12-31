'use client';

import { Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { criarConta, entrar } from '@/acoes/sessao';
import type { Textos } from '@/lib/idioma';
import { moldar } from '@/lib/moeda';
import { useCarregamento } from './carregamento';
import { Campo, ErroGeral, useAcao } from './interface';
import { useTextos } from './textos';

/** `para`: aonde ir depois de entrar, quando foi um assistente que pediu para conectar. */
type Volta = { para: string | null };

function Abas({ atual, para }: { atual: 'entrar' | 'criar' } & Volta) {
  const { t } = useTextos();
  const volta = para ? `?para=${encodeURIComponent(para)}` : '';
  return (
  <nav className="segmentos" aria-label={t('Acesso')}>
    <Link href={`/entrar${volta}`} replace aria-current={atual === 'entrar' ? 'page' : undefined}>{t('Já tenho login')}</Link>
    <Link href={`/criar-conta${volta}`} replace aria-current={atual === 'criar' ? 'page' : undefined}>{t('Criar conta')}</Link>
  </nav>
  );
}

const termos = ({ t }: Textos) => ({
  uso: <Link href="/termos-de-uso">{t('Termos de uso')}</Link>,
  privacidade: <Link href="/termos-de-privacidade">{t('Termos de privacidade')}</Link>,
});

function useEntrada(nova: boolean, para: string | null) {
  const router = useRouter();
  const carregar = useCarregamento();
  const acao = useAcao();
  const abrir = () => {
    sessionStorage.removeItem(RASCUNHO);
    if (para) return location.assign(para);
    carregar(nova);
    router.push('/inicio');
  };
  // Enquanto o servidor confere a senha, a moeda da entrada já vai sendo feita.
  const adiantar = () => void (para || moldar().catch(() => {}));
  return { ...acao, abrir, adiantar };
}

function CampoDeSenha({ nome, rotulo, erro, dica, completar }: { nome: string; rotulo: string; erro: { erro: string; campo?: string } | null; dica?: string; completar: string }) {
  const { t } = useTextos();
  const [visivel, setVisivel] = useState(false);
  return (
    <Campo nome={nome} rotulo={rotulo} erro={erro} dica={dica}>
      {(p) => (
        <div className="com-botao">
          <input {...p} className="entrada" type={visivel ? 'text' : 'password'} autoComplete={completar} />
          <button type="button" className="botao-icone" onClick={() => setVisivel(!visivel)} aria-label={visivel ? t('Esconder senha') : t('Mostrar senha')}>
            {visivel ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      )}
    </Campo>
  );
}

export function Entrar({ para }: Volta) {
  const x = useTextos();
  const { t, rico } = x;
  const { enviar, erro, pendente, abrir, adiantar } = useEntrada(false, para);
  return (
    <>
      <h1>{t('Entre na sua conta')}</h1>
      <Abas atual="entrar" para={para} />
      <form className="campos" noValidate onSubmit={enviar(entrar, abrir, true)} onSubmitCapture={adiantar}>
        <Campo nome="email" rotulo={t('E-mail')} erro={erro}>
          {(p) => <input {...p} className="entrada" type="email" autoComplete="email" autoFocus />}
        </Campo>
        <CampoDeSenha nome="senha" rotulo={t('Senha')} erro={erro} completar="current-password" />
        <ErroGeral erro={erro} />
        <button className="botao botao-primario" disabled={pendente}>{pendente ? t('Entrando') : t('Entrar')}</button>
      </form>
      <p className="acesso-legal">{rico('{uso} e {privacidade}', termos(x))}</p>
    </>
  );
}

const RASCUNHO = 'money:cadastro';

export function CriarConta({ para }: Volta) {
  const x = useTextos();
  const { t, rico } = x;
  const { enviar, erro, pendente, abrir, adiantar } = useEntrada(true, para);
  const form = useRef<HTMLFormElement>(null);

  // Quem sai para ler os termos volta com nome e e-mail ainda preenchidos. A senha nunca é guardada.
  useEffect(() => {
    try {
      const salvo = JSON.parse(sessionStorage.getItem(RASCUNHO) ?? '{}');
      for (const campo of ['nome', 'email']) {
        const el = form.current?.elements.namedItem(campo) as HTMLInputElement | null;
        if (el && !el.value && typeof salvo[campo] === 'string') el.value = salvo[campo];
      }
    } catch { /* rascunho ilegível: começa em branco */ }
  }, []);
  const guardar = () => {
    const fd = new FormData(form.current!);
    sessionStorage.setItem(RASCUNHO, JSON.stringify({ nome: fd.get('nome'), email: fd.get('email') }));
  };

  return (
    <>
      <h1>{t('Crie sua conta')}</h1>
      <Abas atual="criar" para={para} />
      <form ref={form} className="campos" noValidate onSubmit={enviar(criarConta, abrir, true)} onSubmitCapture={adiantar} onChange={guardar}>
        <Campo nome="nome" rotulo={t('Nome')} erro={erro}>
          {(p) => <input {...p} className="entrada" autoComplete="name" autoFocus />}
        </Campo>
        <Campo nome="email" rotulo={t('E-mail')} erro={erro}>
          {(p) => <input {...p} className="entrada" type="email" autoComplete="email" />}
        </Campo>
        <CampoDeSenha nome="senha" rotulo={t('Senha')} erro={erro} dica={t('Pelo menos 8 caracteres.')} completar="new-password" />
        <CampoDeSenha nome="confirmar" rotulo={t('Confirmar senha')} erro={erro} completar="new-password" />
        <ErroGeral erro={erro} />
        <button className="botao botao-primario" disabled={pendente}>{pendente ? t('Criando conta') : t('Criar conta')}</button>
      </form>
      <p className="acesso-legal">{rico('Ao criar a conta, você concorda com os {uso} e os {privacidade}.', termos(x))}</p>
    </>
  );
}
