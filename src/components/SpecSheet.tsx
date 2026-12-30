import { specId } from '@/lib/evidence';
import type { SpecLabel } from '@/lib/evidence';
import { product } from '@/lib/product';

export function SpecSheet({ mentioned }: { mentioned: SpecLabel[] }) {
  return (
    <section aria-labelledby="specs" className="mx-auto max-w-4xl px-5 py-14">
      <h2 id="specs" className="font-display text-3xl font-semibold tracking-tight">Specifications</h2>
      <dl className="mt-6 grid text-lg leading-snug wide:grid-cols-2 wide:gap-x-12">
        {product.specs.map(([label, value]) => (
          <div
            key={label}
            id={specId(label)}
            tabIndex={-1}
            className={`-mx-3 grid grid-cols-[7rem_1fr] gap-3 rounded-lg px-3 py-3 transition-colors duration-300 ${
              mentioned.includes(label) ? 'bg-tint' : ''
            }`}
          >
            <dt className="text-muted">{label}</dt>
            <dd className="text-pretty tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-muted">Demo product. Nothing is for sale.</p>
    </section>
  );
}
