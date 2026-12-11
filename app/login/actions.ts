"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, MAX_AGE, makeToken, safeEqual } from "@/lib/auth";

export async function login(_: string | null, form: FormData): Promise<string | null> {
  const expected = process.env.APP_PASSWORD;
  if (!expected) return "APP_PASSWORD is not set on the server.";
  if (!safeEqual(String(form.get("password") ?? ""), expected)) {
    await new Promise((r) => setTimeout(r, 1000)); // slow down guessing
    return "Wrong password.";
  }
  (await cookies()).set(COOKIE, makeToken(), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: MAX_AGE, path: "/",
  });
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(COOKIE);
  redirect("/login");
}
