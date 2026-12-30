import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { NUVEM, rodar, transacao, um } from './conexao.ts';
import { CATEGORIAS_INICIAIS } from './padroes.ts';
import type { Usuario } from './tipos.ts';

const derivar = promisify(scrypt) as (senha: string, sal: Buffer, tamanho: number) => Promise<Buffer>;

export async function embaralharSenha(senha: string): Promise<string> {
  const sal = randomBytes(16);
  return `${sal.toString('hex')}:${(await derivar(senha.normalize('NFKC'), sal, 64)).toString('hex')}`;
}

export async function senhaConfere(senha: string, guardada: string): Promise<boolean> {
  const [sal, esperado] = guardada.split(':').map((p) => Buffer.from(p, 'hex'));
  return timingSafeEqual(await derivar(senha.normalize('NFKC'), sal, 64), esperado);
}

export const buscarPorEmail = (email: string) =>
  um<{ id: number; senha: string }>('SELECT id, senha FROM usuarios WHERE email = ?', email);

// Na nuvem o endereço é público. O limite evita que desconhecidos ocupem o Money da família.
export const MAXIMO_DE_CONTAS = Number(process.env.MONEY_MAX_CONTAS) || 5;
export const lotado = () => NUVEM && um<{ n: number }>('SELECT COUNT(*) AS n FROM usuarios')!.n >= MAXIMO_DE_CONTAS;

export function criarUsuario(nome: string, email: string, senhaEmbaralhada: string): number {
  return transacao(() => {
    const { id } = rodar(
      "INSERT INTO usuarios (nome, email, senha, termos_aceitos_em) VALUES (?, ?, ?, datetime('now'))",
      nome, email, senhaEmbaralhada,
    );
    for (const c of CATEGORIAS_INICIAIS) {
      rodar('INSERT INTO categorias (usuario_id, nome, tipo, icone, cor) VALUES (?, ?, ?, ?, ?)', id, c.nome, c.tipo, c.icone, c.cor);
    }
    rodar("INSERT INTO contas (usuario_id, nome, tipo, cor) VALUES (?, 'Conta principal', 'corrente', '#257de0')", id);
    return id;
  });
}

// Sessões: o navegador guarda o código, o banco guarda só o resumo dele.
export const DURACAO_DA_SESSAO = 60 * 60 * 24 * 30;
const resumir = (token: string) => createHash('sha256').update(token).digest('hex');
const agora = () => Math.floor(Date.now() / 1000);

export function abrirSessao(usuarioId: number): string {
  const token = randomBytes(32).toString('base64url');
  rodar('DELETE FROM sessoes WHERE expira_em < ?', agora());
  rodar('INSERT INTO sessoes (token, usuario_id, expira_em) VALUES (?, ?, ?)', resumir(token), usuarioId, agora() + DURACAO_DA_SESSAO);
  return token;
}

export const fecharSessao = (token: string) => rodar('DELETE FROM sessoes WHERE token = ?', resumir(token));

export const fecharOutrasSessoes = (usuarioId: number, tokenAtual: string) =>
  rodar('DELETE FROM sessoes WHERE usuario_id = ? AND token <> ?', usuarioId, resumir(tokenAtual));

export const usuarioDaSessao = (token: string) =>
  um<Usuario>(
    `SELECT u.id, u.nome, u.email, u.criado_em, u.termos_aceitos_em
     FROM sessoes s JOIN usuarios u ON u.id = s.usuario_id
     WHERE s.token = ? AND s.expira_em >= ?`,
    resumir(token), agora(),
  );
