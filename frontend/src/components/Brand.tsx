import { Calendar } from 'lucide-react';

/** Marca: um glifo chapado e o nome na fonte da interface. */
export function Logo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'h-6 w-6 rounded-md' : 'h-7 w-7 rounded-lg';
  const icon = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const text = size === 'sm' ? 'text-[17px]' : 'text-lg';
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={`inline-flex items-center justify-center bg-tinta text-white ${box}`}>
        <Calendar className={icon} strokeWidth={1.75} />
      </span>
      <span className={`font-semibold tracking-normal text-tinta ${text}`}>BookEasy</span>
    </span>
  );
}

/**
 * Assinatura do redesign: o círculo de caneta em volta do horário escolhido,
 * como se marca na agenda de papel do balcão. Use só no horário escolhido.
 */
export function PenCircle({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 76 38"
      fill="none"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute -rotate-2 text-acento ${className}`}
    >
      <path
        d="M8 21C7 10 30 4 52 5C70 6 75 17 67 26C57 35 21 36 10 29C3 24 8 14 22 10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
