import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { rodar, um } from './conexao.ts';

// Este Money cria as próprias chaves e as guarda no banco, que não é público. Assim não há nada para configurar ao publicar.

export const lerChave = (nome: string) => um<{ valor: string }>('SELECT valor FROM chaves WHERE nome = ?', nome)?.valor ?? null;

/** Quem chega primeiro cria; as outras vezes não mudam nada. Só dentro de uma gravação. */
export const criarChave = (nome: string, valor: string) => rodar('INSERT INTO chaves (nome, valor) VALUES (?, ?) ON CONFLICT (nome) DO NOTHING', nome, valor);

export const temSegredo = () => lerChave('segredo') !== null;
export const criarSegredo = () => criarChave('segredo', randomBytes(32).toString('base64url'));

function segredo(): Buffer {
  const valor = lerChave('segredo');
  if (!valor) throw new Error('Falta criar o segredo deste Money.');
  return Buffer.from(valor, 'base64url');
}

export const resumir = (texto: string) => createHash('sha256').update(texto).digest('hex');

/** Entrega dados a alguém sem que dê para ler ou mudar. O `tipo` impede usar um lacre no lugar de outro. */
export function lacrar(tipo: string, dados: unknown): string {
  const inicio = randomBytes(12);
  const cifra = createCipheriv('aes-256-gcm', segredo(), inicio).setAAD(Buffer.from(tipo));
  const corpo = Buffer.concat([cifra.update(JSON.stringify(dados)), cifra.final()]);
  return Buffer.concat([inicio, cifra.getAuthTag(), corpo]).toString('base64url');
}

export function abrirLacre<T>(tipo: string, texto: string): T | null {
  try {
    const tudo = Buffer.from(texto, 'base64url');
    if (tudo.length < 30) return null;
    const cifra = createDecipheriv('aes-256-gcm', segredo(), tudo.subarray(0, 12), { authTagLength: 16 }).setAAD(Buffer.from(tipo)).setAuthTag(tudo.subarray(12, 28));
    return JSON.parse(Buffer.concat([cifra.update(tudo.subarray(28)), cifra.final()]).toString()) as T;
  } catch {
    return null;
  }
}

const assinatura = (parte: string) => createHmac('sha256', segredo()).update(`codigo:${parte}`).digest().subarray(0, 16);

/** Código de acesso assinado: um inventado é recusado sem precisar procurar no banco. */
export function novoCodigo(): string {
  const parte = randomBytes(32).toString('base64url');
  return `${parte}.${assinatura(parte).toString('base64url')}`;
}

export function codigoNosso(codigo: string): boolean {
  const [parte, marca, sobra] = codigo.split('.');
  if (!parte || !marca || sobra !== undefined || !temSegredo()) return false;
  const [veio, certa] = [Buffer.from(marca, 'base64url'), assinatura(parte)];
  return veio.length === certa.length && timingSafeEqual(veio, certa);
}
