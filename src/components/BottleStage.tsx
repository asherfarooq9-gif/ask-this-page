import { product } from '@/lib/product';

export type BottleView = 'outside' | 'inside';
const VIEWS: { id: BottleView; label: string }[] = [
  { id: 'outside', label: 'Outside' },
  { id: 'inside', label: 'Inside' },
];

export function BottleStage({ view, onChange }: { view: BottleView; onChange: (view: BottleView) => void }) {
  return (
    <figure className="flex flex-col items-center">
      <Bottle view={view} />
      <div role="group" aria-label="Bottle view" className="mt-2 flex rounded-control bg-line/70 p-1">
        {VIEWS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            onClick={() => onChange(id)}
            className="min-h-11 rounded-[7px] px-5 text-sm font-medium text-muted transition-colors duration-150 hover:text-ink aria-pressed:bg-white aria-pressed:text-ink"
          >
            {label}
          </button>
        ))}
      </div>
    </figure>
  );
}

// Drawn to scale: 20 units are one centimeter. Only the walls are thicker than real ones.
const BODY = 'M147 112C147 146 87 152 87 206V576Q87 600 111 600H209Q233 600 233 576V206C233 152 173 146 173 112Z';
const GAP = 'M152 112C152 152 95 160 95 208V574Q95 592 113 592H207Q225 592 225 574V208C225 160 168 152 168 112Z';
const INNER = 'M156 112C156 158 107 166 107 212V568Q107 580 119 580H201Q213 580 213 568V212C213 166 164 158 164 112Z';

function Bottle({ view }: { view: BottleView }) {
  const layer = (id: BottleView) => `transition-opacity duration-300 ${view === id ? 'opacity-100' : 'opacity-0'}`;
  return (
    <svg
      viewBox="-40 52 400 612"
      role="img"
      aria-label={`${product.name} water bottle, ${view}`}
      className="h-64 w-auto overflow-visible text-[29px] sm:h-96 sm:text-[23px] lg:h-[27rem] lg:text-[18px] xl:h-[min(35rem,calc(100dvh-16rem))] xl:text-[15px]"
    >
      <defs>
        {/* Light falls from the left on a painted steel cylinder. */}
        <linearGradient id="paint" x1="87" x2="233" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0a363e" />
          <stop offset=".16" stopColor="#1b6672" />
          <stop offset=".27" stopColor="#4d929c" />
          <stop offset=".38" stopColor="#17606b" />
          <stop offset=".75" stopColor="#0e4a54" />
          <stop offset=".94" stopColor="#072b32" />
          <stop offset="1" stopColor="#11505b" />
        </linearGradient>
        <linearGradient id="lid" x1="118" x2="202" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1b2022" />
          <stop offset=".26" stopColor="#59646a" />
          <stop offset=".45" stopColor="#2b3235" />
          <stop offset="1" stopColor="#101415" />
        </linearGradient>
        <linearGradient id="steel" x1="87" x2="233" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8d989c" />
          <stop offset=".3" stopColor="#eef1f2" />
          <stop offset=".6" stopColor="#aeb8bb" />
          <stop offset="1" stopColor="#7b878b" />
        </linearGradient>
        <radialGradient id="shadow">
          <stop offset="0" stopColor="#15191a" stopOpacity=".34" />
          <stop offset="1" stopColor="#15191a" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="166" cy="601" rx="112" ry="11" fill="url(#shadow)" />
      <path d="M118 72q0-12 12-12h60q12 0 12 12v32H118Z" fill="url(#lid)" />
      <rect x="141" y="104" width="38" height="9" fill="url(#steel)" />

      <g className={layer('outside')}>
        <path d={BODY} fill="url(#paint)" />
        <path d="M136 372q12-12 24 0t24 0" stroke="#dcebeb" strokeWidth="5" fill="none" strokeLinecap="round" />
        <g stroke="#566063" strokeWidth="1.25" fill="none">
          <path d="M262 60v540M255 60h14M255 600h14" />
          <path d="M87 626h146M87 619v14M233 619v14" />
        </g>
        <g fill="#566063">
          <text x="273" y="336">{product.size.heightCm} cm</text>
          <text x="160" y="656" textAnchor="middle">{product.size.widthCm} cm</text>
        </g>
      </g>

      <g className={layer('inside')}>
        <path d={BODY} fill="url(#steel)" />
        <path d={GAP} fill="#15191a" />
        <path d={INNER} fill="url(#steel)" />
        <path d={INNER} transform="translate(9.6 6) scale(.94 .982)" fill="#f8fafa" />
        <path d="M112 262q24-9 48 0t48 0V566Q208 574 200 574H120Q112 574 112 566Z" fill="#a9d3d8" />
        <g stroke="#566063" strokeWidth="1.25" fill="none">
          <path d="M229 250h26M219 330h36M190 430h65" />
        </g>
        <g fill="#566063">
          <text x="260" y="256">Steel</text>
          <text x="260" y="336">Vacuum</text>
          <text x="260" y="436">Drink</text>
          <text x="160" y="656" textAnchor="middle">
            Cold {product.insulation.coldHours} h, hot {product.insulation.hotHours} h
          </text>
        </g>
      </g>
    </svg>
  );
}
