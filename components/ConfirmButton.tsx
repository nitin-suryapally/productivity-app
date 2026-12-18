"use client";

/** A submit button that asks first. Deletes have no undo, so one stray click shouldn't lose data. */
export function ConfirmButton({ message, ...props }: React.ComponentProps<"button"> & { message: string }) {
  return <button {...props} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }} />;
}
