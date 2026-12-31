'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { desligarOutrosAparelhos } from '@/banco/aparelhos';
import { rodar, um } from '@/banco/conexao';
import { desligarConexoes } from '@/banco/conexoes';
import { buscarPorEmail, embaralharSenha, fecharOutrasSessoes, senhaConfere } from '@/banco/usuarios';
import { idDoAparelho } from '@/lib/aparelho';
import { ErroDeCampo, texto, type Resultado } from '@/lib/campos';
import { salvar } from '@/lib/gravar';
import { apagarCookie, exigirUsuario, tokenAtual } from '@/lib/sessao';

const senhaGuardada = (id: number) => um<{ senha: string }>('SELECT senha FROM usuarios WHERE id = ?', id)!.senha;

export async function salvarPerfil(fd: FormData): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const nome = texto(fd, 'nome', 'Informe seu nome.');
    const email = texto(fd, 'email', 'Informe seu e-mail.', 160).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new ErroDeCampo('email', 'Confira o e-mail: falta algo como nome@exemplo.com.');
    const dono = buscarPorEmail(email);
    if (dono && dono.id !== u.id) throw new ErroDeCampo('email', 'Já existe uma conta com esse e-mail.');
    rodar('UPDATE usuarios SET nome = ?, email = ? WHERE id = ?', nome, email, u.id);
    revalidatePath('/', 'layout');
    return { ok: true, mensagem: 'Perfil atualizado.' };
  });
}

export async function trocarSenha(fd: FormData): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(async () => {
    if (!(await senhaConfere(String(fd.get('atual') ?? ''), senhaGuardada(u.id)))) throw new ErroDeCampo('atual', 'A senha atual não confere.');
    const nova = String(fd.get('nova') ?? '');
    if (nova.length < 8 || nova.length > 200) throw new ErroDeCampo('nova', 'Use pelo menos 8 caracteres.');
    if (nova !== String(fd.get('confirmar') ?? '')) throw new ErroDeCampo('confirmar', 'As duas senhas estão diferentes.');
    rodar('UPDATE usuarios SET senha = ? WHERE id = ?', await embaralharSenha(nova), u.id);
    fecharOutrasSessoes(u.id, (await tokenAtual())!);
    desligarOutrosAparelhos(u.id, (await idDoAparelho()) ?? 0);
    const tinhaMuse = desligarConexoes(u.id);
    revalidatePath('/', 'layout');
    return { ok: true, mensagem: tinhaMuse ? 'Senha trocada. Outros navegadores e o Muse precisarão entrar de novo.' : 'Senha trocada. Outros navegadores precisarão entrar de novo.' };
  });
}

export async function apagarMinhaConta(fd: FormData): Promise<Resultado> {
  const u = await exigirUsuario();
  const r = await salvar(async () => {
    if (!(await senhaConfere(String(fd.get('senha') ?? ''), senhaGuardada(u.id)))) throw new ErroDeCampo('senha', 'A senha não confere.');
    rodar('DELETE FROM usuarios WHERE id = ?', u.id);
    return { ok: true };
  });
  if (!r.ok) return r;
  await apagarCookie();
  redirect('/criar-conta');
}
