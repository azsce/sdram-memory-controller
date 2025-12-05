import type React from "react";

export function Section({ title, children }: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <div className="border border-border rounded bg-card/50">
      <div className="px-2 py-1 border-b border-border bg-muted/30">
        <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{title}</span>
      </div>
      <div className="p-2 space-y-1.5">{children}</div>
    </div>
  );
}
