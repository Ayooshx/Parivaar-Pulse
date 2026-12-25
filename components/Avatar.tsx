export function Avatar({ name, url }: { name: string; url?: string | null }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
    <img src={url} alt="" width={44} height={44} className="size-11 shrink-0 rounded-full object-cover" />
  ) : (
    <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-orange-200 font-bold">{Array.from(name)[0]}</span>
  );
}
