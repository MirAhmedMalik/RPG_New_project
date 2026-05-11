"""StudyVerse Phase 5: AI motivation & quiz via Groq or OpenAI (OpenAI-compatible HTTP API)."""

from __future__ import annotations

import json
import os
import re
import time
from collections import defaultdict

from flask import Blueprint, jsonify, request

bp = Blueprint("ai", __name__, url_prefix="/api/ai")

_GROQ_BASE = "https://api.groq.com/openai/v1"


def _effective_base_url() -> str:
    """Env override, else Groq when key looks like a Groq API key."""
    base = (os.getenv("OPENAI_BASE_URL") or "").strip()
    if base:
        return base
    key = (os.getenv("OPENAI_API_KEY") or "").strip()
    if key.startswith("gsk_"):
        return _GROQ_BASE
    return ""


def _default_model() -> str:
    if "groq.com" in _effective_base_url().lower():
        return "llama-3.3-70b-versatile"
    return "gpt-4o-mini"


def _llm_provider_label() -> str:
    if "groq.com" in _effective_base_url().lower():
        return "groq"
    return "openai"


@bp.get("/status")
def ai_status():
    key_ok = bool(os.getenv("OPENAI_API_KEY", "").strip())
    base = _effective_base_url() or None
    return jsonify(
        {
            "llm_configured": key_ok,
            "openai_configured": key_ok,
            "provider": _llm_provider_label(),
            "model": (os.getenv("AI_MODEL") or _default_model()).strip(),
            "llm_base_url": base,
        }
    )


# Simple in-memory rate limit (best-effort; use Redis in production).
_window_sec = 60
_max_per_window = 15
_hits: dict[str, list[float]] = defaultdict(list)


def _client_ip() -> str:
    forwarded = request.headers.get("X-Forwarded-For", "")
    if forwarded:
        return forwarded.split(",")[0].strip() or "unknown"
    return request.remote_addr or "unknown"


def _rate_ok(ip: str) -> bool:
    now = time.time()
    bucket = _hits[ip]
    bucket[:] = [t for t in bucket if now - t < _window_sec]
    if len(bucket) >= _max_per_window:
        return False
    bucket.append(now)
    return True


def _clip(s: str | None, n: int) -> str:
    if not s:
        return ""
    s = str(s).strip()
    return s[:n]


def _non_neg_int_from_body(body: dict, key: str) -> int | None:
    """Return a non-negative int if the key is present and numeric; None if absent."""
    if key not in body:
        return None
    v = body.get(key)
    if v is None or isinstance(v, bool):
        return None
    try:
        i = int(float(v))
        return i if i >= 0 else None
    except (TypeError, ValueError):
        return None


def _openai_client():
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY is not set")

    try:
        from openai import OpenAI
    except ImportError as e:
        raise RuntimeError("openai package not installed") from e

    base = _effective_base_url()
    if base:
        return OpenAI(api_key=api_key, base_url=base)
    return OpenAI(api_key=api_key)


def _openai_chat(messages: list[dict], *, json_mode: bool = False) -> str:
    client = _openai_client()
    model = (os.getenv("AI_MODEL") or _default_model()).strip()
    max_tokens = int(os.getenv("AI_MAX_TOKENS", "900"))
    kwargs: dict = {
        "model": model,
        "messages": messages,
        "max_tokens": max(100, min(max_tokens, 4096)),
        "temperature": float(os.getenv("AI_TEMPERATURE", "0.75")),
    }
    if json_mode:
        kwargs["response_format"] = {"type": "json_object"}

    resp = client.chat.completions.create(**kwargs)
    choice = resp.choices[0].message
    content = (choice.content or "").strip()
    if not content:
        raise RuntimeError("Empty AI response")
    return content


