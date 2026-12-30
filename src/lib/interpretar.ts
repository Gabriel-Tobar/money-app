import { diaValido, diasEntre, diaNoMes, mesDe, somarDias } from './datas.ts';
import { lerValor } from './dinheiro.ts';

// Entende uma linha como "mercado 52,90 ontem nubank" ou "tênis 3x de 120 no cartão".

export type Opcao = { id: number; nome: string };
export type CategoriaOpcao = Opcao & { tipo: 'entrada' | 'saida' };
export type Contexto = {
  hoje: string;
  contas: Opcao[];
  cartoes: Opcao[];
  categorias: CategoriaOpcao[];
  /** descrição normalizada → categoria usada da última vez */
  historico: Record<string, number>;
};
export type Interpretacao = {
  tipo: 'entrada' | 'saida';
  descricao: string;
  valor: number | null;
  data: string | null;
  parcelas: number | null;
  contaId: number | null;
  cartaoId: number | null;
  categoriaId: number | null;
};

export const normalizar = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Em português, com as palavras mais comuns de quem usa o Money em espanhol ou inglês.
const PALAVRAS: Record<string, string[]> = {
  Mercado: ['mercado', 'supermercado', 'feira', 'hortifruti', 'padaria', 'acougue', 'atacadao', 'assai', 'carrefour', 'pao de acucar', 'extra', 'groceries', 'supermarket', 'panaderia'],
  'Restaurantes e delivery': ['ifood', 'restaurante', 'lanche', 'almoco', 'jantar', 'pizza', 'hamburguer', 'cafe', 'bar', 'rappi', 'sorvete', 'acai', 'mcdonalds', 'burger king', 'almuerzo', 'cena', 'lunch', 'dinner', 'restaurant', 'coffee'],
  Transporte: ['uber', '99', 'taxi', 'onibus', 'metro', 'gasolina', 'combustivel', 'posto', 'estacionamento', 'pedagio', 'oficina', 'ipva', 'passagem', 'gasoline', 'fuel', 'parking', 'bus', 'autobus'],
  Moradia: ['aluguel', 'alquiler', 'rent', 'condominio', 'iptu', 'faxina', 'moveis', 'reforma'],
  'Contas da casa': ['luz', 'electricity', 'water', 'phone', 'telefono', 'energia', 'agua', 'gas', 'internet', 'celular', 'telefone', 'enel', 'sabesp', 'cemig', 'copel', 'vivo', 'claro', 'tim'],
  Saúde: ['farmacia', 'pharmacy', 'doctor', 'dentist', 'gym', 'gimnasio', 'remedio', 'medico', 'dentista', 'consulta', 'exame', 'plano de saude', 'academia', 'psicologo', 'terapia', 'drogaria', 'drogasil'],
  Educação: ['curso', 'faculdade', 'escola', 'livro', 'mensalidade', 'material escolar', 'udemy', 'alura'],
  Lazer: ['cinema', 'show', 'viagem', 'hotel', 'airbnb', 'ingresso', 'jogo', 'passeio', 'festa', 'steam'],
  Assinaturas: ['netflix', 'spotify', 'prime video', 'disney', 'hbo', 'max', 'youtube', 'icloud', 'google one', 'assinatura', 'chatgpt', 'claude', 'globoplay'],
  Compras: ['amazon', 'mercado livre', 'shopee', 'shein', 'magalu', 'roupa', 'tenis', 'sapato', 'presente', 'renner', 'loja'],
  Pets: ['petshop', 'pet shop', 'veterinario', 'racao', 'petz', 'cobasi', 'mascota', 'pet food'],
  'Impostos e taxas': ['imposto', 'tarifa', 'taxa', 'multa', 'juros', 'anuidade', 'iof', 'das', 'darf'],
  Salário: ['salario', 'salary', 'paycheck', 'nomina', 'sueldo', 'pagamento', 'holerite', 'adiantamento', '13o', 'decimo terceiro', 'ferias'],
  'Trabalho extra': ['freela', 'freelance', 'bico', 'comissao', 'projeto', 'cliente'],
  Vendas: ['venda', 'vendi'],
  Rendimentos: ['rendimento', 'dividendos', 'juros', 'cdb', 'tesouro', 'poupanca'],
};

