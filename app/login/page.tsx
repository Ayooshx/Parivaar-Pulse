import { AuthPage } from "@/components/AuthPage";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return <AuthPage mode="login" next={next} failed={!!error} />;
}
