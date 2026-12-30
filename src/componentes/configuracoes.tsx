'use client';

import { useRef, useState } from 'react';
import { apagarMinhaConta, salvarPerfil, trocarSenha } from '@/acoes/perfil';
import { Campo, ErroGeral, Janela, useAcao } from './interface';
import { useTextos } from './textos';

export function Perfil({ nome, email }: { nome: string; email: string }) {
  const { t } = useTextos();
  const { enviar, erro, pendente } = useAcao();
  return (
    <form className="campos" noValidate onSubmit={enviar(salvarPerfil)}>
      <Campo nome="nome" rotulo={t('Nome')} erro={erro}>{(p) => <input {...p} className="entrada" autoComplete="name" defaultValue={nome} />}</Campo>
      <Campo nome="email" rotulo={t('E-mail')} erro={erro}>{(p) => <input {...p} className="entrada" type="email" autoComplete="email" defaultValue={email} />}</Campo>
      <ErroGeral erro={erro} />
      <div><button className="botao botao-primario" disabled={pendente}>{t('Salvar perfil')}</button></div>
    </form>
  );
}

export function Senha() {
  const { t } = useTextos();
  const form = useRef<HTMLFormElement>(null);
  const { enviar, erro, pendente } = useAcao();
  const campo = (nome: string, rotulo: string, completar: string, dica?: string) => (
    <Campo nome={nome} rotulo={rotulo} erro={erro} dica={dica}>{(p) => <input {...p} className="entrada" type="password" autoComplete={completar} />}</Campo>
  );
  return (
    <form ref={form} className="campos" noValidate onSubmit={enviar(trocarSenha, () => form.current?.reset())}>
      {campo('atual', t('Senha atual'), 'current-password')}
      <div className="dupla">{campo('nova', t('Nova senha'), 'new-password', t('Pelo menos 8 caracteres.'))}{campo('confirmar', t('Confirmar nova senha'), 'new-password')}</div>
      <ErroGeral erro={erro} />
      <div><button className="botao botao-primario" disabled={pendente}>{t('Trocar senha')}</button></div>
    </form>
  );
}

export function ApagarConta() {
  const { t } = useTextos();
  const [aberta, setAberta] = useState(false);
  const { enviar, erro, pendente } = useAcao();
  return (
    <>
      <div><button type="button" className="botao" onClick={() => setAberta(true)}>{t('Apagar minha conta')}</button></div>
      <Janela aberta={aberta} aoFechar={() => setAberta(false)} titulo={t('Apagar sua conta?')} tamanho="estreita">
        <form className="campos" noValidate onSubmit={enviar(apagarMinhaConta)}>
          <p>{t('Todos os lançamentos, contas, cartões e metas serão apagados. Não existe como recuperar depois. Digite sua senha para confirmar.')}</p>
          <Campo nome="senha" rotulo={t('Senha')} erro={erro}>{(p) => <input {...p} className="entrada" type="password" autoComplete="current-password" autoFocus />}</Campo>
          <ErroGeral erro={erro} />
          <div className="janela-pe"><button type="button" className="botao" onClick={() => setAberta(false)}>{t('Cancelar')}</button><button className="botao botao-perigo" disabled={pendente}>{t('Apagar tudo')}</button></div>
        </form>
      </Janela>
    </>
  );
}
