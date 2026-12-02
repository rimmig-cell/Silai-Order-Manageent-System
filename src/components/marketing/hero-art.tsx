import { Leaf } from "lucide-react";

/** Decorative hero illustration: layered fields and a sun. */
export function HeroArt() {
  return (
    <div className="relative mx-auto aspect-[6/5] w-full max-w-xl" aria-hidden>
      {/* Scene */}
      <div className="bg-ink-panel shadow-soft absolute inset-0 overflow-hidden rounded-[2.5rem]">
        <svg
          viewBox="0 0 600 500"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-0 size-full"
        >
          <circle cx="450" cy="120" r="58" className="fill-amber-300/90" />
          <circle cx="450" cy="120" r="92" className="fill-amber-200/15" />
          <circle cx="450" cy="120" r="130" className="fill-amber-200/10" />
          <path
            d="M0 330 C110 270 230 285 330 322 S520 350 600 300 V500 H0Z"
            className="fill-emerald-700/70"
          />
          <path
            d="M0 390 C100 345 220 362 320 394 S520 410 600 368 V500 H0Z"
            className="fill-emerald-600/80"
          />
          <path
            d="M0 445 C120 410 240 425 340 450 S520 462 600 432 V500 H0Z"
            className="fill-lime-500/85"
          />
          {/* Crop rows fanning out from the foreground */}
          {[60, 150, 240, 330, 420, 510].map((x) => (
            <path
              key={x}
              d={`M${x} 500 Q ${300 + (x - 300) * 0.55} 440 ${300 + (x - 300) * 0.3} 405`}
              className="stroke-lime-200/45"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
          ))}
        </svg>
      </div>

      <Leaf className="motion-safe:animate-float-slow absolute top-[6%] right-[8%] size-8 rotate-12 text-lime-300/80" />
    </div>
  );
}
