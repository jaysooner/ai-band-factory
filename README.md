# 🎸 AI Band Factory

Generate fully AI-created music bands: unique members, backstories, lyrics, album art and real audio.

![AI Band Factory](public/placeholder.svg)

## Features

- 🎤 **Band generation**: a name, tagline, genre fusion, four members with personalities and backstories, song titles, lyrics for the first song and an origin story
- 🖼️ **AI images**: album art and a portrait of each member, generated in parallel through OpenRouter, each shown as soon as it is ready
- 🎵 **AI audio**: Suno V6 (through sunoapi.org) turns a song's lyrics into a full track, with a player that seeks and shows progress
- 🔄 **Partial regeneration**: regenerate the name, the members or the origin story, or write new lyrics for any song, without losing the rest
- 🔗 **Share links**: every band gets a `/band/<slug>` link that opens a read-only page anyone can view

## Stack

- **Framework:** Next.js 16 (App Router) and React 19
- **AI text:** [OpenRouter](https://openrouter.ai) chat completions (default model `deepseek/deepseek-v4-pro`)
- **AI images:** [OpenRouter](https://openrouter.ai) image generation (default model `google/gemini-3.1-flash-image`)
- **AI audio:** [sunoapi.org](https://sunoapi.org) (default model `V6`)
- **UI:** Tailwind CSS v4, shadcn/ui, Framer Motion

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/jaysooner/ai-band-factory
cd ai-band-factory
pnpm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
```

| Variable | Required | Purpose |
|---|---|---|
| `OPENROUTER_API_KEY` | Yes | Band text and images |
| `SUNO_API_KEY` | For audio | Song audio from sunoapi.org |
| `OPENROUTER_MODEL` | No | Text model. Default `deepseek/deepseek-v4-pro` |
| `OPENROUTER_IMAGE_MODEL` | No | Image model. Default `google/gemini-3.1-flash-image`. Any model listed at `https://openrouter.ai/api/v1/images/models` works |
| `SUNO_MODEL` | No | Suno model. Default `V6`; `V6_MINI` and `V6_WILD` also work |

If a key is missing, the features that need it answer with a clear "not configured" error and the rest of the app keeps working.

### 3. Run

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). `pnpm typecheck` checks the types.

## API routes

All routes take and return JSON. Errors come back as `{ "error": "<message for people>", "code": "<machine code>" }` with a matching HTTP status.

| Route | Method | Body / query | Returns |
|---|---|---|---|
| `/api/generate-band` | POST | `{ theme, genre?, mood?, customPrompt? }` | The band |
| `/api/regenerate` | POST | `{ type: "name" \| "members" \| "lyrics" \| "story", context }` | The regenerated part |
| `/api/generate-image` | POST | `{ kind: "album", bandName, genre, mood, albumArtPrompt? }` or `{ kind: "member", bandName, memberName, role?, visualDescription? }` | `{ imageUrl }`: an https URL, or a `data:` URL |
| `/api/generate-music` | POST | `{ title, lyrics, genre, mood }` | `{ taskId }` |
| `/api/music-status` | GET | `?taskId=<id>` | `{ status: "PENDING", stage }`, `{ status: "SUCCESS", audioUrl, duration? }` or `{ status: "FAILED", error }` |

Input is length-checked, and bodies over 64 KB are refused.

## How share links work

There is no database. The share link carries the band itself in the URL fragment (the part after `#`): its text, lyrics and audio links, compressed and base64url-encoded. Browsers never send the fragment to the server, so the `/band/<slug>` page decodes it in the browser and shows the band read-only. Visitors can listen and read, but cannot spend your AI credits.

Images are not part of the link: OpenRouter's image URLs expire within about a day, and data URLs are too large.

## Limits and costs

Each route that spends credits has a per-client rate limit (`lib/rate-limit.ts`): 10 bands, 40 regenerations, 30 images and 6 songs per 10 minutes. The counters live in each server instance's memory, so they slow down abuse but do not stop it. For hard limits:

- set a credit limit on your OpenRouter key,
- keep the Suno account's balance low, and
- add a rate-limit rule for `/api/*` in the Vercel Firewall.

Generating images costs one OpenRouter image per picture: one for the album and one per member.

## License

MIT
