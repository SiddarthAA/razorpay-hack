# xcty matchmaking service

FastAPI matchmaker. **Local vector index** (fastembed `bge-small`) prefilters attendees by
*complementarity* — your `wants` vs their `offers` and vice-versa — then **Groq (llama-3.3-70b)**
reranks the shortlist and writes a rationale + suggested action. Results are upserted into the
Supabase `matches` table for the Next app to read.

## Endpoints
| Method | Path | Body | Returns |
|--------|------|------|---------|
| GET  | `/health` | — | `{ ok }` |
| POST | `/matches` | `{ event_id, profile_id }` | `{ matches: [...] }` (also stored) |
| POST | `/run` | `{ event_id }` | `{ members, matched }` — recompute for everyone |
| POST | `/ingest` | `{ event_id }` | `{ count }` — roster size |

Optional bearer auth: set `HERMES_API_KEY` and send `Authorization: Bearer <key>`.

## Run locally
```bash
cd hermes
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill SUPABASE_SERVICE_ROLE_KEY + GROQ_API_KEY
export $(grep -v '^#' .env | xargs)
uvicorn main:app --reload --port 8000
# curl -s localhost:8000/matches -H 'content-type: application/json' \
#   -d '{"event_id":"e0000000-0000-4000-8000-0000000000ff","profile_id":"<uuid>"}'
```

## Deploy to Render (Docker)
1. **Blueprint:** Render Dashboard → New → Blueprint → select this repo → it reads `/render.yaml`.
   Or `render blueprint launch`.
2. Set the secret env vars (`SUPABASE_SERVICE_ROLE_KEY`, `GROQ_API_KEY`, and `SUPABASE_URL`).
   `ALLOWED_ORIGINS` already includes the Vercel app + localhost. `HERMES_API_KEY` is auto-generated.
3. After deploy, copy the service URL and set it in the Next app / Vercel:
   `HERMES_BASE_URL=https://xcty-matchmaking.onrender.com` and the same `HERMES_API_KEY`.

The Next `src/lib/hermes.ts` adapter already calls `/ingest` and `/matches` against `HERMES_BASE_URL`.
