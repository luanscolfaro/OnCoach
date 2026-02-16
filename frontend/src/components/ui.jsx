import React from "react";

export function Card({ children, className = "" }) {
  return (
    <div
      className={
        "rounded-2xl border border-white/10 bg-white/5 backdrop-blur shadow-lg shadow-black/20 " +
        className
      }
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, right }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between p-5 border-b border-white/10">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {subtitle ? <p className="text-sm text-zinc-400 mt-1">{subtitle}</p> : null}
      </div>
      {right ? <div className="sm:mt-0 mt-2">{right}</div> : null}
    </div>
  );
}

export function CardContent({ children, className = "" }) {
  return <div className={"p-5 " + className}>{children}</div>;
}

export function Badge({ children, className = "" }) {
  return (
    <span
      className={
        "inline-flex items-center rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-zinc-200 " +
        className
      }
    >
      {children}
    </span>
  );
}

export function Button({ children, variant = "primary", className = "", ...props }) {
  const base =
    "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-blue-500/50 disabled:opacity-50 disabled:cursor-not-allowed";

  const styles =
    variant === "primary"
      ? "bg-gradient-to-r from-blue-500 to-indigo-600 hover:opacity-95"
      : variant === "ghost"
      ? "border border-white/10 bg-white/5 hover:bg-white/10"
      : "border border-white/10 bg-transparent hover:bg-white/5";

  return (
    <button className={`${base} ${styles} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Input({ label, hint, className = "", ...props }) {
  return (
    <label className="block">
      {label ? <div className="text-sm text-zinc-300">{label}</div> : null}
      <input
        className={
          "mt-2 w-full rounded-xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-sm text-zinc-100 outline-none focus:border-blue-500/60 " +
          className
        }
        {...props}
      />
      {hint ? <div className="text-xs text-zinc-500 mt-2">{hint}</div> : null}
    </label>
  );
}

export function Textarea({ label, hint, className = "", ...props }) {
  return (
    <label className="block">
      {label ? <div className="text-sm text-zinc-300">{label}</div> : null}
      <textarea
        className={
          "mt-2 w-full rounded-xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-sm text-zinc-100 outline-none focus:border-blue-500/60 " +
          className
        }
        {...props}
      />
      {hint ? <div className="text-xs text-zinc-500 mt-2">{hint}</div> : null}
    </label>
  );
}

export function Select({ label, hint, className = "", children, ...props }) {
  return (
    <label className="block">
      {label ? <div className="text-sm text-zinc-300">{label}</div> : null}
      <select
        className={
          "mt-2 w-full rounded-xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-sm text-zinc-100 outline-none focus:border-blue-500/60 " +
          className
        }
        {...props}
      >
        {children}
      </select>
      {hint ? <div className="text-xs text-zinc-500 mt-2">{hint}</div> : null}
    </label>
  );
}

export function Alert({ children, tone = "info" }) {
  const styles =
    tone === "success"
      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-100"
      : tone === "danger"
      ? "border-red-500/20 bg-red-500/10 text-red-100"
      : "border-blue-500/20 bg-blue-500/10 text-blue-100";

  return (
    <div className={"rounded-xl border px-4 py-3 text-sm " + styles}>
      {children}
    </div>
  );
}