def _validate_quiz_payload(data: object, expected_n: int) -> bool:
    if not isinstance(data, dict):
        return False
    qs = data.get("questions")
    if not isinstance(qs, list) or len(qs) != expected_n:
        return False
    for q in qs:
        if not isinstance(q, dict):
            return False
        text = q.get("question")
        opts = q.get("options")
        ci_raw = q.get("correct_index")
        if not isinstance(text, str) or len(text.strip()) < 3:
            return False
        if not isinstance(opts, list) or len(opts) != 4:
            return False
        if not all(isinstance(o, str) and o.strip() for o in opts):
            return False
        try:
            ci = int(ci_raw)
        except (TypeError, ValueError):
            return False
        if ci < 0 or ci >= 4:
            return False
    return True


@bp.post("/motivate")
def motivate():
    ip = _client_ip()
    if not _rate_ok(ip):
        return jsonify({"error": "Too many requests. Try again in a minute."}), 429

    body = request.get_json(silent=True) or {}
    if not isinstance(body, dict):
        body = {}

    mood = _clip(body.get("mood"), 80) or "ready to focus"
    focus = _clip(body.get("focus_area"), 120)
    streak = _non_neg_int_from_body(body, "streak")
    xp = _non_neg_int_from_body(body, "xp_total")
    boss = _clip(body.get("boss_name"), 80)

    ctx_parts = [f"Mood / situation: {mood}."]
    if focus:
        ctx_parts.append(f"Study focus: {focus}.")
    if streak is not None:
        ctx_parts.append(f"Current streak (days): {streak}.")
    if xp is not None:
        ctx_parts.append(f"Total XP: {xp}.")
    if boss:
        ctx_parts.append(f"Current boss: {boss}.")
    context = " ".join(ctx_parts)

    system = (
        "You are StudyVerse, a supportive RPG-style study coach. "
        "Write 2–4 short sentences: energetic, kind, no guilt-tripping, no medical claims. "
        "No hashtags. Plain text only."
    )
    user_msg = f"Encourage this student.\n{context}"

    try:
        text = _openai_chat(
            [{"role": "system", "content": system}, {"role": "user", "content": user_msg}],
            json_mode=False,
        )
        text = re.sub(r"\s+", " ", text).strip()
        return jsonify({"message": text[:1200]})
    except RuntimeError as e:
        return jsonify({"error": str(e)}), 503
    except Exception as e:
        return jsonify({"error": str(e)[:500]}), 502


@bp.post("/quiz")
def quiz():
    ip = _client_ip()
    if not _rate_ok(ip):
        return jsonify({"error": "Too many requests. Try again in a minute."}), 429

    body = request.get_json(silent=True) or {}
    if not isinstance(body, dict):
        body = {}

    topic = _clip(body.get("topic"), 200)
    if len(topic) < 2:
        return jsonify({"error": "Topic is required (at least 2 characters)."}), 400

    try:
        n = int(body.get("num_questions", 5))
    except (TypeError, ValueError):
        n = 5
    n = max(3, min(n, 8))

    difficulty = _clip(body.get("difficulty"), 20) or "medium"
    if difficulty not in ("easy", "medium", "hard"):
        difficulty = "medium"

    system = (
        "You write study quizzes as strict JSON only. No markdown, no prose outside JSON.\n"
        'Schema: {"questions":[{"question":string,"options":[string,string,string,string],"correct_index":integer}]}\n'
        f"Rules: output exactly {n} questions in the array. Each question must have exactly 4 options. "
        "correct_index must be 0, 1, 2, or 3. Questions must be factual about the topic. "
        f"Difficulty: {difficulty}."
    )
    user_msg = json.dumps(
        {"topic": topic, "num_questions": n, "difficulty": difficulty},
        ensure_ascii=False,
    )

    try:
        raw = _openai_chat(
            [{"role": "system", "content": system}, {"role": "user", "content": user_msg}],
            json_mode=True,
        )
        data = json.loads(raw)
    except json.JSONDecodeError:
        return jsonify({"error": "AI returned invalid JSON."}), 502
    except RuntimeError as e:
        return jsonify({"error": str(e)}), 503
    except Exception as e:
        return jsonify({"error": str(e)[:500]}), 502

    if not _validate_quiz_payload(data, n):
        return jsonify({"error": "Quiz format validation failed. Try again."}), 502

    return jsonify({"topic": topic, "difficulty": difficulty, "questions": data["questions"]})
