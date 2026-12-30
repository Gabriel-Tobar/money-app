export const NOMES_DOS_ICONES = [
  'carrinho', 'talheres', 'cafe', 'casa', 'raio', 'gota', 'wifi', 'celular', 'carro', 'onibus', 'aviao', 'bicicleta',
  'coracao', 'haltere', 'livro', 'formatura', 'ingresso', 'controle', 'musica', 'repetir', 'sacola', 'camisa', 'presente', 'pata',
  'bebe', 'ferramenta', 'maleta', 'loja', 'grafico', 'moedas', 'cofre', 'banco', 'recibo', 'escudo', 'camera', 'etiqueta',
] as const;
export type NomeDoIcone = (typeof NOMES_DOS_ICONES)[number];
