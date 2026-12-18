"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/login/actions";

const LINKS = [["/", "Today"], ["/tasks", "Tasks"], ["/goals", "Goals"], ["/ideas", "Ideas"], ["/diary", "Diary"], ["/review", "Review"]];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="flex flex-wrap items-center gap-1 border-b pb-3 text-sm">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
          className="rounded px-2.5 py-1.5 hover:bg-gray-100 aria-[current=page]:bg-gray-100 aria-[current=page]:font-medium sm:px-3">{label}</Link>
      ))}
      <form action={logout} className="ml-auto">
        <button className="rounded px-2.5 py-1.5 text-gray-500 hover:bg-gray-100 sm:px-3">Log out</button>
      </form>
    </nav>
  );
}
