import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as d from '../src/lib/datas.ts';
import { conferirLancamento } from '../src/lib/conferir.ts';
import { compacto, dividir, formatar, lerValor } from '../src/lib/dinheiro.ts';
import { datasDaFatura, estadoDaFatura, faturaDaCompra } from '../src/lib/fatura.ts';
import { decodificar, lerExtrato } from '../src/lib/importar.ts';
import { interpretar, type Contexto } from '../src/lib/interpretar.ts';
import { ocorrencias, pesoMensal } from '../src/lib/recorrencia.ts';

test('datas: meses curtos, viradas de ano e distâncias', () => {
  assert.equal(d.somarMeses('2027-01-31', 1), '2027-02-28');
  assert.equal(d.somarMeses('2027-01-31', 2), '2027-03-31');
  assert.equal(d.somarMes('2026-12', 1), '2027-01');
  assert.equal(d.somarMes('2026-01', -1), '2025-12');
  assert.equal(d.somarDias('2026-12-31', 1), '2027-01-01');
  assert.equal(d.fimDoMes('2028-02'), '2028-02-29');
  assert.equal(d.diasEntre('2026-12-30', '2027-01-02'), 3);
  assert.equal(d.diaValido('2026-02-30'), false);
  assert.deepEqual(d.listaDeMeses('2026-11', '2027-01'), ['2026-11', '2026-12', '2027-01']);
  assert.equal(d.distancia('2026-12-29', '2026-12-30'), 'ontem');
});

test('dinheiro: leitura de formatos e divisão sem perder centavos', () => {
  assert.equal(lerValor('1.234,56'), 123456);
  assert.equal(lerValor('1234.56'), 123456);
  assert.equal(lerValor('1,234.56'), 123456);
  assert.equal(lerValor('R$ 50'), 5000);
  assert.equal(lerValor('1.500'), 150000);
  assert.equal(lerValor('-12,5'), -1250);
  assert.equal(lerValor('abc'), null);
  assert.equal(formatar(-123456).replace(/\s/g, ' '), '−R$ 1.234,56');
  assert.equal(compacto(250000), '2,5 mil');
  assert.deepEqual(dividir(10000, 3), [3334, 3333, 3333]);
});

test('fatura: fechamento, virada de mês e estados', () => {
  const venceDepois = { dia_fechamento: 3, dia_vencimento: 10 };
  assert.equal(faturaDaCompra('2026-12-02', venceDepois), '2026-12');
  assert.equal(faturaDaCompra('2026-12-03', venceDepois), '2027-01');
  const venceNoMesSeguinte = { dia_fechamento: 28, dia_vencimento: 7 };
  assert.equal(faturaDaCompra('2026-12-27', venceNoMesSeguinte), '2027-01');
  assert.equal(faturaDaCompra('2026-12-28', venceNoMesSeguinte), '2027-02');
  assert.deepEqual(datasDaFatura('2027-01', venceNoMesSeguinte), { fecha: '2026-12-28', vence: '2027-01-07' });
  // Toda compra cai numa fatura que fecha depois dela.
  for (const c of [venceDepois, venceNoMesSeguinte, { dia_fechamento: 31, dia_vencimento: 8 }]) {
    for (let i = 0, dia = '2026-01-01'; i < 800; i++, dia = d.somarDias(dia, 1)) {
      const f = faturaDaCompra(dia, c);
      assert.ok(datasDaFatura(f, c).fecha > dia, `${dia} em ${f}`);
      assert.ok(datasDaFatura(d.somarMes(f, -1), c).fecha <= dia, `${dia} caberia antes de ${f}`);
    }
  }
  const datas = { fecha: '2026-12-28', vence: '2027-01-07' };
  assert.equal(estadoDaFatura(100, 0, datas, '2026-12-27'), 'aberta');
  assert.equal(estadoDaFatura(100, 0, datas, '2026-12-28'), 'fechada');
  assert.equal(estadoDaFatura(100, 0, datas, '2027-01-08'), 'vencida');
  assert.equal(estadoDaFatura(100, 100, datas, '2027-01-08'), 'paga');
});

