import { product } from '@/lib/product';

export function BottleArt() {
  return (
    <svg viewBox="0 0 120 300" role="img" aria-label={`${product.name} water bottle`} className="h-64 w-auto sm:h-80">
      <rect x="42" y="8" width="36" height="34" rx="7" fill="#0f172a" />
      <rect x="47" y="40" width="26" height="18" fill="#94a3b8" />
      <path d="M47 56C47 72 22 76 22 104V270q0 22 22 22h32q22 0 22-22V104C98 76 73 72 73 56Z" fill="#0369a1" />
      <path d="M34 108v160" stroke="#7dd3fc" strokeWidth="7" strokeLinecap="round" opacity=".6" />
      <path d="M40 176q10-10 20 0t20 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}
