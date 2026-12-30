import {
  Baby, Bike, Briefcase, Bus, Camera, Car, ChartLine, Coffee, Coins, CreditCard, Droplet, Dumbbell, Gamepad2, Gift, GraduationCap, HeartPulse, House,
  Landmark, Music, BookOpen, PawPrint, PiggyBank, Plane, Receipt, Repeat, ArrowLeftRight, ShieldCheck, Shirt, ShoppingBag, ShoppingCart, Smartphone, Store,
  Tag, Ticket, Utensils, Wifi, Wrench, Zap, type LucideIcon,
} from 'lucide-react';
import type { NomeDoIcone } from '@/lib/icones';

const MAPA: Record<NomeDoIcone, LucideIcon> = {
  carrinho: ShoppingCart, talheres: Utensils, cafe: Coffee, casa: House, raio: Zap, gota: Droplet, wifi: Wifi, celular: Smartphone, carro: Car, onibus: Bus,
  aviao: Plane, bicicleta: Bike, coracao: HeartPulse, haltere: Dumbbell, livro: BookOpen, formatura: GraduationCap, ingresso: Ticket, controle: Gamepad2,
  musica: Music, repetir: Repeat, sacola: ShoppingBag, camisa: Shirt, presente: Gift, pata: PawPrint, bebe: Baby, ferramenta: Wrench, maleta: Briefcase,
  loja: Store, grafico: ChartLine, moedas: Coins, cofre: PiggyBank, banco: Landmark, recibo: Receipt, escudo: ShieldCheck, camera: Camera, etiqueta: Tag,
};
const ESPECIAIS: Record<string, LucideIcon> = { transferencia: ArrowLeftRight, cartao: CreditCard };

export function Icone({ nome, tamanho = 18 }: { nome: string; tamanho?: number }) {
  const I = MAPA[nome as NomeDoIcone] ?? ESPECIAIS[nome] ?? Tag;
  return <I size={tamanho} strokeWidth={1.8} aria-hidden />;
}

/** Ícone sobre um fundo claro da própria cor. */
export function Selo({ icone, cor, tamanho = 38 }: { icone: string; cor: string; tamanho?: number }) {
  return (
    <span className="selo" style={{ width: tamanho, height: tamanho, background: `color-mix(in srgb, ${cor} var(--selo-parte), var(--folha))`, color: `color-mix(in srgb, ${cor} 72%, var(--selo-tinta))` }}>
      <Icone nome={icone} tamanho={Math.round(tamanho * 0.48)} />
    </span>
  );
}
