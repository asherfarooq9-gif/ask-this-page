// A server component: product facts arrive as plain HTML. Only the chat runs in the browser.
import { AskWidget } from '@/components/AskWidget';
import { BottleArt } from '@/components/BottleArt';
import { product } from '@/lib/product';

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:py-12">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="flex items-center justify-center rounded-2xl bg-sky-100 py-8">
          <BottleArt />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{product.name}</h1>
          <p className="mt-2 text-slate-600">{product.tagline}</p>
          <p className="mt-3 text-2xl font-semibold">{product.price}</p>
          <dl className="mt-4 divide-y divide-slate-200 text-sm">
            {product.specs.map(([label, value]) => (
              <div key={label} className="grid grid-cols-3 gap-3 py-2">
                <dt className="text-slate-500">{label}</dt>
                <dd className="col-span-2">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-slate-500">Demo product. Nothing is for sale.</p>
        </div>
      </div>
      <AskWidget />
    </main>
  );
}
