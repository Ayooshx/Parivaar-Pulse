"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["/dashboard", "Home", "M3 11l9-8 9 8M5 10v11h14V10"],
  ["/dashboard/messages", "Feed", "M9 5a3 3 0 016 0v6a3 3 0 01-6 0zM5 11a7 7 0 0014 0M12 18v3"],
  ["/dashboard/calendar", "Calendar", "M4 6h16v15H4zM4 10h16M8 3v5M16 3v5"],
  ["/dashboard/keepsakes", "Keepsakes", "M6 3h12v18l-6-4-6 4z"],
  ["/dashboard/vault", "Vault", "M4 4h16v16H4zM12 9a3 3 0 100 6 3 3 0 000-6zM12 4v5"],
  ["/dashboard/profile", "Settings", "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0"],
];

export function Nav() {
  const path = usePathname();
  return (
    <header className="mb-6 border-orange-200 md:flex md:items-center md:justify-between md:border-b md:pb-3">
      <Link href="/dashboard" className="font-serif text-xl font-semibold">Parivaar Pulse</Link>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-orange-200 bg-orange-50 pb-[env(safe-area-inset-bottom)] md:static md:gap-1 md:border-0">
        {links.map(([href, label, icon]) => {
          const active = href === "/dashboard" ? path === href : path.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 whitespace-nowrap px-0.5 text-[0.7rem] sm:text-xs md:min-h-11 md:flex-row md:rounded-full md:px-3 md:text-sm ${active ? "bg-orange-100 font-bold text-orange-800" : "text-stone-600"}`}>
              <svg aria-hidden viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-2"><path d={icon} /></svg>
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
