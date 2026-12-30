import Link from 'next/link';
import { textos, titulo } from '@/lib/preferencias';

export const generateMetadata = titulo('Página não encontrada');

export default async function NaoEncontrada() {
  const { t } = await textos();
  return (
    <main style={{ minHeight: '100dvh', display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 14, padding: 24, textAlign: 'center' }}>
      <h1>{t('Página não encontrada')}</h1>
      <p>{t('O endereço pode ter mudado ou sido digitado errado.')}</p>
      <Link href="/" className="botao botao-primario">{t('Ir para o início')}</Link>
    </main>
  );
}
