// O que toda conta nova recebe para já sair usando.
export const CORES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];

export const CATEGORIAS_INICIAIS: { nome: string; tipo: 'entrada' | 'saida'; icone: string; cor: string }[] = [
  { nome: 'Mercado', tipo: 'saida', icone: 'carrinho', cor: '#008a17' },
  { nome: 'Restaurantes e delivery', tipo: 'saida', icone: 'talheres', cor: '#f47230' },
  { nome: 'Moradia', tipo: 'saida', icone: 'casa', cor: '#257de0' },
  { nome: 'Contas da casa', tipo: 'saida', icone: 'raio', cor: '#f2a600' },
  { nome: 'Transporte', tipo: 'saida', icone: 'carro', cor: '#6a4ce2' },
  { nome: 'Saúde', tipo: 'saida', icone: 'coracao', cor: '#ec4647' },
  { nome: 'Educação', tipo: 'saida', icone: 'livro', cor: '#257de0' },
  { nome: 'Lazer', tipo: 'saida', icone: 'ingresso', cor: '#ee7fac' },
  { nome: 'Assinaturas', tipo: 'saida', icone: 'repetir', cor: '#6a4ce2' },
  { nome: 'Compras', tipo: 'saida', icone: 'sacola', cor: '#ee7fac' },
  { nome: 'Pets', tipo: 'saida', icone: 'pata', cor: '#f2a600' },
  { nome: 'Impostos e taxas', tipo: 'saida', icone: 'recibo', cor: '#ec4647' },
  { nome: 'Outros gastos', tipo: 'saida', icone: 'etiqueta', cor: '#f47230' },
  { nome: 'Salário', tipo: 'entrada', icone: 'maleta', cor: '#00b894' },
  { nome: 'Trabalho extra', tipo: 'entrada', icone: 'ferramenta', cor: '#257de0' },
  { nome: 'Vendas', tipo: 'entrada', icone: 'loja', cor: '#f47230' },
  { nome: 'Rendimentos', tipo: 'entrada', icone: 'grafico', cor: '#6a4ce2' },
  { nome: 'Outras entradas', tipo: 'entrada', icone: 'moedas', cor: '#f2a600' },
];
