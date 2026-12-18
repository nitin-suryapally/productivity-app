import Link from "next/link";
import { logout } from "@/app/login/actions";

const LINKS = [["/", "Today"], ["/tasks", "Tasks"], ["/goals", "Goals"], ["/ideas", "Ideas"], ["/diary", "Diary"], ["/review", "Review"]];

export function Nav() {
  return (
    <nav className="flex items-center gap-1 border-b pb-3 text-sm">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} className="rounded px-3 py-1.5 hover:bg-gray-100">{label}</Link>
      ))}
      <form action={logout} className="ml-auto">
        <button className="rounded px-3 py-1.5 text-gray-500 hover:bg-gray-100">Log out</button>
      </form>
    </nav>
  );
}
