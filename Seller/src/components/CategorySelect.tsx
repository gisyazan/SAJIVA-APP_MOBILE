import { useEffect, useRef, useState } from "react";

type Option = { id: number; name: string };

export default function CategorySelect({
  options,
  value,
  onChange,
}: {
  options: Option[];
  value: number | null;
  onChange: (val: number | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const selected = options.find((o) => o.id === value) ?? null;

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border bg-white text-sm text-left transition ${
          open
            ? "border-primary ring-2 ring-primary/20"
            : "border-neutral-soft hover:border-primary/60"
        }`}
      >
        <span className={selected ? "text-ink font-semibold" : "text-ink-soft"}>
          {selected ? selected.name : "— Pilih Kategori —"}
        </span>
        <svg
          viewBox="0 0 24 24"
          className={`w-4 h-4 text-ink-soft transition-transform ${open ? "rotate-180 text-primary" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 right-0 bottom-full mb-1.5 z-50 bg-white border border-neutral-soft rounded-xl shadow-lg max-h-56 overflow-y-auto py-1">
          <button
            type="button"
            onClick={() => {
              onChange(null);
              setOpen(false);
            }}
            className={`w-full px-3.5 py-2.5 text-sm text-left flex items-center justify-between hover:bg-cream transition ${
              value === null ? "text-primary font-bold bg-primary-light/50" : "text-ink-soft"
            }`}
          >
            <span>— Pilih Kategori —</span>
            {value === null && (
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-primary" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            )}
          </button>
          {options.map((k) => {
            const active = value === k.id;
            return (
              <button
                key={k.id}
                type="button"
                onClick={() => {
                  onChange(k.id);
                  setOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 text-sm text-left flex items-center justify-between hover:bg-cream transition ${
                  active ? "text-primary font-bold bg-primary-light/50" : "text-ink font-medium"
                }`}
              >
                <span>{k.name}</span>
                {active && (
                  <svg viewBox="0 0 24 24" className="w-4 h-4 text-primary" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
