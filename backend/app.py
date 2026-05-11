import os
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS

# Load .env from this file's directory (works when cwd is not `backend/`)
load_dotenv(Path(__file__).resolve().parent / ".env")

from ai import bp as ai_bp  # noqa: E402

app = Flask(__name__)
app.register_blueprint(ai_bp)

origins = [
    o.strip()
    for o in os.getenv("FRONTEND_ORIGINS", "http://localhost:5173").split(",")
    if o.strip()
]
CORS(app, resources={r"/api/*": {"origins": origins}})


@app.get("/")
def index():
    return jsonify(
        {
            "service": "StudyVerse API",
            "status": "running",
            "endpoints": ["/api/health", "/api/supabase/health", "/api/ai/status"],
        }
    )


@app.get("/api/health")
def health():
    return jsonify({"ok": True, "service": "studyverse-api"})


@app.get("/api/supabase/health")
def supabase_health():
    url = os.getenv("SUPABASE_URL", "").strip()
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not url or not service_key:
        return (
            jsonify(
                {
                    "ok": False,
                    "configured": False,
                    "message": "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env",
                }
            ),
            503,
        )
    try:
        from supabase import create_client

        client = create_client(url, service_key)
        client.auth.admin.list_users(page=1, per_page=1)
        return jsonify({"ok": True, "configured": True})
    except Exception as e:
        return jsonify({"ok": False, "configured": True, "error": str(e)}), 503


if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    app.run(host="0.0.0.0", port=port, debug=os.getenv("FLASK_DEBUG") == "1")
