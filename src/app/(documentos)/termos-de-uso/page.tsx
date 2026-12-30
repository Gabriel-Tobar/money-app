import { Artigo } from '@/componentes/artigo';
import { textos, titulo } from '@/lib/preferencias';
import { en } from './en';
import { es } from './es';
import { pt } from './pt';

export const generateMetadata = titulo('Termos de uso');

export default async function Pagina() {
  const x = await textos();
  return <Artigo titulo={x.t('Termos de uso')} documento={{ pt, es, en }[x.idioma]} proximo={{ href: '/termos-de-privacidade', titulo: x.t('Termos de privacidade') }} x={x} />;
}
