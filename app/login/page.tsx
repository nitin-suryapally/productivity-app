"use client";
import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="mx-auto mt-32 flex w-full max-w-xs flex-col gap-3">
      <h1 className="text-xl font-semibold">Sign in</h1>
      <label htmlFor="password" className="sr-only">Password</label>
      <input id="password" name="password" type="password" autoFocus required placeholder="Password"
        className="rounded border px-3 py-2" />
      <button disabled={pending} className="rounded bg-black px-3 py-2 text-white disabled:opacity-50">
        {pending ? "Checking…" : "Sign in"}
      </button>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
