import type { MouseEvent } from "react";
import type { Item } from "./data";

export function FeatureCard({ item }: { item: Item }) {
  const onMove = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <article onMouseMove={onMove} className="spot group h-full overflow-hidden rounded-3xl p-6 sm:p-7">
      {/* watermark number */}
      <span
        aria-hidden
        className="pointer-events-none absolute -left-2 -top-5 select-none text-[110px] font-extrabold leading-none text-white/[0.035] transition-all duration-500 group-hover:text-gold/10"
      >
        {item.n}
      </span>

      <div className="relative flex items-start gap-4">
        <div className="relative shrink-0">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-gold/25 bg-gradient-to-br from-gold/20 to-gold/5 text-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110">
            {item.icon}
          </div>
          <span className="absolute -bottom-2 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-gradient-to-br from-gold to-gold-deep px-1.5 text-[11px] font-extrabold text-bg ring-4 ring-card">
            {item.n}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-bold leading-snug text-white sm:text-xl">{item.title}</h3>
          <span className="mt-1.5 inline-block rounded-full border border-gold/30 bg-gold/10 px-3 py-0.5 text-xs font-medium text-gold">
            {item.tag}
          </span>
        </div>
      </div>

      <p className="relative mt-4 text-[15px] leading-8 text-dim">{item.desc}</p>

      {item.bullets && (
        <ul className="relative mt-4 space-y-2.5">
          {item.bullets.map((b) => (
            <li key={b} className="flex gap-3 text-[15px] leading-7 text-dim">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold shadow-[0_0_10px_#e8b85c]" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}

      {item.note && (
        <div className="relative mt-4 flex gap-3 rounded-xl border-r-2 border-gold bg-gold/[0.07] px-4 py-3 text-sm leading-7 text-gold">
          <span>💬</span>
          <span>{item.note}</span>
        </div>
      )}
    </article>
  );
}
