# 💛 Parivaar Pulse
### Every voice brings us closer.

**An AI-powered multilingual family and friends connection platform, powered by Sarvam AI.**

Parivaar Pulse is designed to bring families and friends closer, regardless of geographical distance or language barriers.

It allows people to communicate through voice messages in their native languages, automatically translates those messages into the receiver's preferred language, helps people find time for meetups, and preserves meaningful conversations as lifelong memories.

We believe technology should bring people closer, not replace the human connections that matter.

---

## 🌱 The Problem

Families and friends often live in different cities or countries. As generations grow apart, language differences, busy schedules and distance can make staying connected difficult.

- Grandparents may speak only their native language, while younger family members communicate in English.
- Family members struggle to find a common time for calls and meetups.
- Important messages and memories often disappear in everyday conversations.
- People intend to stay in touch but rarely find the right time.

Traditional messaging platforms help people communicate, but they don't necessarily help them maintain meaningful relationships.

**Parivaar Pulse aims to bridge that gap.**

---

## ✨ Key Features

### 1. 🗣️ Multilingual Voice Messaging

Send voice messages in your preferred language without worrying about whether the receiver understands it.

- Record and send voice messages.
- Automatically transcribe recordings.
- Translate messages into the receiver's preferred language.
- Listen to translated messages using AI-generated speech.
- View both original and translated transcripts.

### 2. 👨‍👩‍👧‍👦 Family & Friends Circles

Create private circles for the people who matter.

- Create family or friend groups.
- Invite members using secure invitation links.
- Set individual language preferences.
- Share voice messages within your circle.
- Maintain a shared space for staying connected.

### 3. 📅 Together Calendar

Finding a suitable time to meet shouldn't be difficult.

Together Calendar allows members to share their availability and organise meetups.

- Add available dates and time slots.
- View other members' availability.
- Identify overlapping free time.
- Get common meetup-time suggestions.
- Create family gatherings and meetups.
- RSVP with Going, Maybe or Not Going.

The goal is to make spending time together easier.

### 4. 💌 Keepsake Corner

Some messages deserve to be remembered forever.

Keepsake Corner is a personal digital scrapbook for preserving meaningful moments.

- Save special voice messages.
- Preserve translated transcripts.
- Create personal written notes.
- Add titles and descriptions to memories.
- Organise keepsakes into categories.
- Choose between private and family-shared memories.

Suggested collections:

- Birthday Wishes
- Family Stories
- Special Moments
- Funny Memories
- Words to Remember

### 5. ❤️ Family Connection

Parivaar Pulse encourages people to reconnect through small, meaningful interactions.

Future additions may include:

- Family conversation starters.
- Weekly family recaps.
- Call reminders.
- Personalised connection prompts.

---

## 🤖 Powered by Sarvam AI

Sarvam AI powers the multilingual voice communication experience.

We use three core Sarvam AI products:

| Sarvam Product | Purpose |
|---|---|
| Saaras v4 | Speech-to-text and voice transcription |
| Mayura | Translation between languages |
| Bulbul v4 Flash | Text-to-speech and spoken translations |

### How the AI pipeline works

A Bengali-speaking family member records a voice message.

1. **Saaras v4:** Converts the Bengali voice recording into text.
2. **Mayura:** Translates the Bengali transcript into English.
3. **Bulbul v4 Flash:** Converts the English translation into spoken audio.
4. **The receiver:** Reads the translated message or listens to the generated audio.

The original recording is preserved alongside the translated version.

**The objective is simple: Everyone should be able to communicate in the language they feel most comfortable with.**

Official documentation: [Sarvam AI Docs](https://docs.sarvam.ai/)

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router) |
| Programming Language | TypeScript |
| Styling | Tailwind CSS |
| Backend | Next.js Route Handlers |
| Authentication | Supabase Auth |
| Database | Supabase PostgreSQL |
| Audio Storage | Supabase Storage |
| Speech Recognition | Sarvam Saaras v4 |
| Translation | Sarvam Mayura |
| Speech Generation | Sarvam Bulbul v4 Flash |
| Hosting | Vercel |

### Why this stack?

- **Next.js:** Provides frontend and backend functionality in one application.
- **Supabase:** Handles authentication, database management and file storage without needing a separate backend server.
- **Sarvam AI:** Provides specialised Indian-language speech and translation capabilities.
- **Vercel:** Makes deployment and hosting straightforward.

The application is designed to remain lightweight, maintainable and easy to extend.

---

## 🏗️ Project Architecture

The application follows a modular architecture.

```text
                 PARIVAAR PULSE
                        |
              Next.js Application
                        |
          +-------------+-------------+
          |             |             |
      Family        Voice         Together
      Circles      Messaging      Calendar
          |             |             |
          |        Sarvam AI      Meetups
          |             |          RSVP
          |      +------+------+
          |      |      |      |
          |   Saaras  Mayura  Bulbul
          |      |      |      |
          +------+------|------+
                 |
             Supabase
                 |
       +---------+----------+
       |         |          |
   PostgreSQL  Storage   Authentication
       |
  Keepsake Corner
```

