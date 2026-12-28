"use client";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { State } from "@/lib/actions";

type Props = { action: (state: State, data: FormData) => Promise<State>; submit: string; children?: React.ReactNode; keepValues?: boolean };

export function ActionForm({ action, submit, children, keepValues }: Props) {
  const [state, run, pending] = useActionState(action, {});
  const [copied, setCopied] = useState("");
  const form = useRef<HTMLFormElement>(null);
  // Clear the fields only after a success, so an error never wipes what was typed.
  useEffect(() => {
    if (state.message && !keepValues) form.current?.reset();
  }, [state, keepValues]);
  return (
    <form ref={form} action={run} onSubmit={(e) => {
      // "action" still handles a submit made before the page is interactive.
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      startTransition(() => run(data));
    }} className="mt-4 flex max-w-sm flex-col gap-3">
      {children}
      <button className="btn" disabled={pending}>{pending ? "Please wait…" : submit}</button>
      {state.error && <p role="alert" className="text-red-700">{state.error}</p>}
      {state.message && <p role="status">{state.message}</p>}
      {state.link && (
        <>
          <input readOnly value={state.link} aria-label="Invitation link" className="field" onFocus={(e) => e.target.select()} />
          <button type="button" className="btn" onClick={() =>
            navigator.clipboard.writeText(state.link!).then(() => setCopied(state.link!), () => setCopied("failed"))}>
            {copied === state.link ? "Copied" : "Copy invitation link"}
          </button>
          {copied === "failed" && <p role="alert">Copy failed. Select the link and copy it.</p>}
        </>
      )}
    </form>
  );
}
