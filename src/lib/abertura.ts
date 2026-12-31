export const JA_VIU = 'money:abertura';

/**
 * Roda antes da primeira pintura: decide se mostra a abertura, para a página não piscar antes dela.
 * Vale uma vez por aparelho; depois disso o Money abre direto. Quem abre um dos termos vai para a leitura, sem abertura.
 */
export const ANTES_DE_PINTAR = `try{if(!localStorage.getItem('${JA_VIU}')&&!location.pathname.startsWith('/termos'))document.documentElement.setAttribute('data-abertura','')}catch(e){}`;
