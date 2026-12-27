/** Finds every complete top-level JSON object in a reply, skipping any other text. */
export function jsonObjects(text: string) {
  const found: Record<string, unknown>[] = [];
  let depth = 0, start = 0, inString = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"' && depth) inString = true;
    else if (c === "{") { if (!depth++) start = i; }
    else if (c === "}" && depth && !--depth) {
      try { found.push(JSON.parse(text.slice(start, i + 1))); } catch { /* not JSON: ignore this block */ }
    }
  }
  return found;
}

/** Accepts one {suggestions, digest} object, several of them, or bare suggestion objects. */
export function curatorReply(text: string) {
  const objects = jsonObjects(text);
  const suggestions = objects.flatMap((o) => (Array.isArray(o.suggestions) ? o.suggestions : o.type ? [o] : []));
  const digest = objects.map((o) => o.digest).filter((d): d is string => typeof d === "string" && !!d).at(-1) ?? "";
  if (!suggestions.length && !digest && !objects.some((o) => Array.isArray(o.suggestions))) throw new Error("reply had no usable JSON");
  return { suggestions: [...new Map(suggestions.map((s) => [JSON.stringify(s), s])).values()], digest };
}
