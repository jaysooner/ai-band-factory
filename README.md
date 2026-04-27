# 🎸 AI Band Factory

Generate fully AI-created music bands — unique members, backstories, lyrics, album art, and audio — in seconds.

![AI Band Factory](public/placeholder.svg)

## Features

- 🎤 **Band Generation** — GPT-4o-mini creates the band name, tagline, genre fusion, 4 members with personalities & backstories, 3 song titles, full lyrics, and an absurd origin story
- 🖼️ **AI Images** — Gemini `gemini-3.1-flash-image-preview` generates album art + individual member portraits in parallel
- 🎵 **AI Audio** — Suno V4 turns lyrics into real music tracks
- 🔄 **Partial Regeneration** — Regenerate just the name, members, lyrics, or origin story without losing the rest
- 🔗 **Shareable URLs** — Every band gets a `/band/[slug]` page

## Stack

- **Framework:** Next.js 16 (App Router) + React 19
- **AI Text:** [Vercel AI SDK](https://sdk.vercel.ai) → OpenAI GPT-4o-mini
- **AI Images:** Google Gemini API (`gemini-3.1-flash-image-preview`)
- **AI Audio:** [Suno API](https://sunoapi.org)
- **UI:** Tailwind CSS v4, shadcn/ui, Framer Motion

## Getting Started

### 1. Clone & install

```bash
git clone https://github.com/jaysooner/ai-band-factory
cd ai-band-factory
pnpm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
OPENAI_API_KEY=sk-...
SUNO_API_KEY=...
GEMINI_API_KEY=...   # Requires paid Gemini plan for image generation
```

### 3. Run

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## API Routes

| Route | Method | Description |
|---|---|---|
| `/api/generate-band` | POST | Generate full band via GPT-4o-mini |
| `/api/generate-images` | POST | Generate album art + member portraits via Gemini |
| `/api/generate-music` | POST | Start Suno audio generation, returns `taskId` |
| `/api/music-status` | GET | Poll Suno for audio completion |
| `/api/regenerate` | POST | Regenerate name / members / lyrics / story |
| `/api/bands` | GET | List all generated bands (in-memory) |

## Notes

- Band data is stored **in-memory** — a server restart clears everything. For production, swap `lib/band-store.ts` with a real database.
- Image generation requires a **paid Gemini API plan** (billing enabled at [ai.dev](https://ai.dev)).
- The `/band/[slug]` share page currently renders a placeholder band for demo purposes. With a database, it would load the real generated band.

## License

MIT