const VERBOS_ENTRADA = ['recebi', 'recebido', 'ganhei', 'entrou', 'entrada', 'vendi', 'recibi', 'cobre', 'gane', 'received', 'earned', 'got paid'];
const NOMES_ENTRADA = ['salario', 'holerite', 'adiantamento', 'freela', 'freelance', 'comissao', 'dividendos', 'rendimento', 'reembolso', 'venda', 'nomina', 'sueldo', 'salary', 'paycheck', 'refund'];
const VERBOS_SAIDA = ['paguei', 'gastei', 'comprei', 'gasto', 'pago', 'pague', 'gaste', 'compre', 'paid', 'spent', 'bought'];
const LIGACOES = '(?:no|na|nos|nas|do|da|de|com|em|via|pelo|pela|por|con|en|el|la|on|with|at|in|the)';

const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const contemPalavra = (texto: string, palavra: string) =>
  new RegExp(`(^|[^a-z0-9])${escapar(palavra)}($|[^a-z0-9])`).test(texto);

export function adivinharCategoria(descricao: string, tipo: 'entrada' | 'saida', ctx: Pick<Contexto, 'categorias' | 'historico'>): number | null {
  const alvo = normalizar(descricao);
  if (!alvo) return null;
  const doTipo = ctx.categorias.filter((c) => c.tipo === tipo);
  const existe = (id: number | undefined) => (id !== undefined && doTipo.some((c) => c.id === id) ? id : null);

  const igual = existe(ctx.historico[alvo]);
  if (igual) return igual;

  const peloNome = doTipo.find((c) => contemPalavra(alvo, normalizar(c.nome)));
  if (peloNome) return peloNome.id;

  let melhor: { id: number; tamanho: number } | null = null;
  for (const [nome, palavras] of Object.entries(PALAVRAS)) {
    const categoria = doTipo.find((c) => normalizar(c.nome) === normalizar(nome));
    if (!categoria) continue;
    for (const p of palavras) {
      if (p.length > (melhor?.tamanho ?? 0) && contemPalavra(alvo, p)) melhor = { id: categoria.id, tamanho: p.length };
    }
  }
  if (melhor) return melhor.id;

  const primeira = alvo.split(/\s+/)[0];
  if (primeira.length >= 4) {
    const parecida = Object.keys(ctx.historico).find((d) => d.split(/\s+/)[0] === primeira);
    if (parecida) return existe(ctx.historico[parecida]);
  }
  return null;
}

