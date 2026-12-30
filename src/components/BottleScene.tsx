import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import Image from 'next/image';
import type { BottleView, startBottle } from '@/lib/bottle';
import { product } from '@/lib/product';

const VIEWS: BottleView[] = ['outside', 'inside'];
// Dragging this many canvas widths is one full turn, so the paint stays under the finger.
const WIDTHS_PER_TURN = 1.15;

interface BottleSceneProps {
  view: BottleView;
  onChange: (view: BottleView) => void;
  /** Starting 3D blocks a slow phone for a moment, so it waits for this. */
  ready: boolean;
}

export function BottleScene({ view, onChange, ready }: BottleSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const gapRef = useRef<HTMLParagraphElement>(null);
  const bottleRef = useRef<ReturnType<typeof startBottle> | null>(null);
  const dragRef = useRef<{ x: number; time: number; speed: number } | null>(null);
  // Until the 3D code arrives, or without WebGL, a still picture stands in.
  const [live, setLive] = useState(false);

  // Once running, a second wallet check must not restart it.
  const start = ready || live;
  useEffect(() => {
    if (!start) return;
    let gone = false;
    void import('@/lib/bottle').then(({ startBottle }) => {
      if (gone || !canvasRef.current) return;
      bottleRef.current = startBottle(canvasRef.current, ({ angle, gap }) => {
        sliderRef.current?.setAttribute('aria-valuenow', String(angle));
        if (!gapRef.current) return;
        gapRef.current.hidden = !gap;
        if (gap) Object.assign(gapRef.current.style, { left: `${gap.x * 100}%`, top: `${gap.y * 100}%` });
      });
      setLive(true);
      // Phones drop WebGL under memory pressure. The still picture returns then.
      canvasRef.current.addEventListener('webglcontextlost', () => setLive(false), { once: true });
    }).catch(() => undefined);
    return () => {
      gone = true;
      bottleRef.current?.stop();
      bottleRef.current = null;
    };
  }, [start]);

  useEffect(() => bottleRef.current?.setView(view), [view, live]);

  const grab = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, time: event.timeStamp, speed: 0 };
  };
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const last = dragRef.current;
    if (!last) return;
    const part = (event.clientX - last.x) / (event.currentTarget.clientWidth * WIDTHS_PER_TURN);
    bottleRef.current?.turnBy(part);
    dragRef.current = { x: event.clientX, time: event.timeStamp, speed: part / Math.max(event.timeStamp - last.time, 1) };
  };
  const release = (event: PointerEvent<HTMLDivElement>) => {
    // A finger that rested before lifting wants the bottle to stay.
    if (dragRef.current && event.timeStamp - dragRef.current.time < 50) bottleRef.current?.glide(dragRef.current.speed);
    dragRef.current = null;
  };
  const turnByKey = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    bottleRef.current?.turnBy(step / 24);
  };

  const name = `${product.name} water bottle, ${view}`;
  return (
    // The stage keeps the picture's shape, so the bottle always meets its ripples.
    <div className="relative h-(--stage) overflow-hidden wide:absolute wide:inset-0 wide:h-auto">
      <div className="absolute top-0 right-[min(0px,50%-var(--stage)*0.55)] aspect-[1586/992] h-(--stage) wide:right-0">
        <Image src="/scene.webp" alt="" fill preload sizes="(min-width: 64rem) 160vh, 190vw" className="scene-fade object-cover" />
        <div
          ref={sliderRef}
          {...(live && {
            role: 'slider', tabIndex: 0, 'aria-label': `${name}. Turn it`, 'aria-valuemin': 0, 'aria-valuemax': 359, 'aria-valuenow': 0,
          })}
          onPointerDown={grab}
          onPointerMove={drag}
          onPointerUp={release}
          onLostPointerCapture={() => { dragRef.current = null; }}
          onKeyDown={turnByKey}
          className="absolute top-0 left-[43.5%] h-[90.7%] w-[44.8%] cursor-grab touch-pan-y select-none active:cursor-grabbing"
        >
          {!live && <Image src={`/bottle-${view}.webp`} alt={name} fill sizes="(min-width: 64rem) 72vh, 85vw" draggable={false} />}
          <canvas ref={canvasRef} className="size-full" />
          <p ref={gapRef} hidden className="pointer-events-none absolute flex -translate-y-1/2 items-center gap-2 font-medium whitespace-nowrap">
            <span className="h-px w-[calc(var(--stage)*0.05)] wide:w-[calc(var(--stage)*0.11)] bg-ink before:absolute before:top-1/2 before:size-1.5 before:-translate-1/2 before:rounded-full before:bg-white" />
            Vacuum gap
          </p>
        </div>
        <div role="group" aria-label="Bottle view" className="absolute bottom-0 left-[65.6%] flex -translate-x-1/2 rounded-full bg-white p-1 wide:bottom-[3%] wide:left-[58%]">
          {VIEWS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => onChange(id)}
              className="min-h-11 rounded-full px-5 font-medium capitalize transition-colors duration-150 aria-pressed:bg-ink aria-pressed:text-white"
            >
              {id}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
