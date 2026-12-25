import { ActionForm } from "@/components/ActionForm";
import { createCircle } from "@/lib/actions";
import { requireProfile } from "@/lib/auth";

export default async function Page() {
  await requireProfile("/dashboard/circles/new");
  return (
    <>
      <h1 className="text-2xl font-semibold">Create a circle</h1>
      <ActionForm action={createCircle} submit="Create circle">
        <label>Circle name<input name="name" required maxLength={80} className="field" /></label>
      </ActionForm>
    </>
  );
}
