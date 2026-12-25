import Link from "next/link";

export default function Home() {
  return (
    <>
      <h1 className="text-4xl font-semibold">Parivaar Pulse</h1>
      <p className="mt-3 text-lg text-stone-700">Speak in your language. Your family hears it in theirs.</p>
      <Link href="/dashboard" className="mt-8 inline-block rounded-lg bg-orange-800 px-5 py-3 text-white hover:bg-orange-900 focus-visible:outline-2 focus-visible:outline-offset-2">
        Open dashboard
      </Link>
    </>
  );
}
