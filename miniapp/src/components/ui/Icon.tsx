/**
 * Ikonka: public/icons/<name>.png shakli, rangi mavzudan (--primary) olinadi.
 * Qora-oq mavzuda qora, pushti-oq mavzuda pushti.
 */
export type IconName = 'home' | 'catalog' | 'cart' | 'profile' | 'location' | 'telegram' | 'instagram';

export default function Icon({ name, size = 22, className = '' }: { name: IconName; size?: number; className?: string }) {
  const url = `url(/icons/${name}.png)`;
  return (
    <span
      aria-hidden
      className={`icon ${className}`}
      style={{ width: size, height: size, WebkitMaskImage: url, maskImage: url }}
    />
  );
}
