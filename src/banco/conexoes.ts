import { createHash, randomUUID } from 'node:crypto';
import { abrirLacre, lacrar, novoCodigo, resumir } from './chaves.ts';
import { rodar, todos, transacao, um } from './conexao.ts';
import type { Usuario } from './tipos.ts';

// Ligação com assistentes, pelo padrão OAuth 2.1. O registro do assistente e o convite não ocupam o banco:
// vão lacrados para ele e voltam conferidos. Qualquer um pode pedir um registro, então ele não pode custar uma gravação.

const DIA = 60 * 60 * 24;
// Todo acesso confere no banco se a conexão ainda existe, então desligar vale na hora e o código pode durar.
// Se durasse uma hora, cada renovação seria uma gravação, e o plano gratuito tem poucas.
export const DURACAO_DO_ACESSO = 30 * DIA;
const DURACAO_DA_RENOVACAO = 120 * DIA;
const DURACAO_DO_CONVITE = 5 * 60;
const MAXIMO_POR_PESSOA = 5;
const agora = () => Math.floor(Date.now() / 1000);

type Cliente = { retornos: string[]; nome: string };
export const registrarCliente = (c: Cliente) => lacrar('cliente', c);
export const lerCliente = (id: string) => abrirLacre<Cliente>('cliente', id);

type Convite = { id: string; usuario: number; anotar: boolean; nome: string; cliente: string; retorno: string; desafio: string; ate: number };
export const criarConvite = (c: Omit<Convite, 'id' | 'ate'>) =>
  lacrar('convite', { ...c, cliente: resumir(c.cliente), id: randomUUID(), ate: agora() + DURACAO_DO_CONVITE } satisfies Convite);

export type Codigos = { acesso: string; renovacao: string };
const prazos = () => [agora() + DURACAO_DO_ACESSO, agora() + DURACAO_DA_RENOVACAO] as const;

/** Troca o convite pelos códigos de acesso, uma vez só. null: vencido, já usado ou de outro assistente. */
export function aceitarConvite(texto: string, cliente: string, retorno: string, verificador: string): Codigos | null {
  const c = abrirLacre<Convite>('convite', texto);
  if (!c || c.ate < agora() || c.cliente !== resumir(cliente) || c.retorno !== retorno) return null;
  if (createHash('sha256').update(verificador).digest('base64url') !== c.desafio) return null;
  const [acesso, renovacao] = [novoCodigo(), novoCodigo()];
  return transacao(() => {
    if (!um('SELECT 1 FROM usuarios WHERE id = ?', c.usuario)) return null;
    const { mudou } = rodar(
      `INSERT INTO conexoes (usuario_id, nome, anotar, convite, cliente, acesso, acesso_ate, renovacao, renovacao_ate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (convite) DO NOTHING`,
      c.usuario, c.nome, c.anotar ? 1 : 0, c.id, c.cliente, resumir(acesso), prazos()[0], resumir(renovacao), prazos()[1],
    );
    if (!mudou) return null;
    rodar('DELETE FROM conexoes WHERE renovacao_ate < ?', agora());
    rodar('DELETE FROM conexoes WHERE usuario_id = ? AND id NOT IN (SELECT id FROM conexoes WHERE usuario_id = ? ORDER BY id DESC LIMIT ?)', c.usuario, c.usuario, MAXIMO_POR_PESSOA);
    return { acesso, renovacao };
  });
}

/** Códigos novos no lugar dos antigos, que param de valer. */
export function renovarConexao(antiga: string, cliente: string): Codigos | null {
  const [acesso, renovacao] = [novoCodigo(), novoCodigo()];
  const { mudou } = rodar(
    'UPDATE conexoes SET acesso = ?, acesso_ate = ?, renovacao = ?, renovacao_ate = ? WHERE renovacao = ? AND cliente = ? AND renovacao_ate >= ?',
    resumir(acesso), prazos()[0], resumir(renovacao), prazos()[1], resumir(antiga), resumir(cliente), agora(),
  );
  return mudou ? { acesso, renovacao } : null;
}

export type Conexao = { id: number; nome: string; anotar: number; criado_em: string };
export type Acesso = { conexao: number; anotar: boolean; usuario: Usuario };

export function abrirAcesso(codigo: string): Acesso | null {
  const l = um<Usuario & { conexao: number; anotar: number }>(
    `SELECT k.id AS conexao, k.anotar, u.id, u.nome, u.email, u.criado_em, u.termos_aceitos_em
     FROM conexoes k JOIN usuarios u ON u.id = k.usuario_id WHERE k.acesso = ? AND k.acesso_ate >= ?`, resumir(codigo), agora(),
  );
  if (!l) return null;
  const { conexao, anotar, ...usuario } = l;
  return { conexao, anotar: anotar === 1, usuario };
}

export const conexoes = (usuarioId: number) => todos<Conexao>('SELECT id, nome, anotar, criado_em FROM conexoes WHERE usuario_id = ? ORDER BY id DESC', usuarioId);
export const desligarConexao = (usuarioId: number, id: number) => rodar('DELETE FROM conexoes WHERE id = ? AND usuario_id = ?', id, usuarioId).mudou > 0;
export const desligarConexoes = (usuarioId: number) => rodar('DELETE FROM conexoes WHERE usuario_id = ?', usuarioId).mudou > 0;
/** O próprio assistente avisa que foi desligado do lado dele. */
export const desligarPeloCodigo = (codigo: string) => rodar('DELETE FROM conexoes WHERE acesso = ? OR renovacao = ?', resumir(codigo), resumir(codigo));
