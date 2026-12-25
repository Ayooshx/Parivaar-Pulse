export const LANGUAGES = {
  "en-IN": "English", "hi-IN": "Hindi", "bn-IN": "Bengali", "gu-IN": "Gujarati",
  "kn-IN": "Kannada", "ml-IN": "Malayalam", "mr-IN": "Marathi", "od-IN": "Odia",
  "pa-IN": "Punjabi", "ta-IN": "Tamil", "te-IN": "Telugu",
} as const;
export type LanguageCode = keyof typeof LANGUAGES;
export const isLanguage = (v: unknown): v is LanguageCode =>
  typeof v === "string" && Object.hasOwn(LANGUAGES, v);
