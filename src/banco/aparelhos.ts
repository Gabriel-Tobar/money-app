import type { Idioma } from '../lib/datas.ts';
import { criarChave, lerChave } from './chaves.ts';
import { rodar, todos, um } from './conexao.ts';

export type Aparelho = { id: number; endereco: string; chave: string; segredo: string; idioma: Idioma };
export type Escolhas = { gastos: boolean; contas: boolean; resumo: boolean };

const COLUNAS = 'id, endereco, chave, segredo, idioma';
const MAXIMO_POR_PESSOA = 8;

export const aparelhos = (usuarioId: number) => todos<Aparelho>(`SELECT ${COLUNAS} FROM aparelhos WHERE usuario_id = ? ORDER BY id`, usuarioId);
export const aparelho = (usuarioId: number, id: number) => um<Aparelho>(`SELECT ${COLUNAS} FROM aparelhos WHERE id = ? AND usuario_id = ?`, id, usuarioId) ?? null;

/** O mesmo navegador com outra pessoa passa a ser dela: ninguém recebe o aviso de outro. */
export function ligarAparelho(usuarioId: number, a: Omit<Aparelho, 'id'>, antigo: number | null): number {
  if (antigo) rodar('DELETE FROM aparelhos WHERE id = ? AND usuario_id = ? AND endereco <> ?', antigo, usuarioId, a.endereco);
  rodar(
    `INSERT INTO aparelhos (usuario_id, endereco, chave, segredo, idioma) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (endereco) DO UPDATE SET usuario_id = excluded.usuario_id, chave = excluded.chave, segredo = excluded.segredo, idioma = excluded.idioma`,
    usuarioId, a.endereco, a.chave, a.segredo, a.idioma,
  );
  rodar('DELETE FROM aparelhos WHERE usuario_id = ? AND id NOT IN (SELECT id FROM aparelhos WHERE usuario_id = ? ORDER BY id DESC LIMIT ?)', usuarioId, usuarioId, MAXIMO_POR_PESSOA);
  return um<{ id: number }>('SELECT id FROM aparelhos WHERE endereco = ?', a.endereco)!.id;
}

export const desligarAparelho = (usuarioId: number, id: number) => rodar('DELETE FROM aparelhos WHERE id = ? AND usuario_id = ?', id, usuarioId);
export const desligarOutrosAparelhos = (usuarioId: number, este: number) => rodar('DELETE FROM aparelhos WHERE usuario_id = ? AND id <> ?', usuarioId, este);
/** O serviço de notificação disse que o endereço não existe mais. */
export const esquecerAparelhos = (ids: number[]) => ids.forEach((id) => rodar('DELETE FROM aparelhos WHERE id = ?', id));

export function escolhas(usuarioId: number): Escolhas {
  const l = um<Record<keyof Escolhas, number>>('SELECT avisar_gastos AS gastos, avisar_contas AS contas, avisar_resumo AS resumo FROM usuarios WHERE id = ?', usuarioId)!;
  return { gastos: l.gastos === 1, contas: l.contas === 1, resumo: l.resumo === 1 };
}
export const guardarEscolhas = (usuarioId: number, e: Escolhas) =>
  rodar('UPDATE usuarios SET avisar_gastos = ?, avisar_contas = ?, avisar_resumo = ? WHERE id = ?', +e.gastos, +e.contas, +e.resumo, usuarioId);

export const comAparelho = () => todos<{ id: number }>('SELECT DISTINCT usuario_id AS id FROM aparelhos').map((l) => l.id);

export type ChavesDeEnvio = { publica: string; privada: string };
export function chavesDeEnvio(): ChavesDeEnvio | null {
  const [publica, privada] = [lerChave('envio_publica'), lerChave('envio_privada')];
  return publica && privada ? { publica, privada } : null;
}
/** As duas entram juntas: se já existe um par, o novo é ignorado por inteiro. */
export function criarChavesDeEnvio(par: ChavesDeEnvio) {
  if (chavesDeEnvio()) return;
  criarChave('envio_publica', par.publica);
  criarChave('envio_privada', par.privada);
}
