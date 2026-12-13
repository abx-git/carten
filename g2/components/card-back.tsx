"use client";

import { cn } from "@/lib/utils";

export function CardBack({
  className,
  count,
}: {
  className?: string;
  count?: number;
}) {
  return (
    <div
      className={cn(
        "relative flex h-24 w-[4.5rem] shrink-0 items-center justify-center rounded-xl border-2 border-white/20 bg-gradient-to-br from-indigo-700 via-indigo-800 to-indigo-950 shadow-md",
        className,
      )}
      aria-hidden
    >
      <span className="text-2xl text-indigo-200/90">✦</span>
      {count !== undefined && count > 0 ? (
        <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-500 px-1 text-xs font-bold text-amber-950">
          {count}
        </span>
      ) : null}
    </div>
  );
}

export function OpponentHandStack({ count }: { count: number }) {
  const visible = Math.min(count, 5);
  return (
    <div className="relative h-14 w-20">
      {Array.from({ length: visible }).map((_, i) => (
        <span
          key={i}
          className="absolute left-1/2 top-1/2 h-12 w-9 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-white/15 bg-gradient-to-br from-indigo-600 to-indigo-900 shadow-sm"
          style={{
            transform: `translate(calc(-50% + ${(i - (visible - 1) / 2) * 6}px), calc(-50% + ${-i * 2}px)) rotate(${(i - (visible - 1) / 2) * 4}deg)`,
          }}
        />
      ))}
      <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-xs font-medium text-emerald-100/90">
        {count}
      </span>
    </div>
  );
}