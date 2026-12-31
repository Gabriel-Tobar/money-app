// Cria uma conta de demonstração com seis meses de movimento.
// Uso: npm run exemplo   →   entra com demo@money.local / demonstracao
import { rodar, transacao, um } from '../src/banco/conexao.ts';
import { criarRecorrencia, inserir, inserirParcelado, type Origem } from '../src/banco/lancar.ts';
import { buscarPorEmail, criarUsuario, embaralharSenha } from '../src/banco/usuarios.ts';
import { diaNoMes, hoje as agora, mesDe, somarMes } from '../src/lib/datas.ts';
import { datasDaFatura, faturaDaCompra } from '../src/lib/fatura.ts';

const EMAIL = 'demo@money.local';
const SENHA = 'demonstracao';
const hoje = agora();
const mesAtual = mesDe(hoje);

if (buscarPorEmail(EMAIL)) {
  console.log(`A conta ${EMAIL} já existe. Para refazer, apague-a em Configurações e rode de novo.`);
  process.exit(0);
}

// Sorteio com semente fixa: a demonstração sai sempre igual.
let semente = 7;
const sorte = () => (semente = (semente * 48271) % 2147483647) / 2147483647;
const entre = (a: number, b: number) => Math.round((a + sorte() * (b - a)) * 100);

const u = criarUsuario('Marina Duarte', EMAIL, await embaralharSenha(SENHA));
const cat = (nome: string) => um<{ id: number }>('SELECT id FROM categorias WHERE usuario_id = ? AND nome = ?', u, nome)!.id;

