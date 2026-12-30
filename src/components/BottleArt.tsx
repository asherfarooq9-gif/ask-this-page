import { product } from '@/lib/product';

// A cutaway: it shows the double wall that keeps the drink cold.
export function BottleArt() {
  return (
    <svg viewBox="0 0 120 300" role="img" aria-label={`${product.name} water bottle`} className="h-40 w-auto shrink-0 sm:h-56 lg:h-96">
      <rect x="40" y="4" width="40" height="36" rx="9" fill="#c5dede" />
      <path d="M50 12v20M60 12v20M70 12v20" stroke="#0b3c49" strokeWidth="2" opacity=".35" />
      <rect x="46" y="40" width="28" height="16" fill="#8fb4b8" />
      {/* Outer wall, vacuum gap, inner wall */}
      <path d="M46 55C46 74 14 78 14 108V270q0 26 26 26h40q26 0 26-26V108C106 78 74 74 74 55Z" fill="#e7f2f2" />
      <path d="M50 57C50 79 21 84 21 110V269q0 20 20 20h38q20 0 20-20V110C99 84 70 79 70 57Z" fill="#072a33" />
      <path d="M53 58C53 83 27 89 27 112V268q0 15 15 15h36q15 0 15-15V112C93 89 67 83 67 58Z" fill="#e7f2f2" />
      {/* Cold water and ice */}
      <path d="M29 138q15-9 31 0t31 0V268q0 13-13 13H42q-13 0-13-13Z" fill="#1c93a0" />
      <g fill="#fff" opacity=".75">
        <rect x="40" y="148" width="22" height="22" rx="5" transform="rotate(-14 51 159)" />
        <rect x="60" y="178" width="20" height="20" rx="5" transform="rotate(19 70 188)" />
        <rect x="38" y="210" width="18" height="18" rx="4" transform="rotate(8 47 219)" />
      </g>
    </svg>
  );
}
