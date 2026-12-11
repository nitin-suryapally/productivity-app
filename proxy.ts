import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verifyToken } from "./lib/auth";

export function proxy(req: NextRequest) {
  if (verifyToken(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", req.url));
}

// Everything except the login page and static assets.
export const config = { matcher: ["/((?!login|_next/|favicon.ico).*)"] };
