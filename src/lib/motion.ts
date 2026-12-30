import { existsSync, statSync } from 'node:fs';
import path from 'node:path';

export type Motion = { url: string; tipo: 'lottie' | 'video' | 'imagem' };

const FORMATOS: [string, Motion['tipo']][] = [
  ['json', 'lottie'], ['webm', 'video'], ['mp4', 'video'], ['gif', 'imagem'], ['webp', 'imagem'], ['svg', 'imagem'], ['png', 'imagem'],
];

/** Procura public/motion/carregamento.(json|webm|mp4|gif|webp|svg|png). Sem arquivo, aparece a roseta provisória. */
export function encontrarMotion(): Motion | null {
  for (const [extensao, tipo] of FORMATOS) {
    const arquivo = path.join(process.cwd(), 'public', 'motion', `carregamento.${extensao}`);
    // A data no endereço evita que o navegador mostre a versão antiga quando o arquivo é trocado.
    if (existsSync(arquivo)) return { url: `/motion/carregamento.${extensao}?v=${Math.round(statSync(arquivo).mtimeMs)}`, tipo };
  }
  return null;
}
