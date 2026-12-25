import Link from "next/link";
import { logout } from "@/lib/actions";

const links = [["", "Home"], ["/circles", "Family Circles"], ["/messages", "Voice Messages"], ["/calendar", "Together Calendar"], ["/keepsakes", "Keepsake Corner"], ["/ai", "Sarvam AI"]];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <nav aria-label="Modules" className="mb-8 flex flex-wrap gap-2">
        {links.map(([path, label]) => (
          <Link key={label} href={`/dashboard${path}`} className="rounded-lg border border-orange-200 bg-white px-3 py-2 text-sm hover:bg-orange-100 focus-visible:outline-2">
            {label}
          </Link>
        ))}
        <Link href="/onboarding" className="px-3 py-2 text-sm underline">Profile</Link>
        <form action={logout}><button className="px-3 py-2 text-sm underline">Log out</button></form>
      </nav>
      {children}
    </>
  );
}
