import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mx-auto max-w-md text-center">
      <h1>We could not find that page</h1>
      <p className="mt-2">It may have been removed, or you may not have access to it.</p>
      <Link href="/dashboard" className="btn mt-4">Go to your home</Link>
    </div>
  );
}
