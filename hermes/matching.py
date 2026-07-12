"""xcty matchmaking core: local vector prefilter (complementarity) + Groq rerank."""
from __future__ import annotations

import json
import os
from functools import lru_cache

import httpx
import numpy as np
from groq import Groq

SUPABASE_URL = (os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")).rstrip("/")
SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
GROQ_MODEL = os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile")
TOP_K = int(os.environ.get("MATCH_TOP_K", "8"))

_groq = Groq(api_key=os.environ.get("GROQ_API_KEY", ""))


# ----------------------------------------------------------------- embeddings
@lru_cache(maxsize=1)
def _embedder():
    from fastembed import TextEmbedding

    return TextEmbedding("BAAI/bge-small-en-v1.5")


def _embed(texts: list[str]) -> np.ndarray:
    vecs = np.array(list(_embedder().embed([t or " " for t in texts])), dtype=np.float32)
    norms = np.linalg.norm(vecs, axis=1, keepdims=True)
    return vecs / (norms + 1e-9)


def _offer_text(p: dict) -> str:
    return ", ".join(p.get("offers") or []) or p.get("headline") or ""


def _want_text(p: dict) -> str:
    return ", ".join(p.get("wants") or []) or p.get("intent") or ""


# ----------------------------------------------------------------- supabase
def _sb(method: str, path: str, **kw):
    headers = {
        "apikey": SERVICE_KEY,
        "Authorization": f"Bearer {SERVICE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "return=representation",
    }
    with httpx.Client(timeout=30) as c:
        r = c.request(method, f"{SUPABASE_URL}/rest/v1/{path}", headers=headers, **kw)
        r.raise_for_status()
        return r.json() if r.content else None


def fetch_members(event_id: str) -> list[dict]:
    rows = _sb("GET", f"event_members?select=profile:profiles(*)&event_id=eq.{event_id}") or []
    return [r["profile"] for r in rows if r.get("profile") and r["profile"].get("onboarded")]


def store_matches(event_id: str, a_profile: str, matches: list[dict]) -> None:
    _sb("DELETE", f"matches?a_profile=eq.{a_profile}&event_id=eq.{event_id}&status=eq.pending")
    rows = [
        {
            "event_id": event_id,
            "a_profile": a_profile,
            "b_profile": m["other_profile_id"],
            "score": int(max(0, min(100, m.get("score", 0)))),
            "rationale": m.get("rationale", ""),
            "suggested_action": m.get("suggested_action") or {"type": "intro", "label": "Connect"},
            "status": "pending",
        }
        for m in matches
    ]
    if rows:
        _sb("POST", "matches", json=rows)


# ----------------------------------------------------------------- vector rank
def _rank(target_i: int, offers: np.ndarray, wants: np.ndarray, top_k: int) -> list[tuple[int, float]]:
    # candidate offers vs my wants (they give what I want) + candidate wants vs my offers
    s1 = offers @ wants[target_i]
    s2 = wants @ offers[target_i]
    score = 0.6 * s1 + 0.4 * s2
    score[target_i] = -1.0
    order = np.argsort(-score)[:top_k]
    return [(int(i), float(score[i])) for i in order if score[i] > 0]


# ----------------------------------------------------------------- groq rerank
def _slim(p: dict) -> dict:
    return {
        "id": p["id"],
        "name": p.get("full_name"),
        "headline": p.get("headline"),
        "offers": p.get("offers") or [],
        "wants": p.get("wants") or [],
        "bio": (p.get("bio") or "")[:280],
    }


_SYS = (
    "You are xcty's matchmaking engine for a tech buildathon. You receive a USER and a shortlist of "
    "CANDIDATE attendees (already vector-filtered for complementarity). Rank the candidates by how "
    "valuable an introduction would be to the USER, considering what the USER wants vs what the candidate "
    "offers (and vice versa), shared interests, and deal potential. Return STRICT JSON: "
    '{"matches":[{"other_profile_id":"<id>","score":<0-100 int>,"rationale":"<1 concrete sentence, '
    'reference specifics>","suggested_action":{"type":"intro|service|transaction","label":"<short cta>",'
    '"amount_paise":<int, only for transaction>,"description":"<what the deal is, only for transaction>"}}]} '
    "Only include genuinely useful matches (score>=60). Order best first. amount_paise is rupees*100."
)


def _llm_rerank(target: dict, shortlist: list[dict]) -> list[dict]:
    payload = {"user": _slim(target), "candidates": [_slim(p) for p in shortlist]}
    resp = _groq.chat.completions.create(
        model=GROQ_MODEL,
        temperature=0.3,
        response_format={"type": "json_object"},
        messages=[{"role": "system", "content": _SYS}, {"role": "user", "content": json.dumps(payload)}],
    )
    data = json.loads(resp.choices[0].message.content or "{}")
    valid_ids = {p["id"] for p in shortlist}
    return [m for m in data.get("matches", []) if m.get("other_profile_id") in valid_ids]


# ----------------------------------------------------------------- public API
def match_profile(event_id: str, profile_id: str, members: list[dict] | None = None, store: bool = True) -> list[dict]:
    members = members if members is not None else fetch_members(event_id)
    if len(members) < 2:
        return []
    target = next((p for p in members if p["id"] == profile_id), None)
    if target is None:
        return []

    offers = _embed([_offer_text(p) for p in members])
    wants = _embed([_want_text(p) for p in members])
    ti = members.index(target)
    ranked = _rank(ti, offers, wants, TOP_K)
    shortlist = [members[i] for i, _ in ranked]
    if not shortlist:
        return []

    matches = _llm_rerank(target, shortlist)
    if store:
        store_matches(event_id, profile_id, matches)
    return matches


def run_event(event_id: str) -> dict:
    members = fetch_members(event_id)
    if len(members) < 2:
        return {"members": len(members), "matched": 0}
    offers = _embed([_offer_text(p) for p in members])
    wants = _embed([_want_text(p) for p in members])
    total = 0
    for ti, target in enumerate(members):
        ranked = _rank(ti, offers, wants, TOP_K)
        shortlist = [members[i] for i, _ in ranked]
        if not shortlist:
            continue
        matches = _llm_rerank(target, shortlist)
        store_matches(event_id, target["id"], matches)
        total += len(matches)
    return {"members": len(members), "matched": total}
