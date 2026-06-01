import type { LessonBlock, LessonContent } from "@/lib/types";

export default function LessonRenderer({ content }: { content: LessonContent }) {
  return (
    <div className="lesson-content flex flex-col gap-4">
      {content.blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
      {content.citations && content.citations.length > 0 && (
        <div className="glass mt-2 rounded-2xl p-4">
          <p className="mb-2 text-xs font-semibold text-muted">منابع</p>
          <ul className="flex flex-col gap-1.5">
            {content.citations.map((c, i) => (
              <li key={i} className="text-xs text-muted">
                <span className="font-medium text-ink">{c.label}</span>
                {c.source ? ` — ${c.source}` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Block({ block }: { block: LessonBlock }) {
  switch (block.type) {
    case "heading":
      return (
        <h2 className="mt-2 text-lg font-bold text-ink">{block.text}</h2>
      );
    case "paragraph":
      return <p className="text-[15px] leading-8">{block.text}</p>;
    case "list":
      return block.ordered ? (
        <ol className="mr-5 flex list-decimal flex-col gap-2 text-[15px] leading-7 marker:text-honey-600">
          {block.items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ol>
      ) : (
        <ul className="mr-1 flex flex-col gap-2 text-[15px] leading-7">
          {block.items.map((it, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-honey" />
              <span>{it}</span>
            </li>
          ))}
        </ul>
      );
    case "table":
      return <ResponsiveTable headers={block.headers} rows={block.rows} />;
    case "flow":
      return <Flow steps={block.steps} />;
    case "callout":
      return <Callout variant={block.variant} text={block.text} />;
    case "code":
      return (
        <pre dir="ltr" className="glass overflow-x-auto rounded-2xl p-4 text-left text-sm">
          <code>{block.code}</code>
        </pre>
      );
    case "quote":
      return (
        <blockquote className="border-r-4 border-r-teal bg-teal/10 px-4 py-3 text-[15px] italic text-ink">
          {block.text}
        </blockquote>
      );
    default:
      return null;
  }
}

function ResponsiveTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: string[][];
}) {
  return (
    <div className="glass overflow-x-auto rounded-2xl">
      <table className="w-full min-w-full border-collapse text-right text-sm">
        <thead>
          <tr className="btn-primary text-white">
            {headers.map((h, i) => (
              <th key={i} className="whitespace-nowrap px-3 py-2.5 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr
              key={r}
              className={r % 2 ? "bg-white/40" : "bg-white/10"}
            >
              {row.map((cell, c) => (
                <td key={c} className="border-t border-teal/20 px-3 py-2.5 align-top text-ink">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Flow({ steps }: { steps: { title: string; description?: string }[] }) {
  return (
    <div className="relative flex flex-col gap-3 pr-2">
      {steps.map((s, i) => (
        <div key={i} className="relative flex gap-3">
          <div className="flex flex-col items-center">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full btn-teal text-sm font-bold">
              {i + 1}
            </span>
            {i < steps.length - 1 && (
              <span className="my-1 w-0.5 flex-1 bg-teal/40" />
            )}
          </div>
          <div className="glass mb-1 flex-1 rounded-2xl p-3">
            <p className="font-semibold text-ink">{s.title}</p>
            {s.description && (
              <p className="mt-1 text-sm leading-7 text-muted">{s.description}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function Callout({
  variant = "info",
  text,
}: {
  variant?: "info" | "tip" | "warning";
  text: string;
}) {
  const styles = {
    info: "border-r-teal bg-teal/10",
    tip: "border-r-honey bg-honey/10",
    warning: "border-r-honey-600 bg-honey/15",
  }[variant];
  const label = { info: "نکته", tip: "ترفند", warning: "توجه" }[variant];
  return (
    <div className={`rounded-2xl border-r-4 px-4 py-3 ${styles}`}>
      <p className="mb-1 text-xs font-bold text-honey-600">{label}</p>
      <p className="text-[15px] leading-7 text-ink">{text}</p>
    </div>
  );
}
