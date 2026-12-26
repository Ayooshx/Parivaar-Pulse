import { Assistant } from "@/components/assistant/Assistant";
import { Nav } from "@/components/Nav";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  // If these fail, the assistant is hidden and pages still work.
  const [circles, profile] = auth?.claims
    ? await Promise.all([
        supabase.from("families").select("id, name").order("created_at"),
        supabase.from("profiles").select("preferred_language").eq("id", auth.claims.sub).maybeSingle(),
      ])
    : [null, null];
  return (
    <>
      <Nav />
      {children}
      {circles?.data && profile?.data && <Assistant key={profile.data.preferred_language} circles={circles.data} preferred={profile.data.preferred_language} />}
    </>
  );
}