export function interpretar(entrada: string, ctx: Contexto): Interpretacao {
  // `limpo` e `resto` andam juntos, letra a letra: um serve para procurar, o outro guarda a escrita original.
  let resto = entrada.normalize('NFC').replace(/\s+/g, ' ').trim();
  let limpo = '';
  const refazer = () => {
    limpo = Array.from(resto, (c) => normalizarLetra(c)).join('');
  };
  const retirar = (inicio: number, tamanho: number) => {
    resto = `${resto.slice(0, inicio)} ${resto.slice(inicio + tamanho)}`.replace(/\s+/g, ' ').trim();
    refazer();
  };
  const tirar = (re: RegExp): RegExpExecArray | null => {
    const m = re.exec(limpo);
    if (m) retirar(m.index, m[0].length);
    return m;
  };
  refazer();

  const r: Interpretacao = { tipo: 'saida', descricao: '', valor: null, data: null, parcelas: null, contaId: null, cartaoId: null, categoriaId: null };

  if (tirar(/^\+\s*/)) r.tipo = 'entrada';
  else if (tirar(new RegExp(`^(?:${VERBOS_ENTRADA.join('|')})(?= |$)`))) r.tipo = 'entrada';
  else if (!tirar(new RegExp(`^(?:${VERBOS_SAIDA.join('|')})(?= |$)`)) && NOMES_ENTRADA.some((p) => contemPalavra(limpo, p))) r.tipo = 'entrada';

  // Conta ou cartão citado pelo nome. Nomes mais longos primeiro, para "Nubank PJ" ganhar de "Nubank".
  const origens = [
    ...ctx.cartoes.map((c) => ({ ...c, cartao: true })),
    ...ctx.contas.map((c) => ({ ...c, cartao: false })),
  ].sort((a, b) => b.nome.length - a.nome.length);
  for (const o of origens) {
    const nome = normalizar(o.nome);
    if (nome.length < 2) continue;
    if (tirar(new RegExp(`(?:(?<=^| )${LIGACOES} )?(?:(?:cartao|conta) )?(?<=^| )${escapar(nome)}(?= |$)`))) {
      if (o.cartao && r.tipo === 'saida') r.cartaoId = o.id;
      else if (!o.cartao) r.contaId = o.id;
      break;
    }
  }
  if (!r.cartaoId && !r.contaId && ctx.cartoes.length > 0 && r.tipo === 'saida') {
    if (tirar(new RegExp(`(?<=^| )${LIGACOES} (?:(?:la|the) )?(?:cartao|credito|tarjeta|card)(?: de credito)?(?= |$)`)) || tirar(/(?<=^| )(?:cartao|credito|tarjeta|credit card|card)(?: de credito)?(?= |$)/)) {
      r.cartaoId = ctx.cartoes[0].id;
    }
  }

  // Parcelas: "3x", "em 3x", "3x de 120" (aqui o valor é de cada parcela).
  const p = tirar(/(?<=^| )(?:em |en |in )?(\d{1,2}) ?x(?: (?:de |of )?(?:r\$ ?)?(\d[\d.,]*))?(?= |$)/);
  if (p) {
    const n = Number(p[1]);
    if (n >= 2 && n <= 48) {
      r.parcelas = n;
      const cada = p[2] ? lerValor(p[2]) : null;
      if (cada) r.valor = cada * n;
    }
  }

  const relativo = tirar(/(?<=^| )(anteontem|ontem|hoje|amanha|anteayer|ayer|hoy|manana|yesterday|today|tomorrow)(?= |$)/);
  if (relativo) {
    r.data = somarDias(ctx.hoje, { anteontem: -2, anteayer: -2, ontem: -1, ayer: -1, yesterday: -1, amanha: 1, manana: 1, tomorrow: 1 }[relativo[1]] ?? 0);
  } else {
    const barra = tirar(/(?<=^| )(?:(?:dia|em|en|on) )?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?= |$)/);
    if (barra) r.data = montarData(barra[1], barra[2], barra[3], ctx.hoje);
    else {
      const dia = tirar(/(?<=^| )(?:dia|day) (\d{1,2})(?= |$)/);
      if (dia && Number(dia[1]) >= 1 && Number(dia[1]) <= 31) r.data = diaNoMes(mesDe(ctx.hoje), Number(dia[1]));
    }
  }

  if (r.valor === null) {
    const mil = tirar(/(?<=^| )(?:r\$ ?)?(\d+(?:,\d+)?) mil(?: reais)?(?= |$)/);
    if (mil) r.valor = (lerValor(mil[1]) ?? 0) * 1000 || null;
    else {
      const candidatos = [...limpo.matchAll(/(?<=^| )(r\$ ?)?(\d[\d.,]*\d|\d)(?: (?:reais|real|conto|contos))?(?= |$)/g)]
        .map((m) => ({ m, valor: lerValor(m[2]), peso: (m[1] ? 4 : 0) + (/[.,]\d{1,2}$/.test(m[2]) ? 2 : 0) + (/rea|conto/.test(m[0]) ? 4 : 0) }))
        .filter((c) => c.valor !== null && c.valor > 0);
      const melhor = candidatos.sort((a, b) => b.peso - a.peso || b.m.index - a.m.index)[0];
      if (melhor) {
        r.valor = melhor.valor;
        retirar(melhor.m.index, melhor.m[0].length);
      }
    }
  }

  tirar(new RegExp(`^${LIGACOES}(?= |$)`));
  while (tirar(new RegExp(`(?<=^| )${LIGACOES}$`)));
  r.descricao = resto.charAt(0).toUpperCase() + resto.slice(1);
  r.categoriaId = adivinharCategoria(resto, r.tipo, ctx);
  return r;
}

const normalizarLetra = (c: string) => {
  const n = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return n.length === c.length ? n : c.toLowerCase().length === c.length ? c.toLowerCase() : c;
};

/** Dia e mês, com ou sem ano, viram uma data; nulo quando ela não existe. */
export function montarData(d: string, m: string, a: string | undefined, hoje: string): string | null {
  const dd = d.padStart(2, '0');
  const mm = m.padStart(2, '0');
  const ano = Number(hoje.slice(0, 4));
  if (a) {
    const data = `${a.length === 2 ? `20${a}` : a}-${mm}-${dd}`;
    return diaValido(data) ? data : null;
  }
  // Sem ano, vale a data mais próxima de hoje (em janeiro, "28/12" é do ano passado).
  const opcoes = [ano - 1, ano, ano + 1].map((x) => `${x}-${mm}-${dd}`).filter(diaValido);
  return opcoes.sort((x, y) => Math.abs(diasEntre(hoje, x)) - Math.abs(diasEntre(hoje, y)))[0] ?? null;
}
