import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { authenticate } from "@/lib/actions";
import { safeNext } from "@/lib/auth";

export function AuthPage({ mode, next, failed }: { mode: "login" | "signup"; next?: string; failed?: boolean }) {
  const target = safeNext(next);
  const login = mode === "login";
  return (
    <div className="card mx-auto mt-4 max-w-md sm:p-8">
      <Link href="/" className="font-serif text-lg font-semibold text-orange-800">Parivaar Pulse</Link>
      <h1 className="mt-3">{login ? "Welcome back" : "Create your account"}</h1>
      {failed && <p role="alert" className="mt-2 text-red-700">That email link did not work. Try signing in.</p>}
      <ActionForm action={authenticate.bind(null, mode, target)} submit={login ? "Sign in" : "Sign up"}>
        <label>Email<input name="email" type="email" required autoComplete="email" className="field" /></label>
        <label>Password<input name="password" type="password" required minLength={8} autoComplete={login ? "current-password" : "new-password"} className="field" /></label>
      </ActionForm>
      <Link className="mt-4 inline-block underline" href={`/${login ? "signup" : "login"}?next=${encodeURIComponent(target)}`}>
        {login ? "New here? Sign up" : "Have an account? Sign in"}
      </Link>
    </div>
  );
}
