import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { cancelMeetup, createMeetup, deleteSlot, respond, saveSlot } from "@/lib/actions/calendar";
import { requireProfile } from "@/lib/auth";
import { commonTimes } from "@/lib/overlap";
import { addDays, local, toUtc } from "@/lib/time";

const COLORS = ["bg-sky-200", "bg-emerald-200", "bg-violet-200", "bg-amber-200", "bg-rose-200", "bg-teal-200"];
const RSVP = { going: "Going", maybe: "Maybe", not_going: "Not Going" } as const;
type Query = { view?: string; date?: string; m?: string | string[]; start?: string; end?: string };

function TimeFields({ zone, from, to }: { zone: string; from?: string; to?: string }) {
  const a = from ? local(from, zone) : undefined;
  return (
    <>
      <label>Date<input type="date" name="date" required defaultValue={a?.date} className="field" /></label>
      <label>Start<input type="time" name="start" required defaultValue={a?.time} className="field" /></label>
      <label>End (earlier than start means next day)<input type="time" name="end" required defaultValue={to ? local(to, zone).time : undefined} className="field" /></label>
      <label>Timezone<input name="timezone" required defaultValue={zone} className="field" /></label>
    </>
  );
}

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Query> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { supabase, userId, profile } = await requireProfile();
  const zone = profile.timezone;
  const circle = await supabase.from("families").select("id, name").eq("id", id).maybeSingle();
  if (!circle.data) notFound();

  const today = local(new Date(), zone).date;
  const day = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(query.date ?? "") ? query.date! : today;
  const week = query.view === "week";
  const anchor = week ? day : `${day.slice(0, 7)}-01`;
  const first = addDays(anchor, -((new Date(`${anchor}T00:00:00Z`).getUTCDay() + 6) % 7));
  const days = Array.from({ length: week ? 7 : 42 }, (_, i) => addDays(first, i));
  const now = new Date().toISOString();
  const earliest = new Date(Math.min(toUtc(first, "00:00", zone).getTime(), Date.parse(now))).toISOString();

  const [members, slots, meetups] = await Promise.all([
    supabase.from("family_members").select("user_id").eq("family_id", id).order("created_at"),
    supabase.from("availability_slots").select().eq("family_id", id).gt("ends_at", earliest).order("starts_at").limit(1000),
    supabase.from("meetups").select().eq("family_id", id).gt("ends_at", earliest).order("starts_at").limit(500),
  ]);
  if (members.error || slots.error || meetups.error) throw members.error ?? slots.error ?? meetups.error;
  const ids = members.data.map((m) => m.user_id);
  const [people, replies] = await Promise.all([
    supabase.from("profiles").select("id, display_name").in("id", ids),
    supabase.from("meetup_participants").select().in("meetup_id", meetups.data.map((m) => m.id)),
  ]);
  if (people.error || replies.error) throw people.error ?? replies.error;

  const name = (user: string) => (user === userId ? "You" : people.data.find((p) => p.id === user)?.display_name ?? "Former member");
  const color = (user: string) => COLORS[Math.max(ids.indexOf(user), 0) % COLORS.length];
  const format = new Intl.DateTimeFormat("en-IN", { timeZone: zone, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const span = (a: string | number, b: string | number) => format.formatRange(new Date(a), new Date(b));
  const chosen = [query.m ?? ids].flat().filter((u) => ids.includes(u));
  const suggestions = commonTimes(slots.data, chosen, Date.parse(now)).slice(0, 5);
  const prefill = !!query.start && !!query.end && !Number.isNaN(Date.parse(query.start) + Date.parse(query.end));
  const link = (view: string, date: string) => `?view=${view}&date=${date}`;
  const step = (n: number) => (week ? addDays(day, 7 * n) : addDays(anchor, n > 0 ? 32 : -1));
  const view = week ? "week" : "month";
  const card = "rounded-lg border border-orange-200 bg-white p-3";
  const checks = (field: string, selected: string[]) => ids.map((u) => (
    <label key={u} className="mr-4 inline-block"><input type="checkbox" name={field} value={u} defaultChecked={selected.includes(u)} /> {name(u)}</label>
  ));

  return (
    <>
      <h1 className="text-2xl font-semibold break-words">{circle.data.name}: Together Calendar</h1>
      <p className="mt-2 text-sm">Times are shown in {zone}. No slot added does not mean someone is unavailable.</p>
      <p className="mt-2 flex flex-wrap gap-2 text-sm">{ids.map((u) => <span key={u} className={`rounded px-2 ${color(u)}`}>{name(u)}</span>)}</p>
      <nav aria-label="Calendar" className="mt-4 flex flex-wrap gap-2">
        {(["month", "week"] as const).map((v) => <Link key={v} href={link(v, day)} aria-current={view === v ? "page" : undefined} className={view === v ? "btn" : "btn-quiet"}>{v === "month" ? "Month" : "Week"}</Link>)}
        <Link href={link(view, step(-1))} className="btn-quiet">← Previous</Link><Link href={link(view, today)} className="btn-quiet">Today</Link><Link href={link(view, step(1))} className="btn-quiet">Next →</Link>
        <a href="#add" className="btn">Add availability</a><a href="#new" className="btn">Create meetup</a>
      </nav>
      <h2 className="mt-3 font-semibold">{week ? `Week of ${first}` : new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(anchor))}</h2>
      {!week && <div aria-hidden className="mt-2 grid grid-cols-7 text-center text-xs">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d}>{d}</span>)}</div>}
      <div className={week ? "mt-2 flex flex-col gap-2" : "mt-1 grid grid-cols-7 gap-1"}>
        {days.map((d) => {
          const from = toUtc(d, "00:00", zone).getTime();
          const to = toUtc(addDays(d, 1), "00:00", zone).getTime();
          const on = (x: { starts_at: string; ends_at: string }) => Date.parse(x.starts_at) < to && Date.parse(x.ends_at) > from;
          const free = slots.data.filter(on);
          return (
            <div key={d} className={`${card} min-w-0 ${week ? "" : "min-h-16 !p-1"} ${d === today && "border-orange-800"}`}>
              <Link href={link("week", d)} className="text-sm font-semibold">{week ? d : Number(d.slice(8))}</Link>
              {meetups.data.filter((x) => x.status === "scheduled" && on(x)).map((x) => <p key={x.id} className="truncate text-xs font-semibold">★ {x.title}</p>)}
              {week
                ? free.map((s) => <p key={s.id} className={`mt-1 rounded px-2 text-sm break-words ${color(s.user_id)}`}>{name(s.user_id)}: {span(s.starts_at, s.ends_at)}{s.note && ` · ${s.note}`}</p>)
                : [...new Set(free.map((s) => s.user_id))].map((u) => <span key={u} title={name(u)} aria-label={`${name(u)} free`} className={`mr-0.5 inline-block rounded px-1 text-xs ${color(u)}`}>{Array.from(name(u))[0]}</span>)}
            </div>
          );
        })}
      </div>

      <h2 className="mt-8 text-lg font-semibold">Find common time</h2>
      <form className="mt-2">
        <input type="hidden" name="view" value={view} /><input type="hidden" name="date" value={day} />
        {checks("m", chosen)}<button className="btn">Find</button>
      </form>
      {!suggestions.length && <p className="mt-2">No shared free time of 30 minutes or more in the added slots.</p>}
      {suggestions.map(([a, b]) => (
        <p key={a} className="mt-2">{span(a, b)} · <Link className="underline" href={`${link(view, day)}&start=${new Date(a).toISOString()}&end=${new Date(b).toISOString()}${chosen.map((u) => `&m=${u}`).join("")}#new`}>Plan meetup</Link></p>
      ))}

      <h2 className="mt-8 text-lg font-semibold">Upcoming meetups</h2>
      {!meetups.data.some((x) => Date.parse(x.ends_at) > Date.parse(now)) && <p className="mt-2">None yet.</p>}
      {meetups.data.filter((x) => Date.parse(x.ends_at) > Date.parse(now)).map((x) => {
        const invited = replies.data.filter((r) => r.meetup_id === x.id);
        return (
          <article key={x.id} className={`${card} mt-3 break-words`}>
            <h3 className="font-semibold">{x.title}{x.status === "cancelled" && " (cancelled)"}</h3>
            <p>{span(x.starts_at, x.ends_at)}</p>
            {x.location && <p>{x.location}</p>}
            {x.description && <p>{x.description}</p>}
            {x.meeting_link && <a className="underline" href={x.meeting_link} target="_blank" rel="noreferrer">Join link</a>}
            <p className="mt-2 text-sm">{invited.map((r) => `${name(r.user_id)}: ${r.response ? RSVP[r.response] : "No reply"}`).join(" · ")}</p>
            {x.status === "scheduled" && invited.some((r) => r.user_id === userId) && (
              <div className="flex flex-wrap gap-2">
                {(Object.keys(RSVP) as (keyof typeof RSVP)[]).map((r) => <ActionForm key={r} action={respond.bind(null, id, x.id, r)} submit={RSVP[r]} />)}
              </div>
            )}
            {x.status === "scheduled" && x.created_by === userId && <details className="mt-2"><summary>Cancel this meetup</summary><p>Everyone in the circle will see it as cancelled. This cannot be undone here.</p><ActionForm action={cancelMeetup.bind(null, id, x.id)} submit="Yes, cancel meetup" /></details>}
          </article>
        );
      })}

      <h2 id="add" className="mt-8 text-lg font-semibold">Add availability</h2>
      <ActionForm action={saveSlot.bind(null, id, null)} submit="Add availability">
        <TimeFields zone={zone} />
        <label>Note (optional)<input name="note" maxLength={500} className="field" /></label>
      </ActionForm>
      {slots.data.filter((s) => s.user_id === userId && Date.parse(s.ends_at) > Date.parse(now)).map((s) => (
        <details key={s.id} className={`${card} mt-3`}>
          <summary>Edit: {span(s.starts_at, s.ends_at)}</summary>
          <ActionForm action={saveSlot.bind(null, id, s.id)} submit="Save changes">
            <TimeFields zone={zone} from={s.starts_at} to={s.ends_at} />
            <label>Note<input name="note" maxLength={500} defaultValue={s.note ?? ""} className="field" /></label>
          </ActionForm>
          <details><summary>Delete this slot</summary><ActionForm action={deleteSlot.bind(null, id, s.id)} submit="Yes, delete it" /></details>
        </details>
      ))}

      <h2 id="new" className="mt-8 text-lg font-semibold">Create meetup</h2>
      <ActionForm key={query.start} action={createMeetup.bind(null, id)} submit="Create meetup">
        <label>Title<input name="title" required maxLength={120} className="field" /></label>
        <label>Description<textarea name="description" maxLength={2000} className="field" /></label>
        <TimeFields zone={zone} from={prefill ? query.start : undefined} to={prefill ? query.end : undefined} />
        <label>Location<input name="location" maxLength={300} className="field" /></label>
        <label>Meeting link (optional)<input name="meeting_link" type="url" className="field" /></label>
        <fieldset><legend>Participants (you are included)</legend>{checks("members", chosen)}</fieldset>
      </ActionForm>
    </>
  );
}
