// A server component: product facts arrive as plain HTML. Only the chat runs in the browser.
import { AskWidget } from '@/components/AskWidget';
import { BottleArt } from '@/components/BottleArt';
import { product } from '@/lib/product';

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
      {/* The chat sits beside the bottle, so it is on screen without scrolling. */}
      <div className="grid items-start gap-6 lg:grid-cols-[5fr_7fr] lg:gap-10">
        <header className="lg:col-start-2 lg:row-start-1 lg:pt-6">
          <h1 className="font-display text-5xl font-extrabold tracking-tight text-deep sm:text-7xl">{product.name}</h1>
          <p className="mt-3 max-w-md text-lg text-muted">{product.tagline}</p>
          <p className="mt-2 font-display text-2xl font-bold">{product.price}</p>
        </header>
        <div className="flex flex-col items-center rounded-[2rem] bg-deep px-6 py-6 text-white lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:py-10">
          <BottleArt />
          <p className="mt-5 flex gap-10 text-center text-sm text-frost">
            <span>
              <strong className="block font-display text-4xl font-extrabold text-white">24 h</strong>
              cold
            </span>
            <span>
              <strong className="block font-display text-4xl font-extrabold text-ember">12 h</strong>
              hot
            </span>
          </p>
          <p className="mt-3 text-sm text-frost">Two steel walls with a vacuum between.</p>
        </div>
        <div className="lg:col-start-2">
          <AskWidget />
        </div>
      </div>

      <section aria-labelledby="specs" className="mt-14">
        <h2 id="specs" className="font-display text-2xl font-bold text-deep">Specifications</h2>
        <dl className="mt-4 grid gap-x-10 text-sm md:grid-cols-2">
          {product.specs.map(([label, value]) => (
            <div key={label} className="grid grid-cols-3 gap-3 border-t border-frost py-3">
              <dt className="text-muted">{label}</dt>
              <dd className="col-span-2">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-sm text-muted">Demo product. Nothing is for sale.</p>
      </section>
    </main>
  );
}
