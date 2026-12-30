export const JA_VIU = 'money:abertura';

/**
 * Roda antes da primeira pintura: decide se esta aba mostra a abertura, para a página não piscar antes dela.
 * Vale uma vez por aba. Quem abre direto um dos termos vai para a leitura, sem abertura.
 */
export const ANTES_DE_PINTAR = `try{if(!sessionStorage.getItem('${JA_VIU}')&&!location.pathname.startsWith('/termos'))document.documentElement.setAttribute('data-abertura','')}catch(e){}`;
