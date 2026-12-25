// Hand-written to match the migration. Regenerate with `supabase gen types` after schema changes.
type Table<Row, Insert = never, Update = never> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] };
type Family = { id: string; name: string; created_by: string; invite_code: string; created_at: string };
type Member = { id: string; family_id: string; user_id: string; display_name: string | null; preferred_language: string | null; role: "admin" | "member"; created_at: string };
type NewMessage = { family_id: string; sender_id: string; original_audio_path: string; original_language: string; target_language: string };
type Message = NewMessage & { id: string; original_transcript: string | null; translated_text: string | null; translated_audio_path: string | null; processing_status: "uploaded" | "processing" | "completed" | "failed"; created_at: string };

type Stamped = { id: string; created_at: string };
type NewSlot = { family_id: string; user_id: string; starts_at: string; ends_at: string; timezone: string; note?: string | null };
type NewMeetup = { family_id: string; title: string; description?: string | null; starts_at: string; ends_at: string; timezone: string; location?: string | null; meeting_link?: string | null; created_by: string };
type NewRsvp = { meetup_id: string; user_id: string; response: "going" | "maybe" | "not_going" };
type NewKeepsake = { family_id: string; saved_by: string; voice_message_id?: string | null; title: string; text_content?: string | null; description?: string | null; visibility?: "private" | "family" };

type Profile = { id: string; display_name: string; preferred_language: string; timezone: string };

export type Database = {
  public: {
    Tables: {
      families: Table<Family>;
      family_members: Table<Member>;
      profiles: Table<Profile, Profile, Partial<Omit<Profile, "id">>>;
      voice_messages: Table<Message, NewMessage>;
      availability_slots: Table<Required<NewSlot> & Stamped & { updated_at: string }, NewSlot, Partial<Omit<NewSlot, "family_id" | "user_id">>>;
      meetups: Table<Required<NewMeetup> & Stamped & { status: "scheduled" | "cancelled" | "completed" }, NewMeetup, Partial<Omit<NewMeetup, "family_id" | "created_by"> & { status: "scheduled" | "cancelled" | "completed" }>>;
      meetup_participants: Table<NewRsvp & Stamped, NewRsvp, Pick<NewRsvp, "response">>;
      keepsakes: Table<Required<NewKeepsake> & Stamped & { updated_at: string }, NewKeepsake, Partial<Omit<NewKeepsake, "family_id" | "saved_by">>>;
    };
    Views: Record<never, never>;
    Functions: {
      create_circle: { Args: { circle_name: string }; Returns: string };
      create_invite: { Args: { fid: string }; Returns: string };
      invite_preview: { Args: { token: string }; Returns: string | null };
      accept_invite: { Args: { token: string }; Returns: string };
    };
  };
};
