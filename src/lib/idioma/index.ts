import { createElement, Fragment, type ReactNode } from 'react';
import * as datas from '../datas.ts';
import type { Idioma } from '../datas.ts';
import * as dinheiro from '../dinheiro.ts';
import { nomes, textos, type Chave } from './dicionario.ts';

// O texto em português é a própria chave: t('Salvar'). O que muda entra entre chaves: t('Restam {valor}', { valor }).
// Chave sem tradução não compila, porque `Chave` vem do dicionário.

export type { Chave, Idioma };
export type Troca = Record<string, string | number>;
export const IDIOMAS: Record<Idioma, string> = { pt: 'Português', es: 'Español', en: 'English' };
export const ehIdioma = (v: unknown): v is Idioma => typeof v === 'string' && Object.hasOwn(IDIOMAS, v);

const COLUNA = { es: 0, en: 1 } as const;

const preencher = (texto: string, troca?: Troca) => (troca ? texto.replace(/\{(\w+)\}/g, (_, nome: string) => String(troca[nome] ?? '')) : texto);

function criar(idioma: Idioma) {
  const achar = (chave: Chave): string => (idioma === 'pt' ? chave : textos[chave][COLUNA[idioma]]);
  return {
    idioma,
    t: (chave: Chave, troca?: Troca) => preencher(achar(chave), troca),
    /** Como t(), mas com pedaços de tela no lugar dos nomes: links, negrito. */
    rico: (chave: Chave, troca: Record<string, ReactNode>): ReactNode =>
      achar(chave).split(/\{(\w+)\}/).map((parte, i) => createElement(Fragment, { key: i }, i % 2 ? troca[parte] : parte)),
    /** Nomes que o Money cria (categorias, conta principal) aparecem no idioma escolhido. O que a pessoa escreveu fica como está. */
    dado: (nome: string) => (idioma === 'pt' ? nome : (nomes[nome]?.[COLUNA[idioma]] ?? nome)),
    formatar: (v: number) => dinheiro.formatar(v, idioma),
    formatarNumero: (v: number) => dinheiro.formatarNumero(v, idioma),
    comSinal: (v: number) => dinheiro.comSinal(v, idioma),
    compacto: (v: number) => dinheiro.compacto(v, idioma),
    porcento: (v: number) => dinheiro.porcento(v, idioma),
    nomeDoMes: (mes: string, estilo?: 'longo' | 'curto' | 'so-mes') => datas.nomeDoMes(mes, estilo, idioma),
    diaPorExtenso: (dia: string, referencia?: string) => datas.diaPorExtenso(dia, referencia, idioma),
    diaCurto: (dia: string) => datas.diaCurto(dia, idioma),
    diaCompleto: (dia: string) => datas.diaCompleto(dia, idioma),
    diaDaSemana: (dia: string) => datas.diaDaSemana(dia, idioma),
    distancia: (dia: string, ref: string) => datas.distancia(dia, ref, idioma),
  };
}

export type Textos = ReturnType<typeof criar>;
const PRONTOS: Record<Idioma, Textos> = { pt: criar('pt'), es: criar('es'), en: criar('en') };
export const textosDe = (idioma: Idioma) => PRONTOS[idioma];

/** O nome digitado é só a tradução do nome que já está guardado? Então nada mudou. */
export const mesmoNome = (guardado: string, digitado: string) => nomes[guardado]?.includes(digitado) ?? false;