test('recorrência: dia 31, limite e fim', () => {
  assert.deepEqual(ocorrencias('2027-01-31', 'mensal', null, '2027-04-30', null), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  assert.deepEqual(ocorrencias('2027-01-05', 'mensal', '2027-02-05', '2027-12-31', '2027-04-01'), ['2027-03-05']);
  assert.equal(ocorrencias('2027-01-01', 'semanal', null, '2027-01-31', null).length, 5);
  assert.equal(pesoMensal(12000, 'anual'), 1000);
});

const ctx: Contexto = {
  hoje: '2026-12-30',
  contas: [{ id: 1, nome: 'Nubank' }, { id: 2, nome: 'Carteira' }],
  cartoes: [{ id: 7, nome: 'Nubank Roxo' }],
  categorias: [
    { id: 10, nome: 'Mercado', tipo: 'saida' }, { id: 11, nome: 'Transporte', tipo: 'saida' },
    { id: 12, nome: 'Compras', tipo: 'saida' }, { id: 13, nome: 'Pets', tipo: 'saida' }, { id: 20, nome: 'Salário', tipo: 'entrada' },
  ],
  historico: { 'dona lurdes': 10 },
};

test('texto rápido: casos do dia a dia', () => {
  const ler = (t: string) => interpretar(t, ctx);
  assert.deepEqual(ler('mercado 52,90 ontem nubank'), { tipo: 'saida', descricao: 'Mercado', valor: 5290, data: '2026-12-29', parcelas: null, contaId: 1, cartaoId: null, categoriaId: 10 });
  assert.deepEqual(ler('Tênis 3x de 120 no nubank roxo'), { tipo: 'saida', descricao: 'Tênis', valor: 36000, data: null, parcelas: 3, contaId: null, cartaoId: 7, categoriaId: 12 });
  assert.equal(ler('recebi salário 5.200,00').tipo, 'entrada');
  assert.equal(ler('recebi salário 5.200,00').valor, 520000);
  assert.equal(ler('+300 venda da bicicleta').tipo, 'entrada');
  assert.equal(ler('+300 venda da bicicleta').descricao, 'Venda da bicicleta');
  assert.equal(ler('geladeira 2400 em 10x no cartão').cartaoId, 7);
  assert.equal(ler('geladeira 2400 em 10x no cartão').valor, 240000);
  assert.equal(ler('geladeira 2400 em 10x no cartão').descricao, 'Geladeira');
  assert.equal(ler('uber 18,50 28/12').data, '2026-12-28');
  assert.equal(ler('uber 18,50 05/01').data, '2027-01-05');
  assert.equal(ler('aluguel 1,5 mil dia 5').valor, 150000);
  assert.equal(ler('aluguel 1,5 mil dia 5').data, '2026-12-05');
  assert.equal(ler('Dona Lurdes 40').categoriaId, 10);
  assert.equal(ler('pão de açúcar 87,30').descricao, 'Pão de açúcar');
  assert.equal(ler('pão de açúcar 87,30').categoriaId, 10);
  assert.equal(ler('').valor, null);
});

test('extrato OFX e CSV', () => {
  const ofx = '<OFX><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261205120000[-3:BRT]<TRNAMT>-45.90<FITID>abc1<MEMO>Padaria &amp; Cia</STMTTRN><STMTTRN><DTPOSTED>20261206</DTPOSTED><TRNAMT>1500.00</TRNAMT><FITID>abc2</FITID><MEMO>Pix recebido</MEMO></STMTTRN></OFX>';
  assert.deepEqual(lerExtrato(ofx), { formato: 'ofx', linhas: [
    { idExterno: 'abc1', data: '2026-12-05', descricao: 'Padaria & Cia', valor: -4590 },
    { idExterno: 'abc2', data: '2026-12-06', descricao: 'Pix recebido', valor: 150000 },
  ] });
  const nu = lerExtrato('date,title,amount\n2026-12-01,"Loja, Centro",89.90\n2026-12-01,"Loja, Centro",89.90\n');
  assert.equal(nu.linhas.length, 2);
  assert.notEqual(nu.linhas[0].idExterno, nu.linhas[1].idExterno);
  assert.equal(nu.linhas[0].descricao, 'Loja, Centro');
  const banco = lerExtrato('Extrato da conta;;\nPeríodo;dez;\nData;Histórico;Valor\n05/12/2026;Pagamento de boleto;-1.250,00\n;Saldo;99\n');
  assert.deepEqual(banco.linhas.map((l) => [l.data, l.valor]), [['2026-12-05', -125000]]);
  assert.equal(decodificar(new Uint8Array([0x50, 0xe3, 0x6f])), 'Pão');
  assert.deepEqual(lerExtrato('qualquer coisa').linhas, []);
});

test('conferência antes de salvar: cobra o que falta na mesma ordem do servidor', () => {
  const certo = { tipo: 'saida', valor: '5290', data: '2026-12-30', descricao: 'Mercado', origem: 'conta:1', repete: 'nao' };
  const falta = (troca: Record<string, string>) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries({ ...certo, ...troca })) fd.set(k, v);
    return conferirLancamento(fd)?.campo ?? null;
  };
  assert.equal(falta({}), null);
  assert.equal(falta({ valor: '0', data: '', descricao: '' }), 'valor');
  assert.equal(falta({ data: 'incompleta', descricao: '' }), 'data');
  assert.equal(falta({ descricao: '  ' }), 'descricao');
  assert.equal(falta({ origem: '' }), 'origem');
  assert.equal(falta({ repete: 'parcelado', parcelas: '1' }), 'parcelas');
  assert.equal(falta({ repete: 'parcelado', parcelas: '3', valor: '2' }), 'valor');
  assert.equal(falta({ tipo: 'transferencia', descricao: '', origem: '', conta: '1', destino: '2' }), null);
  assert.equal(falta({ tipo: 'transferencia', conta: '1', destino: '' }), 'destino');
  assert.equal(falta({ tipo: 'transferencia', conta: '1', destino: '1' }), 'destino');
});
