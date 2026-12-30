'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { textosDe, type Idioma } from '@/lib/idioma';

const Contexto = createContext(textosDe('pt'));
export const useTextos = () => useContext(Contexto);

export const TextosProvider = ({ idioma, children }: { idioma: Idioma; children: ReactNode }) => <Contexto value={textosDe(idioma)}>{children}</Contexto>;
