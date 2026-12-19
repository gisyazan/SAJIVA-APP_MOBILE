import type { ReactNode } from "react";

type StatCardProps = {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
};

export default function StatCard({
  title,
  value,
  subtitle,
  icon,
}: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-neutral-soft flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">
          {title}
        </p>
        {icon && <span className="text-ink-soft/75 shrink-0">{icon}</span>}
      </div>
      <p className="text-2xl sm:text-3xl font-extrabold text-ink mt-2 tabular-nums truncate">
        {value}
      </p>
      {subtitle && (
        <p className="text-xs text-ink-soft mt-1 truncate">{subtitle}</p>
      )}
    </div>
  );
}
