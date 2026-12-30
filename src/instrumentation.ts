/** O servidor da Vercel usa o horário de Londres, e lá o dia vira às 21h daqui. */
export function register() {
  if (process.env.VERCEL) process.env.TZ = 'America/Sao_Paulo';
}
