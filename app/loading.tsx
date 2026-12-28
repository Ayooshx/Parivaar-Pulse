export default function Loading() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading…</span>
      {["h-10 w-2/3", "h-28 w-full", "h-28 w-full"].map((size, i) => <div key={i} aria-hidden className={`animate-pulse rounded-2xl bg-surface motion-reduce:animate-none ${size}`} />)}
    </div>
  );
}