### Main database entities

| Table | Responsibility |
|---|---|
| `families` | Family and friend circles |
| `family_members` | Circle membership and preferences |
| `voice_messages` | Voice recordings and AI processing results |
| `availability_slots` | Member availability |
| `meetups` | Planned gatherings |
| `meetup_participants` | Meetup attendance and RSVPs |
| `keepsakes` | Saved memories and special messages |

---

## 📁 Project Structure

The intended project structure:

```text
parivaar-pulse/
│
├── app/
│   ├── page.tsx
│   ├── layout.tsx
│   │
│   ├── (auth)/
│   │   ├── login/
│   │   └── signup/
│   │
│   ├── dashboard/
│   │   └── page.tsx
│   │
│   └── api/
│       └── sarvam/
│           ├── transcribe/
│           ├── translate/
│           └── speak/
│
├── components/
│   ├── ui/
│   ├── family/
│   ├── voice/
│   ├── calendar/
│   ├── keepsakes/
│   └── layout/
│
├── lib/
│   ├── supabase/
│   ├── sarvam/
│   └── utils.ts
│
├── types/
│
├── supabase/
│   └── migrations/
│
├── public/
│
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

*The actual structure may evolve as development progresses.*

---

## 🚀 Getting Started

### Prerequisites

Before setting up the project, make sure you have:

- Node.js installed.
- npm installed.
- A Supabase account.
- A Sarvam AI account.
- Access to a Sarvam API key.
- Git installed.

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
cd parivaar-pulse
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project's root directory.

```env
NEXT_PUBLIC_SUPABASE_URL=

NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=

SARVAM_API_KEY=
```

Fill in the credentials from your Supabase and Sarvam AI dashboards.

**Important:** Never expose `SARVAM_API_KEY` in client-side code or commit `.env.local` to GitHub.

### 4. Set up Supabase

1. Create a new project at [Supabase](https://supabase.com/).
2. Copy the project URL.
3. Copy the publishable key.
4. Add both to `.env.local`.
5. Apply the SQL migrations from the `supabase/migrations/` directory.
6. Configure Supabase Authentication.
7. Create a private Storage bucket for voice recordings and generated audio.
8. Verify that database Row Level Security policies are enabled.

### 5. Configure Sarvam AI

1. Visit [Sarvam AI](https://www.sarvam.ai/).
2. Create an account.
3. Obtain your API key.
4. Add it to `.env.local`.
5. Ensure your account has access to the required APIs.

Available integrations:

- [Saaras Speech-to-Text](https://docs.sarvam.ai/)
- [Mayura Translation](https://docs.sarvam.ai/)
- [Bulbul Text-to-Speech](https://docs.sarvam.ai/)

All API calls must be made through secure server-side routes.

### 6. Run the development server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## 🔐 Security & Privacy

Family conversations and personal memories deserve protection.

Parivaar Pulse is designed with the following security principles:

- Authenticated access to family circles.
- Secure invitation links.
- Row Level Security for database access.
- Private audio storage.
- Secure server-side AI API calls.
- No exposure of secret API credentials.
- Private and family-shared keepsake permissions.
- Authorisation checks for messages and meetups.

Audio recordings and personal messages must only be accessible to authorised users.

---

## 🗺️ Development Roadmap

The project is being developed in the following phases:

| Phase | Development |
|---|---|
| 0 | Project foundation and Supabase setup |
| 1 | Authentication and Family Circles |
| 2 | Voice Messaging and Family Feed |
| 3 | Sarvam AI integrations |
| 4 | Together Calendar and Meetup Planner |
| 5 | Keepsake Corner |
| 6 | Dashboard and UI integration |
| 7 | Testing, security and deployment |

The development target is **December 29, 2026**.

---

## 🔮 Future Possibilities

Beyond the initial version, Parivaar Pulse can grow into a richer family connection platform.

Possible future features:

- AI-powered family conversation starters.
- Sunday family recaps.
- Family memory timelines.
- AI voice calling companions.
- Grandparents' life-story archives.
- Family photo and document memories.
- Calendar integrations.
- More regional language support.

These are future possibilities, not requirements for the initial release.

---

## 🎯 Our Mission

We don't want to build another messaging application.

We want to build something that reminds people to call their grandparents, makes it easier for families to understand each other, helps friends find time to meet, and preserves the little moments that become important memories.

**Distance should never mean disconnection.**

### 💛 Parivaar Pulse — Every voice brings us closer.

---

## 👨‍💻 Built For

**Sarvam AI Hackathon — Resolution 06: Call Family More**

Built with ❤️ and powered by Sarvam AI.

