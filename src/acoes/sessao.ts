'use server';

import { redirect } from 'next/navigation';
import { desligarAparelho } from '@/banco/aparelhos';
import { abrirSessao, buscarPorEmail, criarUsuario, embaralharSenha, fecharSessao, lotado, MAXIMO_DE_CONTAS, senhaConfere, usuarioDaSessao } from '@/banco/usuarios';
import { esquecerEsteAparelho, idDoAparelho } from '@/lib/aparelho';
import { ErroDeCampo, tentar, texto, type Resultado } from '@/lib/campos';
import { gravar, prepararBanco } from '@/lib/gravar';
import { apagarCookie, guardarCookie, tokenAtual } from '@/lib/sessao';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Cinco senhas erradas seguidas pedem uma pausa.
const guarda = globalThis as typeof globalThis & { __tentativas?: Map<string, { erros: number; ate: number }> };
const tentativas = (guarda.__tentativas ??= new Map());
const HASH_VAZIO = `${'00'.repeat(16)}:${'00'.repeat(64)}`;

function lerEmail(fd: FormData): string {
  const email = texto(fd, 'email', 'Informe seu e-mail.', 160).toLowerCase();
  if (!EMAIL.test(email)) throw new ErroDeCampo('email', 'Confira o e-mail: falta algo como nome@exemplo.com.');
  return email;
}

export async function entrar(fd: FormData): Promise<Resultado> {
  return tentar(async () => {
    const email = lerEmail(fd);
    const senha = String(fd.get('senha') ?? '');
    if (!senha) throw new ErroDeCampo('senha', 'Informe sua senha.');

    const t = tentativas.get(email);
    if (t && t.erros >= 5 && t.ate > Date.now()) {
      return { ok: false, erro: 'Muitas tentativas. Espere {n} segundos e tente de novo.', troca: { n: Math.ceil((t.ate - Date.now()) / 1000) } };
    }
    await prepararBanco();
    const usuario = buscarPorEmail(email);
    const confere = await senhaConfere(senha, usuario?.senha ?? HASH_VAZIO);
    if (!usuario || !confere) {
      tentativas.set(email, { erros: (t?.erros ?? 0) + 1, ate: Date.now() + 30_000 });
      return { ok: false, erro: 'E-mail ou senha não conferem.', campo: 'senha' };
    }
    tentativas.delete(email);
    await guardarCookie(await gravar(() => abrirSessao(usuario.id)));
    return { ok: true };
  });
}

export async function criarConta(fd: FormData): Promise<Resultado> {
  return tentar(async () => {
    const nome = texto(fd, 'nome', 'Informe seu nome.');
    const email = lerEmail(fd);
    const senha = String(fd.get('senha') ?? '');
    if (senha.length < 8) throw new ErroDeCampo('senha', 'Use pelo menos 8 caracteres.');
    if (senha.length > 200) throw new ErroDeCampo('senha', 'Use no máximo {max} caracteres.', { max: 200 });
    if (senha !== String(fd.get('confirmar') ?? '')) throw new ErroDeCampo('confirmar', 'As duas senhas estão diferentes.');
    const jaExiste = () => new ErroDeCampo('email', 'Já existe uma conta com esse e-mail. Use “Já tenho login”.');
    const conferir = () => {
      if (buscarPorEmail(email)) throw jaExiste();
      if (lotado()) throw new ErroDeCampo('email', 'Este Money já tem {n} contas, que é o máximo dele.', { n: MAXIMO_DE_CONTAS });
    };
    await prepararBanco();
    conferir();
    const guardada = await embaralharSenha(senha);
    await guardarCookie(await gravar(() => {
      conferir();
      return abrirSessao(criarUsuario(nome, email, guardada));
    }));
    return { ok: true };
  });
}

export async function sair() {
  const token = await tokenAtual();
  const aparelho = await idDoAparelho();
  if (token) {
    await gravar(() => {
      // Quem saiu não recebe mais notificação neste aparelho, que pode ficar com outra pessoa.
      const usuario = usuarioDaSessao(token);
      if (usuario && aparelho) desligarAparelho(usuario.id, aparelho);
      fecharSessao(token);
    });
  }
  await apagarCookie();
  await esquecerEsteAparelho();
  redirect('/entrar');
}
