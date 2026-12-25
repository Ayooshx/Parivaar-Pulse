import { CATEGORIES } from "@/lib/keepsakes";

type Values = { title?: string; description?: string | null; category?: string; visibility?: string; text_content?: string | null };

export function KeepsakeFields({ values = {}, written }: { values?: Values; written?: boolean }) {
  return (
    <>
      <label>Title<input name="title" required maxLength={120} defaultValue={values.title} className="field" /></label>
      {written && <label>Your words<textarea name="text_content" required maxLength={10000} rows={6} defaultValue={values.text_content ?? ""} className="field" /></label>}
      <label>Description (optional)<textarea name="description" maxLength={2000} rows={2} defaultValue={values.description ?? ""} className="field" /></label>
      <label>Category<select name="category" defaultValue={values.category ?? "other"} className="field">
        {Object.entries(CATEGORIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <label>Who can see it<select name="visibility" defaultValue={values.visibility ?? "private"} className="field">
        <option value="private">Private: only me</option>
        <option value="family">Family: everyone in this circle</option>
      </select></label>
    </>
  );
}