transacao(() => {
  rodar('UPDATE usuarios SET limite_mensal = 480000 WHERE id = ?', u);
  const conta = um<{ id: number }>('SELECT id FROM contas WHERE usuario_id = ?', u)!.id;
  rodar("UPDATE contas SET nome = 'Banco do dia a dia', saldo_inicial = 184000 WHERE id = ?", conta);
  const reserva = rodar("INSERT INTO contas (usuario_id, nome, tipo, saldo_inicial, cor) VALUES (?, 'Poupança', 'poupanca', 620000, '#00b894')", u).id;
  const carteira = rodar("INSERT INTO contas (usuario_id, nome, tipo, saldo_inicial, cor) VALUES (?, 'Carteira', 'dinheiro', 90000, '#f2a600')", u).id;
  const cartao = rodar("INSERT INTO cartoes (usuario_id, nome, limite, dia_fechamento, dia_vencimento, cor, conta_id) VALUES (?, 'Cartão roxo', 650000, 28, 7, '#6a4ce2', ?)", u, conta).id;
  const ciclo = { dia_fechamento: 28, dia_vencimento: 7 };
  const naConta: Origem = { conta };
  const noCartao: Origem = { cartao };

  const fixo = (tipo: 'entrada' | 'saida', descricao: string, valor: number, categoria: string, dia: number, origem: Origem) =>
    criarRecorrencia(u, { tipo, descricao, valor, categoriaId: cat(categoria), origem, frequencia: 'mensal', inicio: diaNoMes(somarMes(mesAtual, -5), dia), fim: null }, hoje, true);
  fixo('entrada', 'Salário', 580000, 'Salário', 5, naConta);
  fixo('saida', 'Aluguel', 165000, 'Moradia', 10, naConta);
  fixo('saida', 'Internet', 11990, 'Contas da casa', 15, naConta);
  fixo('saida', 'Academia', 10990, 'Saúde', 8, noCartao);
  fixo('saida', 'Streaming', 5590, 'Assinaturas', 12, noCartao);

  const gastar = (mes: string, dia: number, descricao: string, valor: number, categoria: string, origem: Origem) => {
    const data = diaNoMes(mes, dia);
    if (data <= hoje) inserir(u, { tipo: 'saida', descricao, valor, data, pago: true, origem, categoriaId: cat(categoria) }, hoje);
  };
  for (let i = -5; i <= 0; i++) {
    const mes = somarMes(mesAtual, i);
    for (const dia of [3, 11, 19, 27]) gastar(mes, dia, 'Mercado', entre(140, 290), 'Mercado', dia % 2 ? noCartao : naConta);
    for (const dia of [6, 13, 21, 26]) gastar(mes, dia, 'Delivery', entre(38, 96), 'Restaurantes e delivery', noCartao);
    for (const dia of [4, 9, 16, 23, 28]) gastar(mes, dia, 'Corrida por aplicativo', entre(14, 42), 'Transporte', noCartao);
    gastar(mes, 14, 'Conta de luz', entre(120, 210), 'Contas da casa', naConta);
    gastar(mes, 18, 'Farmácia', entre(30, 140), 'Saúde', { conta: carteira });
    gastar(mes, 22, i % 2 ? 'Cinema' : 'Show', entre(50, 180), 'Lazer', noCartao);
    if (i % 2 === 0) {
      const data = diaNoMes(mes, 20);
      if (data <= hoje) inserir(u, { tipo: 'entrada', descricao: 'Projeto avulso', valor: entre(400, 1100), data, pago: true, origem: naConta, categoriaId: cat('Trabalho extra') }, hoje);
    }
    const guardar = diaNoMes(mes, 6);
    if (guardar <= hoje) {
      rodar("INSERT INTO lancamentos (usuario_id, tipo, descricao, valor, data, pago_em, conta_id, conta_destino_id) VALUES (?, 'transferencia', 'Guardar na poupança', 40000, ?, ?, ?, ?)", u, guardar, guardar, conta, reserva);
    }
  }
  inserirParcelado(u, { tipo: 'saida', descricao: 'Notebook', valor: 359900, data: diaNoMes(somarMes(mesAtual, -2), 17), pago: true, origem: noCartao, categoriaId: cat('Compras') }, 10, hoje);
  inserir(u, { tipo: 'saida', descricao: 'Dentista', valor: 28000, data: diaNoMes(somarMes(mesAtual, 1), 4), pago: false, origem: naConta, categoriaId: cat('Saúde') }, hoje);

  // Faturas já vencidas ficam pagas.
  for (let f = faturaDaCompra(diaNoMes(somarMes(mesAtual, -5), 1), ciclo); datasDaFatura(f, ciclo).vence <= hoje; f = somarMes(f, 1)) {
    const { total } = um<{ total: number | null }>("SELECT SUM(valor) AS total FROM lancamentos WHERE cartao_id = ? AND fatura = ? AND tipo = 'saida'", cartao, f)!;
    const { vence } = datasDaFatura(f, ciclo);
    if (total) rodar("INSERT INTO lancamentos (usuario_id, tipo, descricao, valor, data, pago_em, conta_id, cartao_id, fatura) VALUES (?, 'fatura', 'Fatura Cartão roxo', ?, ?, ?, ?, ?, ?)", u, total, vence, vence, conta, cartao, f);
  }

  for (const [categoria, valor] of [['Mercado', 90000], ['Restaurantes e delivery', 30000], ['Transporte', 18000], ['Lazer', 15000], ['Saúde', 25000]] as const) {
    rodar('INSERT INTO orcamentos (usuario_id, categoria_id, valor) VALUES (?, ?, ?)', u, cat(categoria), valor);
  }
  const viagem = rodar("INSERT INTO metas (usuario_id, nome, valor, prazo, icone, cor, criada_em) VALUES (?, 'Viagem para o Nordeste', 600000, ?, 'aviao', '#257de0', ?)", u, diaNoMes(somarMes(mesAtual, 7), 1), hoje).id;
  const emergencia = rodar("INSERT INTO metas (usuario_id, nome, valor, prazo, icone, cor, criada_em) VALUES (?, 'Reserva de emergência', 1500000, NULL, 'escudo', '#008a17', ?)", u, hoje).id;
  for (let i = -5; i <= 0; i++) {
    const data = diaNoMes(somarMes(mesAtual, i), 1);
    rodar('INSERT INTO metas_movimentos (meta_id, valor, data) VALUES (?, 35000, ?)', viagem, data);
    rodar('INSERT INTO metas_movimentos (meta_id, valor, data) VALUES (?, 60000, ?)', emergencia, data);
  }
});

console.log(`Pronto. Entre com ${EMAIL} e a senha ${SENHA}.`);
