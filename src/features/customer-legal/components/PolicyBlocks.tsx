import type { ReactNode } from "react";

/** Body copy shared by every legal page (Figma 4316:93984 / 4316:93328). */
export const BODY = "font-figtree text-[16px] leading-6 text-[#3f3f47]";

export function PolicySection({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h2 className="font-figtree text-[24px] leading-8 font-semibold tracking-[-0.48px] text-[#1e0306]">{title}</h2>
        {intro && <p className={BODY}>{intro}</p>}
      </div>
      {children}
    </section>
  );
}

export function PolicySubheading({ children }: { children: ReactNode }) {
  return <h3 className="font-figtree text-[20px] leading-7 font-semibold text-[#030303]">{children}</h3>;
}

/** Bold lead-in followed by text, e.g. "Payment details. You enter…". */
export function Lead({ lead, children }: { lead: string; children: ReactNode }) {
  return (
    <p className={BODY}>
      <strong className="font-bold">{lead}</strong> {children}
    </p>
  );
}

export function PolicyList({ items }: { items: { lead: string; text: string }[] }) {
  return (
    <ul className={`${BODY} flex list-disc flex-col gap-6 pl-6`}>
      {items.map((item) => (
        <li key={item.lead}>
          <strong className="font-bold">{item.lead}</strong> {item.text}
        </li>
      ))}
    </ul>
  );
}

/**
 * Plain grid "table" from the design: a bold header row, then rows of body
 * text, equal-width columns. Wide (3-column) tables scroll sideways on phones.
 */
export function PolicyTable({ header, rows }: { header: string[]; rows: string[][] }) {
  const cols = header.length;
  const grid = { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` };
  const wide = cols > 2;
  return (
    <div className={wide ? "-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0" : undefined}>
      <div className={`flex flex-col gap-6 ${wide ? "min-w-[520px] md:min-w-0" : ""}`}>
        <div className="flex flex-col gap-2.5">
          <div className="grid gap-x-2.5" style={grid}>
            {header.map((cell) => (
              <p key={cell} className="font-figtree text-[16px] leading-6 font-bold text-[#3f3f47]">
                {cell}
              </p>
            ))}
          </div>
          <div className="grid gap-x-2.5" style={grid}>
            {rows[0].map((cell, i) => (
              <p key={i} className={BODY}>
                {cell}
              </p>
            ))}
          </div>
        </div>
        {rows.slice(1).map((row, r) => (
          <div key={r} className="grid gap-x-2.5" style={grid}>
            {row.map((cell, i) => (
              <p key={i} className={BODY}>
                {cell}
              </p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
