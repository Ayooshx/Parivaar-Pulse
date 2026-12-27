// Hand-written to match the migration. Regenerate with `supabase gen types` after schema changes.
type Table<Row, Insert = never, Update = never> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] };
type Family = { id: string; name: string; created_by: string; invite_code: string; created_at: string };
type Member = { id: string; family_id: string; user_id: string; display_name: string | null; preferred_language: string | null; role: "admin" | "member"; created_at: string };
type NewMessage = { family_id: string; sender_id: string; original_audio_path: string; original_language: string; target_language?: string | null };
type Message = NewMessage & { id: string; original_transcript: string | null; translated_text: string | null; translated_audio_path: string | null; processing_status: "uploaded" | "processing" | "completed" | "failed"; detected_language: string | null; processing_started_at: string | null; processing_attempts: number; created_at: string };

type Stamped = { id: string; created_at: string };
type NewSlot = { family_id: string; user_id: string; starts_at: string; ends_at: string; timezone: string; note?: string | null };
type NewTranslation = { message_id: string; language: string };
type Translation = NewTranslation & Stamped & { translated_text: string | null; audio_path: string | null; status: "processing" | "completed" | "failed"; attempts: number; started_at: string | null };
type NewMeetup = { family_id: string; title: string; description?: string | null; starts_at: string; ends_at: string; timezone: string; location?: string | null; meeting_link?: string | null; created_by: string };
type NewRsvp = { meetup_id: string; user_id: string; response: "going" | "maybe" | "not_going" };
type NewKeepsake = { family_id: string; saved_by: string; voice_message_id?: string | null; title: string; text_content?: string | null; description?: string | null; visibility?: "private" | "family"; category?: string };

type Profile = { id: string; display_name: string; preferred_language: string; timezone: string };
type Contact = { user_id: string; phone: string };

type Memory = { id: string; family_id: string; uploaded_by: string; title: string; category: string; description: string | null; summary: string | null; location: string | null; year: number | null; people: string[]; tags: string[]; file_path: string | null; mime: string | null; original_text: string | null; extracted_text: string | null; language: string | null; job_id: string | null; status: "uploaded" | "processing" | "review" | "saved" | "failed"; visibility: "private" | "family"; created_at: string; story_category: string | null; quotes: string[]; recordings: string[]; recordings_shared: boolean; links: string[] };
type Curation = { id: string; family_id: string; user_id: string; session_id: string; response_id: string; result: unknown; created_at: string };
type Told = { memory_id: string; language: string; text: string; audio_path: string };
type Chunk = { memory_id: string; family_id: string; chunk_index: number; chunk_text: string; embedding: string };

export type Database = {
  public: {
    Tables: {
      families: Table<Family>;
      family_members: Table<Member>;
      voice_translations: Table<Translation, NewTranslation, Partial<Translation>>;
      memories: Table<Memory, Partial<Memory> & Pick<Memory, "family_id" | "title">, Partial<Memory>>;
      memory_chunks: Table<Chunk, Chunk>;
      curations: Table<Curation, Pick<Curation, "family_id" | "session_id" | "response_id">, Partial<Curation>>;
      narrations: Table<Told, Told, Partial<Told>>;
      profiles: Table<Profile & { avatar_path: string | null }, Profile, Partial<Omit<Profile, "id"> & { avatar_path: string }>>;
      contact_numbers: Table<Contact, Contact, Partial<Contact>>;
      voice_messages: Table<Message, NewMessage, Partial<Message>>;
      availability_slots: Table<Required<NewSlot> & Stamped & { updated_at: string }, NewSlot, Partial<Omit<NewSlot, "family_id" | "user_id">>>;
      meetups: Table<Required<NewMeetup> & Stamped & { status: "scheduled" | "cancelled" | "completed" }, NewMeetup, Partial<Omit<NewMeetup, "family_id" | "created_by"> & { status: "scheduled" | "cancelled" | "completed" }>>;
      meetup_participants: Table<Omit<NewRsvp, "response"> & Stamped & { response: NewRsvp["response"] | null }, NewRsvp, Pick<NewRsvp, "response">>;
      keepsakes: Table<Required<NewKeepsake> & Stamped & { updated_at: string }, NewKeepsake, Partial<Omit<NewKeepsake, "family_id" | "saved_by">>>;
    };
    Views: Record<never, never>;
    Functions: {
      create_meetup: { Args: { fid: string; title: string; description: string; starts_at: string; ends_at: string; timezone: string; location: string; meeting_link: string | null; members: string[] }; Returns: string };
      match_memory_chunks: { Args: { fid: string; query: string; n: number }; Returns: { memory_id: string; chunk_text: string; similarity: number }[] };
      create_circle: { Args: { circle_name: string }; Returns: string };
      create_invite: { Args: { fid: string }; Returns: string };
      invite_preview: { Args: { token: string }; Returns: string | null };
      accept_invite: { Args: { token: string }; Returns: string };
    };
  };
};
