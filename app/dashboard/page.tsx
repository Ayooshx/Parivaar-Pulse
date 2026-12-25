import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { requireProfile } from "@/lib/auth";
import { avatarUrls } from "@/lib/avatars";
import { local } from "@/lib/time";

const Section = ({ title, href, empty, children }: { title: string; href: string; empty: string; children: React.ReactNode[] }) => (
  <section className="card">
    <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold">{title}</h2><Link href={href} className="inline-flex min-h-11 items-center text-sm font-bold text-orange-800">Open</Link></div>
    {children.length ? <ul className="mt-2 flex flex-col gap-3">{children}</ul> : <p className="mt-2 text-stone-600">{empty}</p>}
  </section>
);

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ circle?: string }> }) {
  const { circle: wanted } = await searchParams;
  const { supabase, userId, profile } = await requireProfile();
  const circles = await supabase.from("families").select("id, name").order("created_at");
  if (circles.error) throw circles.error;
  const circle = circles.data.find((c) => c.id === wanted) ?? circles.data[0];
  if (!circle)
    return (
      <div className="card">
        <h1 className="text-3xl font-semibold">Namaste, {profile.display_name}</h1>
        <p className="mt-2">Create your first circle, or open an invitation link from family.</p>
        <Link href="/dashboard/circles/new" className="btn mt-4">Create a circle</Link>
      </div>
    );

  const id = circle.id;
  const now = new Date().toISOString();
  const at = Date.parse(now);
  const inWeek = new Date(at + 7 * 86_400_000).toISOString();
  const weekAgo = new Date(at - 7 * 86_400_000).toISOString();
  const [members, messages, mine, meetups, slots, keepsakes] = await Promise.all([
    supabase.from("family_members").select("user_id").eq("family_id", id).order("created_at"),
    supabase.from("voice_messages").select("id, sender_id, created_at, original_transcript").eq("family_id", id).order("created_at", { ascending: false }).limit(3),
    supabase.from("voice_messages").select("id").eq("family_id", id).eq("sender_id", userId).gt("created_at", weekAgo).limit(1),
    supabase.from("meetups").select("id, title, starts_at").eq("family_id", id).eq("status", "scheduled").gt("ends_at", now).order("starts_at").limit(3),
    supabase.from("availability_slots").select("user_id, starts_at").eq("family_id", id).gt("ends_at", now).lt("starts_at", inWeek),
    supabase.from("keepsakes").select("id, title, created_at").eq("family_id", id).order("created_at", { ascending: false }).limit(3),
  ]);
  const failed = [members, messages, mine, meetups, slots, keepsakes].find((r) => r.error);
  if (failed) throw failed.error;
  const ids = members.data!.map((m) => m.user_id);
  const [people, phones] = await Promise.all([
    supabase.from("profiles").select("id, display_name, avatar_path").in("id", ids),
    supabase.from("contact_numbers").select().in("user_id", ids),
  ]);
  if (people.error || phones.error) throw people.error ?? phones.error;
  const photos = await avatarUrls(supabase, people.data);
  const name = (user: string) => (user === userId ? "You" : people.data.find((p) => p.id === user)?.display_name ?? "Former member");
  const when = new Intl.DateTimeFormat("en-IN", { timeZone: profile.timezone, weekday: "long", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const show = (iso: string) => when.format(new Date(iso));
  const weekday = (iso: string) => new Intl.DateTimeFormat("en-IN", { timeZone: profile.timezone, weekday: "long" }).format(new Date(iso));

  const free = new Map<string, { users: Set<string>; iso: string }>();
  for (const s of slots.data!) {
    const iso = Date.parse(s.starts_at) < at ? now : s.starts_at;
    const day = local(iso, profile.timezone).date;
    const entry = free.get(day) ?? { users: new Set<string>(), iso };
    entry.users.add(s.user_id);
    free.set(day, entry);
  }
  const busiest = [...free.values()].sort((a, b) => b.users.size - a.users.size)[0];
  const next = meetups.data![0];
  const reminders = [
    next && Date.parse(next.starts_at) < Date.parse(inWeek) && `You have a family meetup on ${weekday(next.starts_at)}: ${next.title}.`,
    busiest && busiest.users.size > 1 && `${busiest.users.size} members have added availability for ${weekday(busiest.iso)}.`,
    !mine.data!.length && "You haven’t sent a voice update this week. Say hello!",
    keepsakes.data!.length && "Revisit a special memory from your Keepsake Corner.",
  ].filter((r): r is string => typeof r === "string");

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-sm font-bold text-orange-800">{circle.name}</p>
        <h1 className="text-3xl font-semibold sm:text-4xl">Namaste, {profile.display_name}</h1>
        <p className="mt-1 text-stone-600">Little moments make the biggest memories.</p>
        {circles.data.length > 1 && (
          <nav aria-label="Choose circle" className="mt-3 flex flex-wrap gap-2">
            {circles.data.map((c) => <Link key={c.id} href={`/dashboard?circle=${c.id}`} aria-current={c.id === id ? "true" : undefined} className={`inline-flex min-h-11 items-center rounded-full border border-orange-200 px-4 ${c.id === id ? "bg-orange-100 font-bold" : ""}`}>{c.name}</Link>)}
          </nav>
        )}
      </div>
      <nav aria-label="Quick actions" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Link className="btn text-center" href={`/dashboard/messages/${id}`}>Record a message</Link>
        <Link className="btn text-center" href={`/dashboard/calendar/${id}#add`}>Add availability</Link>
        <Link className="btn text-center" href={`/dashboard/calendar/${id}#new`}>Plan a meetup</Link>
        <Link className="btn text-center" href={`/dashboard/keepsakes/${id}#new`}>Save a note</Link>
      </nav>
      {!!reminders.length && <ul aria-label="Reminders" className="rounded-2xl bg-leaf p-5 text-leaf-dark">{reminders.map((r) => <li key={r} className="py-1">{r}</li>)}</ul>}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold">Family circle</h2><Link href={`/dashboard/circles/${id}`} className="inline-flex min-h-11 items-center text-sm font-bold text-orange-800">Members and invites</Link></div>
          <ul className="mt-2 flex flex-col gap-3">
            {ids.map((u) => {
              const phone = phones.data.find((p) => p.user_id === u)?.phone;
              return (
                <li key={u} className="flex items-center gap-3">
                  <Avatar name={name(u)} url={photos.get(u)} /><span className="min-w-0 flex-1">{name(u)}</span>
                  {u !== userId && phone && <a className="btn" href={`tel:${phone}`} aria-label={`Call ${name(u)}`}>Call</a>}
                </li>
              );
            })}
          </ul>
          <Link href="/dashboard/circles/new" className="mt-3 inline-flex min-h-11 items-center text-sm underline">Create another circle</Link>
        </section>
        <Section title="Recent messages" href={`/dashboard/messages/${id}`} empty="No messages yet.">
          {messages.data!.map((m) => <li key={m.id}><p className="font-bold">{name(m.sender_id)}</p><p className="text-sm text-stone-600">{show(m.created_at)}</p>{m.original_transcript && <p className="line-clamp-2">{m.original_transcript}</p>}</li>)}
        </Section>
        <Section title="Upcoming meetups" href={`/dashboard/calendar/${id}`} empty="Nothing planned yet.">
          {meetups.data!.map((m) => <li key={m.id}><p className="font-bold">{m.title}</p><p className="text-sm text-stone-600">{show(m.starts_at)}</p></li>)}
        </Section>
        <Section title="Free this week" href={`/dashboard/calendar/${id}?view=week`} empty="No slots added. That does not mean anyone is busy.">
          {[...free.entries()].sort().map(([day, f]) => <li key={day}>{weekday(f.iso)}: {[...f.users].map(name).join(", ")}</li>)}
        </Section>
        <Section title="Keepsakes" href={`/dashboard/keepsakes/${id}`} empty="Save a memory to see it here.">
          {keepsakes.data!.map((k) => <li key={k.id}><Link className="inline-flex min-h-11 items-center underline" href={`/dashboard/keepsakes/${id}/${k.id}`}>{k.title}</Link></li>)}
        </Section>
      </div>
    </div>
  );
}
