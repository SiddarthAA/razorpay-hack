"""xcty matchmaking service — FastAPI + Groq + local vector index."""
import os

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import matching

API_KEY = os.environ.get("HERMES_API_KEY", "")
ORIGINS = [
    o.strip()
    for o in os.environ.get("ALLOWED_ORIGINS", "https://xcty.vercel.app,http://localhost:3000").split(",")
    if o.strip()
]

app = FastAPI(title="xcty matchmaking", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _auth(authorization: str | None):
    if API_KEY and authorization != f"Bearer {API_KEY}":
        raise HTTPException(status_code=401, detail="Unauthorized")


class MatchReq(BaseModel):
    event_id: str
    profile_id: str


class EventReq(BaseModel):
    event_id: str


@app.get("/health")
def health():
    return {"ok": True, "service": "xcty-matchmaking"}


@app.post("/matches")
def matches(req: MatchReq, authorization: str | None = Header(default=None)):
    """Compute + store matches for one attendee. Mirrors the Next lib/hermes.ts contract."""
    _auth(authorization)
    try:
        return {"matches": matching.match_profile(req.event_id, req.profile_id)}
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/ingest")
def ingest(req: EventReq, authorization: str | None = Header(default=None)):
    """Load the event roster (warms the roster; matching happens per-profile or via /run)."""
    _auth(authorization)
    try:
        return {"count": len(matching.fetch_members(req.event_id))}
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/run")
def run(req: EventReq, authorization: str | None = Header(default=None)):
    """Batch: recompute matches for every attendee in the event."""
    _auth(authorization)
    try:
        return matching.run_event(req.event_id)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(e))
