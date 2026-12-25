"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div role="alert"><p>Something went wrong.</p><button className="btn mt-3" onClick={reset}>Try again</button></div>;
}
