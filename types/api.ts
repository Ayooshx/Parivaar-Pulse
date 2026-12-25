import type { LanguageCode } from "@/lib/languages";

export type ApiError = { error: { code: string; message: string } };
// Transcribe takes multipart/form-data with an "audio" file.
export type TranscribeResponse = { transcript: string; language: LanguageCode };
export type TranslateRequest = { text: string; source: LanguageCode; target: LanguageCode };
export type TranslateResponse = { translatedText: string };
export type SpeakRequest = { text: string; language: LanguageCode };
export type SpeakResponse = { audioPath: string };
