import type { ComponentProps } from "react";
import { LANGUAGES } from "@/lib/languages";

export function LanguageSelect(props: ComponentProps<"select">) {
  return (
    <select {...props}>
      {Object.entries(LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
    </select>
  );
}
