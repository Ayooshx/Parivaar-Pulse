import Image from "next/image";
import Link from "next/link";
import { LANGUAGES } from "@/lib/languages";

const CARDS = [
  ["generations", "Across Generations", "Grandparents, parents and children stay close with large buttons and voice-first sharing.", "A Warli-style family gathered around a tree"],
  ["languages", "Across Languages", "Speak naturally in your own language. Your family reads and hears it in theirs.", "Speech bubbles with letters from Indian scripts and English"],
  ["distances", "Across Distances", "Find time that works across timezones, and save the stories you want to return to.", "Two relatives in arched windows, joined by a kite"],
];
const outline = "inline-flex min-h-11 items-center rounded-full border border-orange-200 bg-surface px-5 font-bold";
const band = "border-y border-orange-200 bg-surface px-4 py-16";

export default function Home() {
  return (
    <div className="mx-[calc(50%-50vw)] -mt-6 -mb-28 overflow-x-clip md:-mb-12">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-orange-200 px-4 py-3 sm:px-8">
        <Link href="/" className="font-serif text-xl font-semibold">Parivaar Pulse<span lang="hi" className="block font-sans text-xs">परिवार · घर का आँगन</span></Link>
        <nav aria-label="Page" className="hidden gap-6 text-sm font-bold md:flex">
          <a href="#story">Our Story</a><a href="#features">Features</a>
        </nav>
        <div className="flex items-center gap-3"><Link href="/login" className="inline-flex min-h-11 items-center font-bold">Log in</Link><Link href="/signup" className="btn">Get started</Link></div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-14 text-center">
        <p className="inline-block rounded-full bg-amber-50 px-4 py-2 text-sm font-bold">{Object.values(LANGUAGES).join(" · ")}</p>
        <h1 className="mt-6 text-4xl font-semibold sm:text-6xl">Distances fade. Connections stay.</h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-stone-600">Bring every generation closer. Share voices, stories and little moments that make a family feel like home.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/signup" className="btn">Create your family circle →</Link>
          <a href="https://x.com/ayooshxz/status/2137151413138682341?Dk=AHxiTs2uJMwed9nYQSU&s=20" className={outline}>Explore how it works</a>
        </div>
        <figure className="mt-12 overflow-hidden rounded-3xl border border-orange-200 bg-surface">
          <Image unoptimized priority src="/art/hero.svg" width={1200} height={520} alt="A festive courtyard with a marigold toran, rangoli, diyas and a Warli-style family" className="h-auto w-full" />
          <figcaption className="px-6 py-3 text-left text-stone-600">A digital courtyard for families near and far</figcaption>
        </figure>
      </section>

      <section id="features" className={band}>
        <div className="mx-auto max-w-6xl text-center">
          <h2 className="text-3xl font-semibold sm:text-4xl">Every family has a language of love.</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-stone-600">Sometimes distance separates us. Sometimes languages do. Parivaar Pulse makes it easier to stay present in each other’s lives.</p>
          <ul className="mt-10 grid gap-6 text-left md:grid-cols-3">
            {CARDS.map(([art, title, text, alt]) => (
              <li key={art} className="rounded-2xl border border-orange-200 bg-orange-50 p-5">
                <Image unoptimized src={`/art/${art}.svg`} width={400} height={240} alt={alt} className="h-auto w-full rounded-t-[3rem] rounded-b-xl" />
                <h3 className="mt-4 font-serif text-2xl font-semibold">{title}</h3>
                <p className="mt-2 text-stone-600">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="story" className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-orange-200 bg-[#f3d6c6] p-8 md:flex-row md:items-center md:p-12">
          <div className="max-w-xl">
            <p lang="hi" className="text-sm font-bold">नमस्ते · अंदर आइए</p>
            <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">A quiet courtyard built for your family’s stories.</h2>
            <p className="mt-4 text-lg">Hear translated voice notes, plan a Sunday call and keep the memories that matter in your Keepsake Corner.</p>
          </div>
          <Link href="/dashboard" className="btn shrink-0">Open family dashboard</Link>
        </div>
      </section>

      <footer className="border-t border-orange-200 bg-surface px-4 py-8 text-center">
        <span className="font-serif font-semibold">Parivaar Pulse</span> · Modern Indian warmth for every generation.
        <p className="mt-2 text-sm">Developed by <a href="https://x.com/ayooshxz" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-bold underline">ayooshx</a></p>
      </footer>
    </div>
  );
}
