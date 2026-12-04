"""
KODEX Studio — Flask Backend API (MySQL / MAMP edition)
================================================
• Connects to MAMP MySQL via DB_HOST / DB_PORT (8889) / DB_USER / DB_PASSWORD / DB_NAME
• Every endpoint reads/writes the real MySQL database
• Falls back gracefully if DB is unavailable (returns 503)
"""
import os
import json
import logging
import time
import subprocess
import tempfile
import re
from datetime import datetime, timezone, date, timedelta
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv
from decimal import Decimal
from werkzeug.security import generate_password_hash, check_password_hash

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"), override=True)


from flask.json.provider import DefaultJSONProvider

class CustomJSONProvider(DefaultJSONProvider):
    def default(self, o):
        if isinstance(o, Decimal):
            return float(o)
        return super().default(o)

# ─── Logging ───────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("KODEX.api")

app = Flask(__name__, static_folder='assets', template_folder='pages')
app.json_provider_class = CustomJSONProvider
app.json = CustomJSONProvider(app)

app.secret_key = os.environ.get("SESSION_SECRET") or "dev-fallback-secret-change-me-2026"

CORS(app, resources={r"/api/*": {"origins": "*", "methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], "allow_headers": ["Content-Type", "Authorization"]}})

# ─── Serve Frontend ────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

@app.route("/favicon.ico")
def favicon():
    icon_path = os.path.join(BASE_DIR, "assets", "images", "favicon.ico")
    if os.path.isfile(icon_path):
        return send_from_directory(os.path.join(BASE_DIR, "assets", "images"), "favicon.ico")
    return "", 204

@app.route("/")
def serve_index():
    return send_from_directory(BASE_DIR, "index.html")

@app.route("/<path:path>")
def serve_static(path):
    # Check if it's a page in /pages
    pages_dir = os.path.join(BASE_DIR, "pages")
    if os.path.isfile(os.path.join(pages_dir, path)):
        return send_from_directory(pages_dir, path)

    # Check if it's an asset in /assets
    assets_dir = os.path.join(BASE_DIR, "assets")
    if os.path.isfile(os.path.join(assets_dir, path)):
        return send_from_directory(assets_dir, path)

    # Check root level files (CSS, images, etc.)
    if os.path.isfile(os.path.join(BASE_DIR, path)):
        return send_from_directory(BASE_DIR, path)

    return "File not found", 404

# ─── Database bootstrap ────────────────────────────────────────────────────────
DB_AVAILABLE = False

def _boot_db():
    global DB_AVAILABLE
    try:
        from database.db import init_db
        DB_AVAILABLE = init_db()
    except Exception as exc:
        logger.error(f"DB boot failed: {exc}")
        DB_AVAILABLE = False

_boot_db()

def _migrate_db():
    if not DB_AVAILABLE:
        return
    extra_cols = [
        ("phone",    "VARCHAR(30)  DEFAULT NULL"),
        ("location", "VARCHAR(100) DEFAULT NULL"),
        ("website",  "VARCHAR(255) DEFAULT NULL"),
        ("github",   "VARCHAR(100) DEFAULT NULL"),
        ("linkedin", "VARCHAR(100) DEFAULT NULL"),
        ("company",  "VARCHAR(100) DEFAULT NULL"),
    ]
    for col_name, col_def in extra_cols:
        try:
            from database.db import execute_query
            # Check if column exists first
            rows = execute_query(
                "SELECT COUNT(*) AS cnt FROM information_schema.COLUMNS "
                "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = %s",
                (col_name,)
            )
            if rows and rows[0]["cnt"] == 0:
                _execute_no_return(f"ALTER TABLE users ADD COLUMN {col_name} {col_def}")
                logger.info(f"Added column 'users.{col_name}'")
        except Exception as exc:
            logger.warning(f"Migration: could not add column '{col_name}': {exc}")

_migrate_db()


# ─── Lazy AI imports ───────────────────────────────────────────────────────────
def _get_analyzer():
    from ai.llama_analyzer import analyze_code, check_similarity
    return analyze_code, check_similarity

def _get_executor():
    from ai.code_executor import execute_code
    return execute_code

def _get_codesearch():
    from ai.codesearch_loader import find_similar, dataset_info, load_dataset
    return find_similar, dataset_info, load_dataset

# ─── Helpers ───────────────────────────────────────────────────────────────────
def _now_iso():
    return datetime.now(timezone.utc).isoformat()

def _ok(data: dict, status: int = 200):
    return jsonify({"status": "ok", **data}), status

def _err(message: str, status: int = 400):
    return jsonify({"status": "error", "message": message}), status

def _db_err():
    return _err(
        "Database is unavailable. Check MySQL DB_HOST/DB_NAME configuration.",
        503,
    )

def _execute_no_return(sql, args=None):
    from database.db import execute_no_return
    return execute_no_return(sql, args)

_exec_no_return = _execute_no_return

def _fail(message, status=400):
    return _err(message, status)

def _db():
    from database.db import get_db
    return get_db()

def _query(sql, args=None):
    from database.db import query
    return query(sql, args)

def _query_one(sql, args=None):
    rows = _query(sql, args)
    return rows[0] if rows else None

def _execute(sql, args=None):
    from database.db import execute
    return execute(sql, args)

# ═══════════════════════════════════════════════════════════════════════════════
# HEALTH CHECK
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/health", methods=["GET"])
def health():
    # Quick AI Server check (llama.cpp on port 8080) — socket-based for reliability
    import socket
    ollama_status = "offline"
    try:
        with socket.create_connection(("127.0.0.1", 8080), timeout=2):
            ollama_status = "online"
    except Exception:
        ollama_status = "offline"

    # CodeSearchNet dataset status
    try:
        _, cs_info, _ = _get_codesearch()
        info = cs_info()
        codesearch_status = {
            "available": info.get("available", False),
            "loaded": info.get("loaded", False),
            "size": info.get("size", 0),
        }
    except Exception:
        codesearch_status = {"available": False, "loaded": False, "size": 0}

    # Jedi availability check
    try:
        import jedi  # noqa: F401
        jedi_available = True
    except ImportError:
        jedi_available = False

    # Ruff availability check
    try:
        result = subprocess.run(["ruff", "--version"], capture_output=True, timeout=3)
        ruff_available = result.returncode == 0
    except Exception:
        ruff_available = False

    return _ok({
        "message": "KODEX Studio API is online",
        "version": "3.1.0-smart-editor",
        "database": "connected" if DB_AVAILABLE else "offline",
        "ai_engine": "Llama via Ollama",
        "ollama": ollama_status,
        "codesearch": codesearch_status,
        "jedi": "available" if jedi_available else "install with: pip install jedi",
        "ruff": "available" if ruff_available else "install with: pip install ruff",
        "timestamp": _now_iso(),
    })

# ═══════════════════════════════════════════════════════════════════════════════
# AUTH — /api/auth/login | /api/auth/register
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/auth/login", methods=["POST"])
def login():
    if not DB_AVAILABLE:
        return _db_err()

    body = request.get_json(silent=True) or {}
    email = body.get("email", "").strip()
    password = body.get("password", "")

    if not email or not password:
        return _err("Email and password are required.")

    rows = _query(
        "SELECT id, full_name, username, email, password, role, points, bio, avatar_url "
        "FROM users WHERE email = %s LIMIT 1",
        (email,)
    )
    if not rows:
        return _err("Invalid email or password.", 401)

    user = rows[0]
    stored_pw = user["password"]

    # Support both hashed passwords (new users) and plain-text (legacy users)
    password_valid = False
    if stored_pw.startswith("pbkdf2:"):
        # Hashed password — use werkzeug check
        password_valid = check_password_hash(stored_pw, password)
    else:
        # Plain-text legacy password — direct comparison
        password_valid = (stored_pw == password)

    if not password_valid:
        return _err("Invalid email or password.", 401)

    # Remove password from response
    user.pop("password", None)

    # Note: in production replace dummy token with JWT (Flask-JWT-Extended)
    return _ok({
        "user": user,
        "token": f"token_{user['username']}_{int(time.time())}",
    })

@app.route("/api/auth/register", methods=["POST"])
def register():
    if not DB_AVAILABLE:
        return _db_err()

    body = request.get_json(silent=True) or {}
    email = body.get("email", "").strip()
    username = body.get("username", "").strip()
    password = body.get("password", "")
    name = body.get("name", username).strip()
    # Role is always 'student' — instructors are added by admin only
    role = "student"

    if not email or not username or not password:
        return _err("Email, username and password are required.")

    if len(password) < 8:
        return _err("Password must be at least 8 characters.")

    # Check duplicate
    existing = _query(
        "SELECT id FROM users WHERE email = %s OR username = %s LIMIT 1",
        (email, username),
    )
    if existing:
        return _err("Email or username already registered.")

    # Hash password securely
    hashed_pw = generate_password_hash(password, method='pbkdf2:sha256:600000')

    uid = _execute(
        "INSERT INTO users (full_name, username, email, password, role, points) "
        "VALUES (%s, %s, %s, %s, %s, 0)",
        (name, username, email, hashed_pw, role),
    )

    user = {
        "id": uid,
        "full_name": name,
        "username": username,
        "email": email,
        "role": role,
        "points": 0,
    }

    return _ok({"user": user, "token": f"token_{username}_{int(time.time())}"}, 201)

@app.route("/api/auth/forgot-password", methods=["POST"])
def forgot_password():
    if not DB_AVAILABLE:
        return _db_err()
    body = request.get_json(silent=True) or {}
    email = body.get("email", "").strip().lower()
    if not email:
        return _err("Email is required.")
    user = _query_one("SELECT id, username, full_name FROM users WHERE LOWER(email)=%s LIMIT 1", (email,))
    if not user:
        return _err("No account found with that email address.")
    return _ok({"message": "If that email is registered, a reset link has been sent."})

# ═══════════════════════════════════════════════════════════════════════════════
# PROFILE — /api/profile
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/profile", methods=["GET"])
def get_profile():
    username = request.args.get("user")
    if not username:
        return _err("User query parameter is required.")
        
    if not DB_AVAILABLE:
        return _err("Database offline.", 503)

    rows = _query("SELECT * FROM users WHERE username = %s LIMIT 1", (username,))
    if not rows:
        return _err("User not found.", 404)
        
    user = rows[0]
    uid = user["id"]
    user["name"] = user.get("full_name", user.get("username", ""))
    
    if "password" in user:
        del user["password"]

    if user.get("created_at"):
        user["created_at"] = str(user["created_at"])
    
    # Calculate rank
    rank_row = _query("SELECT COUNT(*) AS cnt FROM users WHERE points > %s", (user["points"],))
    rank = rank_row[0]["cnt"] + 1
    
    # Calculate extra stats
    try:
        solved = _query("SELECT COUNT(*) AS cnt FROM submissions WHERE user_id = %s AND status = 'accepted'", (uid,))[0]["cnt"]
        enrolled = _query("SELECT COUNT(*) AS cnt FROM enrollments WHERE user_id = %s", (uid,))[0]["cnt"]
    except Exception:
        solved = 0
        enrolled = 0

    # Recent activity (last 5 submissions)
    recent_activity = []
    try:
        recent_subs = _query(
            "SELECT s.id, c.title AS challenge_name, s.language, s.status, s.submitted_at "
            "FROM submissions s JOIN challenges c ON c.id = s.challenge_id "
            "WHERE s.user_id = %s ORDER BY s.submitted_at DESC LIMIT 5",
            (uid,),
        )
        for s in recent_subs:
            if s.get("submitted_at"):
                s["submitted_at"] = str(s["submitted_at"])
            recent_activity.append(s)
    except Exception:
        pass

    # Language stats from submissions
    lang_stats = []
    try:
        total_subs_row = _query("SELECT COUNT(*) AS cnt FROM submissions WHERE user_id = %s", (uid,))
        total_subs = total_subs_row[0]["cnt"] if total_subs_row else 0
        if total_subs > 0:
            lang_rows = _query(
                "SELECT language, COUNT(*) AS cnt FROM submissions WHERE user_id = %s GROUP BY language ORDER BY cnt DESC LIMIT 6",
                (uid,),
            )
            for lr in lang_rows:
                pct = round((lr["cnt"] / total_subs) * 100)
                lang_stats.append({"language": lr["language"], "count": lr["cnt"], "percent": pct})
    except Exception:
        pass
    
    user["rank"] = rank
    user["challenges_solved"] = solved
    user["courses_enrolled"] = enrolled
    user["recent_activity"] = recent_activity
    user["lang_stats"] = lang_stats
    
    return _ok({"profile": user})

@app.route("/api/profile", methods=["PUT"])
def update_profile():
    body = request.get_json(silent=True) or {}
    username = body.get("username")
    
    if not username:
        return _err("Username is required.")
        
    if not DB_AVAILABLE:
        return _err("Database offline.", 503)
        
    name     = (body.get("name", "") or body.get("full_name", "")).strip()
    email    = body.get("email", "").strip()
    bio      = body.get("bio",      "").strip()
    phone    = body.get("phone",    "").strip()
    location = body.get("location", "").strip()
    website  = body.get("website",  "").strip()
    github   = body.get("github",   "").strip()
    linkedin = body.get("linkedin", "").strip()
    company  = body.get("company",  "").strip()

    try:
        # Build SET clause dynamically based on available columns
        fields = {"full_name": name, "bio": bio}
        if email:
            fields["email"] = email

        # Check which optional columns exist
        optional_cols = {
            "phone": phone or None,
            "location": location or None,
            "website": website or None,
            "github": github or None,
            "linkedin": linkedin or None,
            "company": company or None,
        }
        try:
            existing = _query(
                "SELECT COLUMN_NAME FROM information_schema.COLUMNS "
                "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' "
                "AND COLUMN_NAME IN ('phone','location','website','github','linkedin','company')"
            )
            existing_names = set(r["COLUMN_NAME"] for r in existing) if existing else set()
            for col, val in optional_cols.items():
                if col in existing_names:
                    fields[col] = val
        except Exception:
            # If we can't check, try all columns (will fail gracefully)
            fields.update(optional_cols)

        set_clause = ", ".join(f"{k}=%s" for k in fields)
        values = list(fields.values()) + [username]

        _execute(
            f"UPDATE users SET {set_clause} WHERE username=%s",
            tuple(values)
        )
        return _ok({"message": "Profile updated successfully."})
    except Exception as exc:
        return _err(str(exc), 500)

@app.route("/api/profile/delete", methods=["DELETE"])
def delete_account():
    if not DB_AVAILABLE:
        return _db_err()
    body = request.get_json(silent=True) or {}
    username = body.get("username", "").strip()
    if not username:
        return _err("Username is required.")
    user = _query_one("SELECT id, role FROM users WHERE username=%s LIMIT 1", (username,))
    if not user:
        return _err("User not found.", 404)
    if user["role"] == "admin":
        admin_count = _query_one("SELECT COUNT(*) as cnt FROM users WHERE role='admin'")["cnt"]
        if admin_count <= 1:
            return _err("Cannot delete the last admin account.")
    uid = user["id"]
    _execute_no_return("DELETE FROM notifications WHERE user_id=%s", (uid,))
    _execute_no_return("DELETE FROM submissions WHERE user_id=%s", (uid,))
    _execute_no_return("DELETE FROM enrollments WHERE user_id=%s", (uid,))
    _execute_no_return("DELETE FROM user_progress WHERE user_id=%s", (uid,))
    _execute_no_return("DELETE FROM users WHERE id=%s", (uid,))
    return _ok({"message": "Account deleted successfully."})

# ═══════════════════════════════════════════════════════════════════════════════
# DASHBOARD — /api/dashboard
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/dashboard", methods=["GET"])
def dashboard():
    username = request.args.get("user")
    if not username:
        return _err("User query parameter is required.")
    if not DB_AVAILABLE:
        return _db_err()

    # Get user info
    users = _query("SELECT id, points FROM users WHERE username = %s LIMIT 1", (username,))
    if not users:
        return _err("User not found.", 404)

    user = users[0]
    uid = user["id"]

    challenges_solved = _query(
        "SELECT COUNT(*) AS cnt FROM submissions "
        "WHERE user_id = %s AND status = 'accepted'", (uid,)
    )[0]["cnt"]

    courses_enrolled = _query(
        "SELECT COUNT(*) AS cnt FROM enrollments WHERE user_id = %s", (uid,)
    )[0]["cnt"]

    # Rank = number of users with more points + 1
    rank_row = _query(
        "SELECT COUNT(*) AS cnt FROM users WHERE points > %s", (user["points"],)
    )
    rank = rank_row[0]["cnt"] + 1

    recent_subs = _query(
        "SELECT s.id, c.title AS challenge_name, s.language, s.status, s.submitted_at "
        "FROM submissions s JOIN challenges c ON c.id = s.challenge_id "
        "WHERE s.user_id = %s ORDER BY s.submitted_at DESC LIMIT 5",
        (uid,),
    )

    for s in recent_subs:
        if s.get("submitted_at"):
            s["submitted_at"] = str(s["submitted_at"])

    return _ok({
        "stats": {
            "challenges_solved": challenges_solved,
            "hours_coded": 124,
            "courses_enrolled": courses_enrolled,
            "rank": rank,
            "points": user["points"],
        },
        "recent_submissions": recent_subs,
        "activity_streak": 7,
    })

# ═══════════════════════════════════════════════════════════════════════════════
# CHALLENGES — /api/challenges
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/challenges", methods=["GET"])
def get_challenges():
    if not DB_AVAILABLE:
        return _ok({"challenges": [], "total": 0})

    difficulty = request.args.get("difficulty")
    category = request.args.get("category")

    sql = "SELECT * FROM challenges WHERE 1=1"
    args = []
    if difficulty:
        sql += " AND difficulty = %s"
        args.append(difficulty)
    if category:
        sql += " AND category = %s"
        args.append(category)

    sql += " ORDER BY id ASC"
    data = _query(sql, args)

    for row in data:
        if row.get("created_at"):
            row["created_at"] = str(row["created_at"])

    return _ok({"challenges": data, "total": len(data)})

@app.route("/api/challenges/<int:challenge_id>", methods=["GET"])
def get_challenge(challenge_id):
    if not DB_AVAILABLE:
        return _db_err()

    rows = _query("SELECT * FROM challenges WHERE id = %s LIMIT 1", (challenge_id,))
    if not rows:
        return _err("Challenge not found.", 404)

    ch = rows[0]
    if ch.get("created_at"):
        ch["created_at"] = str(ch["created_at"])

    return _ok({"challenge": ch})

@app.route("/api/challenges", methods=["POST"])
def create_challenge():
    if not DB_AVAILABLE:
        return _db_err()

    body = request.get_json(silent=True) or {}
    title       = body.get("title", "").strip()
    description = body.get("description", "").strip()
    difficulty  = body.get("difficulty", "easy").lower()
    category    = body.get("category", "General").strip()
    starter_code = body.get("starter_code", "").strip()
    points      = int(body.get("points", 10) or 10)

    if not title or not description:
        return _err("Title and description are required.")

    if difficulty not in ("easy", "medium", "hard", "expert"):
        difficulty = "easy"

    ch_id = _execute(
        "INSERT INTO challenges (title, description, difficulty, category, starter_code, points) "
        "VALUES (%s, %s, %s, %s, %s, %s)",
        (title, description, difficulty, category, starter_code or None, points),
    )

    # ── Send notifications to all students and admins ──
    try:
        notif_title = f"New Challenge: {title}"
        notif_msg = f"A new {difficulty} challenge '{title}' ({points} pts) has been added in {category}. Go solve it!"
        recipients = _query(
            "SELECT id FROM users WHERE role IN ('student', 'admin')"
        )
        for u in recipients:
            _execute(
                "INSERT INTO notifications (user_id, type, title, message) VALUES (%s, %s, %s, %s)",
                (u["id"], "info", notif_title, notif_msg),
            )
    except Exception as exc:
        logger.warning(f"Could not send challenge notifications: {exc}")

    return _ok({"challenge_id": ch_id, "message": "Challenge created successfully."}, 201)

# ═══════════════════════════════════════════════════════════════════════════════
# SUBMISSIONS — /api/submissions
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/submissions", methods=["POST"])
def create_submission():
    body = request.get_json(silent=True) or {}
    code = body.get("code", "").strip()
    language = body.get("language", "python").lower()
    username = body.get("username")
    challenge_id = body.get("challenge_id")
    challenge_name = body.get("challenge_name", "General")
    output_text = body.get("output", "").strip()
    stdin = body.get("stdin", "") or ""

    if not code:
        return _err("'code' is required.")

    execute_code = _get_executor()
    exec_result = execute_code(code, language, stdin)

    analyze_code, _ = _get_analyzer()
    ai_result = analyze_code(code, language)

    status = "accepted" if exec_result.get("success") else "runtime_error"
    captured_output = output_text or exec_result.get("stdout", "")

    sub_id = None
    awarded_points = 0
    if DB_AVAILABLE and challenge_id:
        try:
            users = _query("SELECT id FROM users WHERE username = %s LIMIT 1", (username,))
            uid = users[0]["id"] if users else 1
            exec_ms = int((exec_result.get("execution_time", 0) or 0) * 1000)

            sub_id = _execute(
                "INSERT INTO submissions (user_id, challenge_id, code, language, "
                "status, execution_time_ms, output, review_status) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
                (uid, int(challenge_id), code, language, status, exec_ms,
                 captured_output, "pending_review" if status == "accepted" else None),
            )

        except Exception as exc:
            logger.warning(f"Could not persist submission: {exc}")

    return _ok({
        "submission": {
            "id": sub_id,
            "username": username,
            "challenge_id": challenge_id,
            "challenge_name": challenge_name,
            "language": language,
            "status": status,
            "execution": exec_result,
            "ai_analysis": ai_result,
            "awarded_points": awarded_points,
            "submitted_at": _now_iso(),
        }
    }, 201)


# ── Submit challenge result for teacher review ──
@app.route("/api/submissions/submit-challenge", methods=["POST"])
def submit_challenge_for_review():
    """Student submits challenge result → notification to teacher & admin."""
    if not DB_AVAILABLE:
        return _db_err()

    body = request.get_json(silent=True) or {}
    username = body.get("username", "").strip()
    challenge_id = body.get("challenge_id")
    code = body.get("code", "").strip()
    language = body.get("language", "python")
    output_text = body.get("output", "").strip()

    if not username or not challenge_id or not code:
        return _err("username, challenge_id, and code are required.")

    users = _query("SELECT id FROM users WHERE username = %s LIMIT 1", (username,))
    if not users:
        return _err("User not found.", 404)
    uid = users[0]["id"]

    ch = _query_one("SELECT id, title, points, difficulty FROM challenges WHERE id = %s", (int(challenge_id),))
    if not ch:
        return _err("Challenge not found.", 404)

    # Determine the student's current level
    solved_count = _query_one(
        "SELECT COUNT(DISTINCT challenge_id) AS cnt FROM submissions "
        "WHERE user_id = %s AND review_status = 'approved'",
        (uid,)
    )["cnt"]
    current_level = solved_count + 1

    # Save the submission
    sub_id = _execute(
        "INSERT INTO submissions (user_id, challenge_id, code, language, status, "
        "output, review_status) VALUES (%s, %s, %s, %s, 'accepted', %s, 'pending_review')",
        (uid, int(challenge_id), code, language, output_text),
    )

    # Notify all instructors and admins
    notif_title = f"Challenge Submission: {ch['title']}"
    notif_msg = f"Student @{username} submitted a solution for '{ch['title']}' (Level {current_level}). Please review it."
    reviewers = _query("SELECT id FROM users WHERE role IN ('instructor', 'admin')")
    for r in reviewers:
        _execute(
            "INSERT INTO notifications (user_id, type, title, message) VALUES (%s, %s, %s, %s)",
            (r["id"], "info", notif_title, notif_msg),
        )

    return _ok({
        "submission_id": sub_id,
        "level": current_level,
        "challenge_points": ch["points"],
        "message": "Submission sent for review.",
    }, 201)


# ── Teacher reviews a submission ──
@app.route("/api/submissions/<int:submission_id>/review", methods=["POST"])
def review_submission(submission_id):
    """Teacher approves or rejects a submission."""
    if not DB_AVAILABLE:
        return _db_err()

    body = request.get_json(silent=True) or {}
    reviewer_username = body.get("reviewer_username", "").strip()
    action = body.get("action", "").lower()  # 'approve' or 'reject'
    notes = body.get("notes", "").strip()

    if action not in ("approve", "reject"):
        return _err("Action must be 'approve' or 'reject'.")

    reviewer = _query_one("SELECT id, role FROM users WHERE username = %s", (reviewer_username,))
    if not reviewer or reviewer["role"] not in ("instructor", "admin"):
        return _err("Only instructors or admins can review submissions.", 403)

    sub = _query_one(
        "SELECT s.*, c.title AS challenge_title, c.points AS challenge_points, u.username AS student_username "
        "FROM submissions s JOIN challenges c ON c.id = s.challenge_id "
        "JOIN users u ON u.id = s.user_id WHERE s.id = %s",
        (submission_id,)
    )
    if not sub:
        return _err("Submission not found.", 404)

    awarded_points = 0
    new_status = "approved" if action == "approve" else "rejected"

    if action == "approve":
        # Check if already approved for this challenge to avoid double points
        already = _query_one(
            "SELECT id FROM submissions WHERE user_id = %s AND challenge_id = %s AND review_status = 'approved' AND id != %s LIMIT 1",
            (sub["user_id"], sub["challenge_id"], submission_id)
        )
        if not already:
            awarded_points = sub["challenge_points"] or 10
            _execute_no_return(
                "UPDATE users SET points = points + %s WHERE id = %s",
                (awarded_points, sub["user_id"])
            )

    _execute_no_return(
        "UPDATE submissions SET review_status = %s, reviewed_by = %s, "
        "reviewed_at = NOW(), reviewer_notes = %s, points_awarded = %s WHERE id = %s",
        (new_status, reviewer["id"], notes, awarded_points, submission_id)
    )

    # Notify the student
    if action == "approve":
        notif_msg = f"Your submission for '{sub['challenge_title']}' was approved! You earned {awarded_points} points."
    else:
        notif_msg = f"Your submission for '{sub['challenge_title']}' was not approved. {notes or 'Please try again.'}"

    _execute(
        "INSERT INTO notifications (user_id, type, title, message) VALUES (%s, %s, %s, %s)",
        (sub["user_id"], "info", f"Submission {'Approved' if action == 'approve' else 'Rejected'}", notif_msg),
    )

    # Check if student completed ALL challenges → generate certificate
    if action == "approve":
        _check_and_generate_certificate(sub["user_id"])

    return _ok({
        "message": f"Submission {new_status}.",
        "awarded_points": awarded_points,
    })


def _check_and_generate_certificate(user_id):
    """Check if user completed all challenges and generate certificate."""
    try:
        total_challenges = _query_one("SELECT COUNT(*) AS cnt FROM challenges")["cnt"]
        if total_challenges == 0:
            return
        solved = _query_one(
            "SELECT COUNT(DISTINCT challenge_id) AS cnt FROM submissions "
            "WHERE user_id = %s AND review_status = 'approved'",
            (user_id,)
        )["cnt"]
        if solved >= total_challenges:
            # Check if certificate already exists
            existing = _query_one(
                "SELECT id FROM certificates WHERE user_id = %s", (user_id,)
            )
            if not existing:
                total_pts = _query_one("SELECT points FROM users WHERE id = %s", (user_id,))["points"]
                _execute(
                    "INSERT INTO certificates (user_id, total_challenges, total_points) VALUES (%s, %s, %s)",
                    (user_id, total_challenges, total_pts),
                )
                # Notify student about certificate
                _execute(
                    "INSERT INTO notifications (user_id, type, title, message) VALUES (%s, %s, %s, %s)",
                    (user_id, "success", "🎓 Certificate Earned!",
                     f"Congratulations! You completed all {total_challenges} challenges and earned your certificate!"),
                )
    except Exception as exc:
        logger.warning(f"Certificate check failed: {exc}")

@app.route("/api/admin/grant_certificate", methods=["POST"])
def admin_grant_certificate():
    if not DB_AVAILABLE: return _db_err()
    body = request.get_json(silent=True) or {}
    username = body.get("username", "").strip()
    user = _query_one("SELECT id, points FROM users WHERE username=%s LIMIT 1", (username,))
    if not user: return _err("User not found", 404)
    total_challenges = _query_one("SELECT COUNT(*) AS cnt FROM challenges")["cnt"]
    existing = _query_one("SELECT id FROM certificates WHERE user_id=%s", (user["id"],))
    if not existing:
        _execute(
            "INSERT INTO certificates (user_id, total_challenges, total_points) VALUES (%s, %s, %s)",
            (user["id"], total_challenges, user["points"]),
        )
        _execute(
            "INSERT INTO notifications (user_id, type, title, message) VALUES (%s, %s, %s, %s)",
            (user["id"], "success", "🎓 Certificate Granted!", "An instructor has manually granted you a Certificate of Excellence!"),
        )
    return _ok({"message": "Certificate granted successfully."})

@app.route("/api/submissions", methods=["GET"])
def get_submissions():
    if not DB_AVAILABLE:
        return _ok({"submissions": [], "total": 0})

    username = request.args.get("user")
    if username:
        rows = _query(
            "SELECT s.id, s.challenge_id, s.language, s.status, s.execution_time_ms, "
            "s.submitted_at, s.output, s.review_status, s.points_awarded, s.reviewer_notes, "
            "c.title AS challenge_name, c.difficulty, c.points AS challenge_points, u.username "
            "FROM submissions s "
            "JOIN challenges c ON c.id = s.challenge_id "
            "JOIN users u ON u.id = s.user_id "
            "WHERE u.username = %s ORDER BY s.submitted_at DESC",
            (username,),
        )
    else:
        rows = _query(
            "SELECT s.id, s.challenge_id, s.language, s.status, s.execution_time_ms, "
            "s.submitted_at, s.output, s.review_status, s.points_awarded, s.reviewer_notes, "
            "c.title AS challenge_name, c.difficulty, c.points AS challenge_points, u.username "
            "FROM submissions s "
            "JOIN challenges c ON c.id = s.challenge_id "
            "JOIN users u ON u.id = s.user_id "
            "ORDER BY s.submitted_at DESC LIMIT 100"
        )

    for r in rows:
        if r.get("submitted_at"):
            r["submitted_at"] = str(r["submitted_at"])

    return _ok({"submissions": rows, "total": len(rows)})

@app.route("/api/submissions/<int:submission_id>", methods=["GET"])
def get_submission(submission_id):
    if not DB_AVAILABLE:
        return _db_err()

    rows = _query(
        "SELECT s.*, c.title AS challenge_name, u.username "
        "FROM submissions s "
        "JOIN challenges c ON c.id = s.challenge_id "
        "JOIN users u ON u.id = s.user_id "
        "WHERE s.id = %s",
        (submission_id,),
    )
    if not rows:
        return _err("Submission not found.", 404)

    s = rows[0]
    if s.get("submitted_at"):
        s["submitted_at"] = str(s["submitted_at"])

    return _ok({"submission": s})

# ═══════════════════════════════════════════════════════════════════════════════
# COURSES — /api/courses
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/courses", methods=["GET"])
def get_courses():
    if not DB_AVAILABLE:
        return _ok({"courses": [], "total": 0})

    level = request.args.get("level")
    category = request.args.get("category")

    sql = ("SELECT c.*, u.full_name AS instructor_name, "
           "(SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS real_students_count "
           "FROM courses c JOIN users u ON u.id = c.instructor_id WHERE 1=1")
    args = []
    if level:
        sql += " AND c.level = %s"
        args.append(level)
    if category:
        sql += " AND c.category = %s"
        args.append(category)

    sql += " ORDER BY c.id ASC"
    data = _query(sql, args)

    for row in data:
        # Use real enrollment count instead of static students_count
        row["students_count"] = row.pop("real_students_count", row.get("students_count", 0))
        if row.get("created_at"):
            row["created_at"] = str(row["created_at"])

    return _ok({"courses": data, "total": len(data)})

@app.route("/api/courses/<int:course_id>", methods=["GET"])
def get_course(course_id):
    if not DB_AVAILABLE:
        return _db_err()

    rows = _query(
        "SELECT c.*, u.full_name AS instructor_name, "
        "(SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS real_students_count "
        "FROM courses c JOIN users u ON u.id = c.instructor_id "
        "WHERE c.id = %s LIMIT 1",
        (course_id,),
    )
    if not rows:
        return _err("Course not found.", 404)

    course = rows[0]
    course["students_count"] = course.pop("real_students_count", course.get("students_count", 0))
    if course.get("created_at"):
        course["created_at"] = str(course["created_at"])

    modules = _query(
        "SELECT * FROM modules WHERE course_id = %s ORDER BY order_index",
        (course_id,),
    )
    for mod in modules:
        if mod.get("created_at"):
            mod["created_at"] = str(mod["created_at"])
        mod["lessons"] = _query(
            "SELECT * FROM lessons WHERE module_id = %s ORDER BY order_index",
            (mod["id"],),
        )
        for les in mod["lessons"]:
            if les.get("created_at"):
                les["created_at"] = str(les["created_at"])

    course["modules"] = modules
    return _ok({"course": course})

@app.route("/api/courses", methods=["POST"])
def create_course():
    if not DB_AVAILABLE:
        return _db_err()

    try:
        body = request.get_json(silent=True) or {}
        title          = body.get("title", "").strip()
        description    = body.get("description", "").strip()
        level          = body.get("level", "beginner").lower()
        category       = body.get("category", "General").strip()
        thumbnail_url  = body.get("thumbnail_url", "").strip() or None
        price          = float(body.get("price", 0) or 0)
        duration_hours = float(body.get("duration_hours", 0) or 0)
        username       = body.get("username", "").strip()

        if not title or not description:
            return _err("Title and description are required.")

        if level not in ("beginner", "intermediate", "advanced"):
            level = "beginner"

        instructor_id = 2
        if username:
            users = _query("SELECT id FROM users WHERE username = %s LIMIT 1", (username,))
            if users:
                instructor_id = users[0]["id"]

        course_id = _execute(
            "INSERT INTO courses (title, description, level, category, instructor_id, "
            "thumbnail_url, price, duration_hours) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
            (title, description, level, category, instructor_id, thumbnail_url, price, duration_hours),
        )

        return _ok({"course_id": course_id, "message": "Course created successfully."}, 201)
    except Exception as e:
        logger.error(f"Error creating course: {e}", exc_info=True)
        return _err(f"Server error: {str(e)}", 500)

# ── Modules ───────────────────────────────────────────────────────────────────
@app.route("/api/courses/<int:course_id>/modules", methods=["POST"])
def create_module(course_id):
    if not DB_AVAILABLE:
        return _db_err()

    body = request.get_json(silent=True) or {}
    title = body.get("title", "").strip()
    if not title:
        return _err("Module title is required.")

    existing = _query(
        "SELECT COALESCE(MAX(order_index), -1) AS max_order FROM modules WHERE course_id = %s",
        (course_id,),
    )
    next_order = (existing[0]["max_order"] + 1) if existing else 0

    module_id = _execute(
        "INSERT INTO modules (course_id, title, order_index) VALUES (%s, %s, %s)",
        (course_id, title, next_order),
    )
    return _ok({"module_id": module_id, "message": "Module created successfully."}, 201)


@app.route("/api/modules/<int:module_id>/lessons", methods=["POST"])
def create_lesson(module_id):
    if not DB_AVAILABLE:
        return _db_err()

    body = request.get_json(silent=True) or {}
    title            = body.get("title", "").strip()
    content          = body.get("content", "").strip() or None
    video_url        = body.get("video_url", "").strip() or None
    duration_minutes = int(body.get("duration_minutes", 0) or 0)
    lesson_type      = body.get("type", "video").lower()

    if not title:
        return _err("Lesson title is required.")

    if lesson_type not in ("video", "article", "quiz", "coding"):
        lesson_type = "video"

    existing = _query(
        "SELECT COALESCE(MAX(order_index), -1) AS max_order FROM lessons WHERE module_id = %s",
        (module_id,),
    )
    next_order = (existing[0]["max_order"] + 1) if existing else 0

    lesson_id = _execute(
        "INSERT INTO lessons (module_id, title, content, video_url, duration_minutes, order_index, type) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s)",
        (module_id, title, content, video_url, duration_minutes, next_order, lesson_type),
    )
    return _ok({"lesson_id": lesson_id, "message": "Lesson created successfully."}, 201)


# ── Enrollment ────────────────────────────────────────────────────────────────
@app.route("/api/courses/<int:course_id>/enroll", methods=["POST"])
def enroll(course_id):
    if not DB_AVAILABLE:
        return _db_err()

    body = request.get_json(silent=True) or {}
    username = body.get("username")

    users = _query("SELECT id FROM users WHERE username = %s LIMIT 1", (username,))
    if not users:
        return _err("User not found.", 404)

    uid = users[0]["id"]

    existing = _query(
        "SELECT id FROM enrollments WHERE user_id = %s AND course_id = %s LIMIT 1",
        (uid, course_id),
    )
    if existing:
        return _ok({"message": "Already enrolled."})

    eid = _execute(
        "INSERT INTO enrollments (user_id, course_id) VALUES (%s, %s)",
        (uid, course_id),
    )

    return _ok({"message": "Enrolled successfully.", "enrollment_id": eid}, 201)

# ═══════════════════════════════════════════════════════════════════════════════
# LESSONS — /api/lessons
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/lessons/<int:lesson_id>", methods=["GET"])
def get_lesson(lesson_id):
    if not DB_AVAILABLE:
        return _db_err()

    rows = _query(
        """SELECT l.*, m.title AS module_title, m.course_id,
                  m.order_index AS module_order,
                  c.title AS course_title, c.level AS course_level
           FROM lessons l
           JOIN modules m ON m.id = l.module_id
           JOIN courses c ON c.id = m.course_id
           WHERE l.id = %s LIMIT 1""",
        (lesson_id,),
    )
    if not rows:
        return _err("Lesson not found.", 404)

    lesson = rows[0]
    if lesson.get("created_at"):
        lesson["created_at"] = str(lesson["created_at"])

    course_id = lesson["course_id"]
    module_id = lesson["module_id"]

    all_module_lessons = _query(
        "SELECT id, title, order_index, type, duration_minutes "
        "FROM lessons WHERE module_id = %s ORDER BY order_index",
        (module_id,),
    )

    prev_lesson = next_lesson = None
    for i, les in enumerate(all_module_lessons):
        if les["id"] == lesson_id:
            if i > 0:
                prev_lesson = all_module_lessons[i - 1]
            if i < len(all_module_lessons) - 1:
                next_lesson = all_module_lessons[i + 1]
            break

    if prev_lesson is None or next_lesson is None:
        all_modules = _query(
            "SELECT id FROM modules WHERE course_id = %s ORDER BY order_index",
            (course_id,),
        )
        for i, mod in enumerate(all_modules):
            if mod["id"] == module_id:
                if prev_lesson is None and i > 0:
                    pl = _query(
                        "SELECT id, title FROM lessons WHERE module_id = %s "
                        "ORDER BY order_index DESC LIMIT 1",
                        (all_modules[i - 1]["id"],),
                    )
                    if pl:
                        prev_lesson = pl[0]
                if next_lesson is None and i < len(all_modules) - 1:
                    nl = _query(
                        "SELECT id, title FROM lessons WHERE module_id = %s "
                        "ORDER BY order_index ASC LIMIT 1",
                        (all_modules[i + 1]["id"],),
                    )
                    if nl:
                        next_lesson = nl[0]
                break

    modules = _query(
        "SELECT id, title, order_index FROM modules WHERE course_id = %s ORDER BY order_index",
        (course_id,),
    )
    for mod in modules:
        mod["lessons"] = _query(
            "SELECT id, title, type, duration_minutes, order_index "
            "FROM lessons WHERE module_id = %s ORDER BY order_index",
            (mod["id"],),
        )

    username = request.args.get("user")
    completed_ids = set()
    if username:
        users = _query("SELECT id FROM users WHERE username = %s LIMIT 1", (username,))
        if users:
            uid = users[0]["id"]
            done = _query(
                "SELECT lesson_id FROM user_progress WHERE user_id = %s",
                (uid,),
            )
            completed_ids = {r["lesson_id"] for r in done}

    for mod in modules:
        for les in mod["lessons"]:
            les["completed"] = les["id"] in completed_ids

    return _ok({
        "lesson": lesson,
        "prev_lesson": prev_lesson,
        "next_lesson": next_lesson,
        "modules": modules,
        "is_completed": lesson_id in completed_ids,
    })

# ═══════════════════════════════════════════════════════════════════════════════
# NOTIFICATIONS — /api/notifications
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/notifications", methods=["GET"])
def notifications():
    username = request.args.get("user")
    if not DB_AVAILABLE:
        return _ok({
            "notifications": [
                {"id": 1, "type": "achievement", "title": "New Badge Earned!",
                 "message": "You earned the 'Code Master' badge.", "is_read": False,
                 "created_at": _now_iso()},
            ],
            "unread": 1,
        })

    users = _query("SELECT id FROM users WHERE username = %s LIMIT 1", (username,))
    uid = users[0]["id"] if users else 1

    rows = _query(
        "SELECT id, type, title, message, is_read, created_at "
        "FROM notifications WHERE user_id = %s ORDER BY created_at DESC LIMIT 30",
        (uid,),
    )

    for r in rows:
        if r.get("created_at"):
            r["created_at"] = str(r["created_at"])
        r["read"] = bool(r.pop("is_read", False))

    unread = sum(1 for n in rows if not n["read"])

    return _ok({"notifications": rows, "unread": unread})

@app.route("/api/notifications/<int:nid>/read", methods=["PATCH"])
def mark_notification_read(nid):
    if DB_AVAILABLE:
        try:
            _execute_no_return("UPDATE notifications SET is_read = true WHERE id = %s", (nid,))
        except Exception as exc:
            logger.warning(f"mark_read failed: {exc}")

    return _ok({"message": f"Notification {nid} marked as read."})

@app.route("/api/notifications", methods=["POST"])
def create_notification():
    if not DB_AVAILABLE:
        return _db_err()

    body = request.get_json(silent=True) or {}
    username = body.get("username", "")
    ntype = body.get("type", "info")
    title = body.get("title", "")
    message = body.get("message", "")

    if not username or not title or not message:
        return _err("username, title, message are required.")

    users = _query("SELECT id FROM users WHERE username = %s LIMIT 1", (username,))
    if not users:
        return _err("User not found.", 404)

    uid = users[0]["id"]

    nid = _execute(
        "INSERT INTO notifications (user_id, type, title, message) VALUES (%s,%s,%s,%s)",
        (uid, ntype, title, message),
    )

    return _ok({"id": nid}, 201)

# ═══════════════════════════════════════════════════════════════════════════════
# FILE UPLOAD — /api/upload
# ═══════════════════════════════════════════════════════════════════════════════
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
ALLOWED_EXTENSIONS = {"pdf", "txt", "docx", "pptx", "xlsx", "png", "jpg", "jpeg", "gif", "zip", "mp4", "mp3"}

def _allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route("/api/upload", methods=["POST"])
def upload_file():
    if "file" not in request.files:
        return _err("No file provided.")
    f = request.files["file"]
    if f.filename == "":
        return _err("No file selected.")
    if not _allowed_file(f.filename):
        return _err("File type not allowed.")

    import uuid
    from werkzeug.utils import secure_filename
    ext      = f.filename.rsplit(".", 1)[1].lower()
    filename = secure_filename(f"{uuid.uuid4().hex}.{ext}")
    save_path = os.path.join(UPLOAD_FOLDER, filename)
    f.save(save_path)
    file_url = f"/uploads/{filename}"
    return _ok({"file_url": file_url, "filename": f.filename}, 201)

@app.route("/uploads/<path:filename>", methods=["GET"])
def serve_upload(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)

# ═══════════════════════════════════════════════════════════════════════════════
# LEADERBOARD — /api/leaderboard
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/leaderboard", methods=["GET"])
def leaderboard():
    if not DB_AVAILABLE:
        return _ok({"leaderboard": [], "total": 0})

    # Only show students who completed ALL challenges (have approved submissions for every challenge)
    total_challenges = _query_one("SELECT COUNT(*) AS cnt FROM challenges")["cnt"]

    if total_challenges == 0:
        return _ok({"leaderboard": [], "total": 0, "message": "No challenges available yet."})

    rows = _query(
        "SELECT u.username, u.full_name AS name, u.points, u.avatar_url, "
        "(SELECT COUNT(DISTINCT s.challenge_id) FROM submissions s "
        " WHERE s.user_id = u.id AND s.review_status = 'approved') AS solved "
        "FROM users u WHERE u.role = 'student' "
        "ORDER BY u.points DESC LIMIT 50"
    )

    entries = []
    for i, r in enumerate(rows, 1):
        entries.append({
            "rank": i,
            "username": r["username"],
            "name": r["name"],
            "points": r["points"],
            "solved": r["solved"],
            "country": "🌍",
        })

    return _ok({"leaderboard": entries, "total": len(entries), "required_challenges": total_challenges})

# ═══════════════════════════════════════════════════════════════════════════════
# AI ANALYSIS — /api/ai/analyze | /api/ai/similarity
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/ai/analyze", methods=["POST"])
def analyze():
    body = request.get_json(silent=True) or {}
    code = body.get("code", "").strip()
    language = body.get("language", "python").lower()

    if not code:
        return _err("'code' field is required.")

    try:
        analyze_code, _ = _get_analyzer()
        result = analyze_code(code, language)
        return _ok({"analysis": result})
    except Exception as exc:
        logger.exception("Llama analysis error")
        return _err(str(exc), 500)

@app.route("/api/ai/autocomplete", methods=["POST"])
def ai_autocomplete_route():
    body = request.get_json(silent=True) or {}
    code_before_cursor = (body.get("code_before_cursor", "") or "").strip()

    if not code_before_cursor:
        return _ok({"suggestion": ""})

    # Hard limit: don't send huge buffers to the AI model
    if len(code_before_cursor) > 5000:
        code_before_cursor = code_before_cursor[-5000:]

    # ── Try Llama AI first ───────────────────────────────────────────────────
    try:
        from ai.llama_analyzer import ai_autocomplete
        suggestion = (ai_autocomplete(code_before_cursor) or "").strip()
        if suggestion:
            # Strip markdown fences if the model wrapped the suggestion
            import re as _re
            suggestion = _re.sub(r"^```[a-zA-Z]*\n?", "", suggestion)
            suggestion = _re.sub(r"\n?```$", "", suggestion)
            suggestion = suggestion.strip()
        if suggestion:
            return _ok({"suggestion": suggestion})
    except Exception:
        pass  # Llama offline — fall through to Jedi fallback

    # ── Jedi fallback: use script.complete + infer_type for smarter suggestion ──
    try:
        import jedi

        lines      = code_before_cursor.splitlines()
        total      = len(lines)
        col        = len(lines[-1]) if lines else 0
        last_token = lines[-1].rsplit(".", 1)[-1].strip() if "." in lines[-1] else lines[-1].strip().split()[-1] if lines[-1].strip() else ""

        script = jedi.Script(code_before_cursor, path="temp.py")
        comps  = script.complete(total, col)

        if comps:
            # Return top match's complete text (what jedi would append after prefix)
            top = comps[0]
            # c.complete is the suffix to append (not full name); use full name instead
            suggestion = top.name
            # For functions/classes also add parentheses hint
            if top.type in ("function",):
                try:
                    sigs = script.get_signatures(total, col)
                    if sigs:
                        params = ", ".join(p.name for p in sigs[0].params if p.name not in ("self", "cls"))
                        suggestion = top.name + "(" + params + ")"
                    else:
                        suggestion = top.name + "()"
                except Exception:
                    suggestion = top.name + "()"
            return _ok({"suggestion": suggestion})

    except Exception:
        pass

    return _ok({"suggestion": ""})

@app.route("/api/ai/chat", methods=["POST"])
def ai_chat_route():
    """AI Chatbot endpoint - can write, fix, and explain code."""
    body = request.get_json(silent=True) or {}
    message = body.get("message", "").strip()
    code_context = body.get("code_context", "").strip()
    chat_mode = body.get("mode", "teacher")
    chat_lang = body.get("lang", "en")

    if not message:
        return _err("Message is required.")

    try:
        from ai.llama_analyzer import _check_ollama, OLLAMA_URL, OLLAMA_TIMEOUT
        import json as _json
        import urllib.request as _ur

        if not _check_ollama():
            return _ok({"reply": "AI Server offline. Please make sure llama-server is running on port 8080."})

        code_section = ""
        if code_context:
            code_section = f"\n\nThe student current code in the editor:\n```python\n{code_context}\n```\n"

        lang_instruction = "Reply in the same language the student uses (Arabic or English)."
        if chat_lang == "ar":
            lang_instruction = "IMPORTANT: Always reply in Arabic (العربية). Use Arabic for explanations and comments, but keep code in English."

        if chat_mode == "teacher":
            mode_rules = (
                "You are an expert Python teacher assistant. Your role is to TEACH, not just give answers.\n\n"
                "Rules:\n"
                "- When a student asks you to write code, guide them step by step. Show the approach first, then the code\n"
                "- When a student asks you to fix code, explain WHAT is wrong and WHY before showing the fix\n"
                "- When explaining concepts, use simple analogies and real-world examples\n"
                "- Encourage the student and praise their progress\n"
                "- Always format code inside triple backticks\n"
                "- Be patient and supportive like a great teacher\n"
                f"- {lang_instruction}\n"
            )
        else:
            mode_rules = (
                "You are a helpful Python coding assistant. You help students write, fix, and understand code.\n\n"
                "Rules:\n"
                "- If the student asks you to write code, write clean, working Python code\n"
                "- If the student asks you to fix code, analyze the error and provide the corrected version\n"
                "- If the student asks a question, explain clearly with examples\n"
                "- Always format code inside triple backticks\n"
                "- Be concise and focused\n"
                f"- {lang_instruction}\n"
            )

        prompt = (
            "<start_of_turn>user\n"
            f"{mode_rules}"
            f"{code_section}\n"
            f"Student message: {message}\n"
            "<end_of_turn>\n"
            "<start_of_turn>model\n"
        )

        payload = _json.dumps({
            "prompt": prompt,
            "temperature": 0.3,
            "n_predict": 800,
            "stop": ["</s>", "<end_of_turn>", "<start_of_turn>"]
        }).encode("utf-8")

        req = _ur.Request(
            OLLAMA_URL,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with _ur.urlopen(req, timeout=OLLAMA_TIMEOUT) as resp:
            data = _json.loads(resp.read().decode("utf-8"))
            reply = data.get("content", "").strip()
            if not reply:
                reply = "I could not generate a response. Please try again."
            return _ok({"reply": reply})

    except Exception as exc:
        logger.exception("AI Chat error")
        return _ok({"reply": f"Error: {str(exc)}"})

@app.route("/api/ai/similarity", methods=["POST"])
def similarity():
    body = request.get_json(silent=True) or {}
    code1 = body.get("code1", "").strip()
    code2 = body.get("code2", "").strip()

    if not code1 or not code2:
        return _err("Both 'code1' and 'code2' are required.")

    try:
        _, check_similarity = _get_analyzer()
        result = check_similarity(code1, code2)
        return _ok(result)
    except Exception as exc:
        logger.exception("Similarity error")
        return _err(str(exc), 500)

@app.route("/api/ai/codesearch", methods=["POST"])
def codesearch():
    body = request.get_json(silent=True) or {}
    code = body.get("code", "").strip()
    top_k = min(int(body.get("top_k", 3)), 10)

    if not code:
        return _err("'code' field is required.")

    try:
        find_similar, cs_info, load_ds = _get_codesearch()
        if cs_info().get("size", 0) == 0:
            load_ds()
        results = find_similar(code, top_k=top_k)
        info = cs_info()
        return _ok({
            "query_length": len(code),
            "results": results,
            "total_found": len(results),
            "dataset": {
                "available": info.get("available", False),
                "size": info.get("size", 0),
            },
        })
    except Exception as exc:
        logger.exception("CodeSearch error")
        return _err(str(exc), 500)

@app.route("/api/ai/codesearch/status", methods=["GET"])
def codesearch_status():
    try:
        _, cs_info, load_ds = _get_codesearch()
        load_ds()
        info = cs_info()
        return _ok({"codesearch": info})
    except Exception as exc:
        return _err(str(exc), 500)

# ═══════════════════════════════════════════════════════════════════════════════
# CODE EXECUTION — /api/execute
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/execute", methods=["POST"])
def execute():
    body = request.get_json(silent=True) or {}
    code = body.get("code", "").strip()
    language = body.get("language", "python").lower()
    stdin = body.get("stdin", "") or ""

    if not code:
        return _err("'code' field is required.")

    # Normalize language aliases
    lang_aliases = {
        "py": "python",
        "python3": "python",
        "js": "javascript",
        "node": "javascript",
        "c++": "cpp",
    }
    language = lang_aliases.get(language, language)

    try:
        execute_code = _get_executor()
        result = execute_code(code, language, stdin)
        return _ok({"execution": result})
    except Exception as exc:
        logger.exception("Execution error")
        return _err(str(exc), 500)

# ═══════════════════════════════════════════════════════════════════════════════
# SMART COMPLETIONS — /api/completions
# Uses Jedi for context-aware Python completions.
# Falls back to empty list gracefully if jedi is not installed.
# Does NOT require DB.
#
# IMPORTANT (v4): editor.js now sends 1-based line numbers (matching Jedi's
# convention). Previous v3 sent 0-based and added +1 here. The endpoint now
# accepts 1-based directly and passes it straight to Jedi.
#
# Body: { "code": "...", "line": N, "column": N }
#         line   = 1-based (Jedi / editor.js v4 convention)
#         column = 0-based (character offset within the line)
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/completions", methods=["POST"])
def api_completions():
    """
    Real-time Python completions powered by Jedi.
    Install dependency:  pip install jedi

    Request body:
        code    (str)  — full source in the editor
        line    (int)  — cursor line   (1-based — Jedi native, sent by editor.js v4)
        column  (int)  — cursor column (0-based character offset in the line)

    Response:
        { "status": "ok", "completions": [ { "name", "type", "complete", "doc" }, … ] }
    """
    body = request.get_json(silent=True) or {}
    code   = body.get("code", "")
    line   = body.get("line")
    column = body.get("column")

    if not code or line is None or column is None:
        return _err("code, line, and column are required.", 400)

    try:
        import jedi  # lazy import — avoids crash if not installed

        # editor.js sends 1-based line and 0-based column — pass straight to Jedi.
        # Clamp to valid range to prevent IndexError inside Jedi.
        code_lines  = code.splitlines()
        total_lines = max(1, len(code_lines))
        jedi_line   = max(1, min(int(line)   if line   is not None else 1, total_lines))
        line_text   = code_lines[jedi_line - 1] if jedi_line <= len(code_lines) else ""
        jedi_col    = max(0, min(int(column) if column is not None else 0, len(line_text)))

        try:
            script = jedi.Script(code, path="temp.py")
        except TypeError:
            script = jedi.Script(code)

        try:
            completions = script.complete(jedi_line, jedi_col)
        except Exception:
            completions = []

        results = []
        for c in completions[:80]:  # cap at 80 for speed
            try:
                doc_raw   = c.docstring(fast=True)
                doc_lines = [l.strip() for l in doc_raw.splitlines() if l.strip()]
                doc_short = " ".join(doc_lines[:3])[:300] if doc_lines else ""
            except Exception:
                doc_short = ""

            results.append({
                "name":     c.name,
                "type":     c.type,
                "complete": c.complete,
                "doc":      doc_short,
            })

        return _ok({"completions": results})

    except ImportError:
        # Jedi not installed — return empty, editor will use local word-based fallback
        logger.warning("jedi not installed. Run: pip install jedi")
        return _ok({"completions": [], "note": "Install jedi for smart completions: pip install jedi"})

    except Exception as exc:
        # Never crash the server due to completions
        logger.warning(f"Completion error: {exc}")
        return _ok({"completions": []})


# ═══════════════════════════════════════════════════════════════════════════════
# REAL-TIME LINTING — /api/lint
# NEW: Uses Ruff for fast, comprehensive Python linting.
# Falls back to empty list with a warning if ruff is not installed.
# Does NOT require DB.
# Body: { "code": "..." }
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/lint", methods=["POST"])
def api_lint():
    """
    Real-time Python linting via Ruff.
    Install dependency:  pip install ruff

    Request body:
        code  (str)  — full Python source to lint

    Response:
        {
          "status": "ok",
          "issues": [
            {
              "row":      <int, 0-based line>,
              "col":      <int, 0-based column>,
              "endRow":   <int, 0-based end line (same as row for single-line)>,
              "endCol":   <int, 0-based end column>,
              "severity": "error" | "warning",
              "message":  "<human readable>",
              "code":     "<ruff rule code, e.g. E501>"
            },
            …
          ],
          "total": <int>,
          "engine": "ruff" | "fallback_static"
        }
    """
    body = request.get_json(silent=True) or {}
    code = body.get("code", "").strip()

    if not code:
        return _ok({"issues": [], "total": 0, "engine": "ruff"})

    import ast
    try:
        ast.parse(code)
    except SyntaxError as e:
        safe_lineno = getattr(e, "lineno", 1) or 1
        safe_offset = getattr(e, "offset", 1) or 1
        safe_end_lineno = getattr(e, "end_lineno", safe_lineno) or safe_lineno
        safe_end_offset = getattr(e, "end_offset", safe_offset) or safe_offset
        
        row = max(0, safe_lineno - 1)
        col = max(0, safe_offset - 1)
        end_row = max(0, safe_end_lineno - 1)
        end_col = max(0, safe_end_offset - 1)

        # Return syntax error immediately, Ruff won't be able to parse it anyway
        return _ok({
            "issues": [{
                "row":      row,
                "col":      col,
                "endRow":   end_row,
                "endCol":   end_col if end_col > col or end_row > row else col + 4,
                "severity": "error",
                "message":  f"SyntaxError: {e.msg}",
                "code":     "E999",
                "url":      ""
            }],
            "total": 1,
            "engine": "ast"
        })

    # ── Attempt Ruff linting ──────────────────────────────────────────────────
    tmp_path = None
    try:
        # Write code to a temp file — ruff needs a file path
        with tempfile.NamedTemporaryFile(
            mode="w", suffix=".py", delete=False, encoding="utf-8"
        ) as tmp:
            tmp.write(code)
            tmp_path = tmp.name

        result = subprocess.run(
            [
                "ruff", "check",
                "--output-format=json",
                "--select=E,W,F,C,N,B",   # standard rule sets
                "--ignore=E501",           # ignore line-too-long in editor context
                tmp_path,
            ],
            capture_output=True,
            text=True,
            timeout=8,
            encoding="utf-8",
        )

        # Ruff exits with code 1 when issues are found — that's normal
        if result.returncode not in (0, 1):
            raise RuntimeError(f"ruff exited with code {result.returncode}: {result.stderr}")
        
        raw = result.stdout.strip()
        if not raw:
            return _ok({"issues": [], "total": 0, "engine": "ruff"})

        ruff_issues = json.loads(raw)
        issues = []

        for item in ruff_issues:
            loc     = item.get("location", {})
            end_loc = item.get("end_location", {})

            # Ruff uses 1-based lines; convert to 0-based for CodeMirror
            row     = max(0, (loc.get("row", 1) or 1) - 1)
            col     = max(0, (loc.get("column", 1) or 1) - 1)
            end_row = max(0, (end_loc.get("row", loc.get("row", 1)) or 1) - 1)
            end_col = max(0, (end_loc.get("column", loc.get("column", 1)) or 1) - 1)

            # Classify severity: Ruff codes starting with E/W -> warning by default
            # F-codes (pyflakes) are usually errors; E-codes are style errors/warnings
            code_str  = item.get("code", "")
            severity  = "error" if code_str.startswith("F") or code_str.startswith("E9") else "warning"

            issues.append({
                "row":      row,
                "col":      col,
                "endRow":   end_row,
                "endCol":   end_col if end_col > col or end_row > row else col + 4,
                "severity": severity,
                "message":  item.get("message", ""),
                "code":     code_str,
                "url":      item.get("url", ""),
            })

        return _ok({"issues": issues, "total": len(issues), "engine": "ruff"})

    except FileNotFoundError:
        # ruff not in PATH — return empty list with a note
        logger.warning("ruff not found in PATH. Run: pip install ruff")
        return _ok({
            "issues": [],
            "total": 0,
            "engine": "unavailable",
            "note": "Install Ruff for real-time linting: pip install ruff",
        })

    except subprocess.TimeoutExpired:
        logger.warning("ruff timed out")
        return _ok({"issues": [], "total": 0, "engine": "timeout"})

    except Exception as exc:
        logger.warning(f"Ruff lint error: {exc}")
        return _ok({"issues": [], "total": 0, "engine": "error", "note": str(exc)})

    finally:
        # Always clean up the temp file
        if tmp_path:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass


# ═══════════════════════════════════════════════════════════════════════════════
# USER PROGRESS — /api/progress
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/progress", methods=["POST"])
def mark_lesson_complete():
    """Mark a lesson as completed for a user."""
    if not DB_AVAILABLE:
        return _db_err()

    body = request.get_json(silent=True) or {}
    username = body.get("username", "")
    lesson_id = body.get("lesson_id")

    if not username or not lesson_id:
        return _err("username and lesson_id are required.")

    users = _query("SELECT id FROM users WHERE username = %s LIMIT 1", (username,))
    if not users:
        return _err("User not found.", 404)

    uid = users[0]["id"]

    existing = _query(
        "SELECT id FROM user_progress WHERE user_id = %s AND lesson_id = %s LIMIT 1",
        (uid, lesson_id),
    )
    if existing:
        return _ok({"message": "Already completed."})

    pid = _execute(
        "INSERT INTO user_progress (user_id, lesson_id) VALUES (%s, %s)",
        (uid, lesson_id),
    )

    try:
        course_rows = _query(
            "SELECT m.course_id FROM lessons l JOIN modules m ON m.id = l.module_id WHERE l.id = %s LIMIT 1",
            (lesson_id,),
        )
        if course_rows:
            cid = course_rows[0]["course_id"]
            total_lessons = _query(
                "SELECT COUNT(*) AS cnt FROM lessons l2 JOIN modules m2 ON m2.id = l2.module_id WHERE m2.course_id = %s",
                (cid,),
            )[0]["cnt"]
            completed_lessons = _query(
                "SELECT COUNT(DISTINCT up.lesson_id) AS cnt FROM user_progress up "
                "JOIN lessons l3 ON l3.id = up.lesson_id "
                "JOIN modules m3 ON m3.id = l3.module_id "
                "WHERE m3.course_id = %s AND up.user_id = %s",
                (cid, uid),
            )[0]["cnt"]
            pct = round(completed_lessons * 100.0 / total_lessons) if total_lessons > 0 else 0
            _execute_no_return(
                "UPDATE enrollments SET progress_percentage = %s WHERE user_id = %s AND course_id = %s",
                (pct, uid, cid),
            )
    except Exception as exc:
        logger.warning(f"Progress update failed: {exc}")

    return _ok({"message": "Lesson marked as completed.", "progress_id": pid}, 201)

@app.route("/api/progress", methods=["GET"])
def get_progress():
    if not DB_AVAILABLE:
        return _db_err()

    username = request.args.get("user")
    course_id = request.args.get("course_id")

    users = _query("SELECT id FROM users WHERE username = %s LIMIT 1", (username,))
    if not users:
        return _err("User not found.", 404)

    uid = users[0]["id"]

    if course_id:
        enr = _query(
            "SELECT e.progress_percentage, e.enrolled_at, e.completed_at "
            "FROM enrollments e WHERE e.user_id = %s AND e.course_id = %s LIMIT 1",
            (uid, int(course_id)),
        )
        if not enr:
            return _ok({"enrolled": False})

        row = enr[0]
        for col in ("enrolled_at", "completed_at"):
            if row.get(col):
                row[col] = str(row[col])
        row["enrolled"] = True
        return _ok({"progress": row})

    all_enr = _query(
        "SELECT e.course_id, c.title, e.progress_percentage, e.enrolled_at "
        "FROM enrollments e JOIN courses c ON c.id = e.course_id "
        "WHERE e.user_id = %s",
        (uid,),
    )

    for r in all_enr:
        if r.get("enrolled_at"):
            r["enrolled_at"] = str(r["enrolled_at"])

    return _ok({"enrollments": all_enr})

# ═══════════════════════════════════════════════════════════════════════════════
# USERS (admin helpers) — /api/users
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/users", methods=["GET"])
def list_users():
    if not DB_AVAILABLE:
        return _db_err()

    rows = _query(
        "SELECT id, full_name, username, email, role, points, created_at FROM users ORDER BY id"
    )

    for r in rows:
        if r.get("created_at"):
            r["created_at"] = str(r["created_at"])

    return _ok({"users": rows, "total": len(rows)})

# ═══════════════════════════════════════════════════════════════════════════════
# ADMIN PANEL — /api/admin/*
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/admin/stats", methods=["GET"])
def admin_stats():
    if not DB_AVAILABLE:
        return _db_err()
    total_users = _query_one("SELECT COUNT(*) as cnt FROM users")["cnt"]
    total_students = _query_one("SELECT COUNT(*) as cnt FROM users WHERE role='student'")["cnt"]
    total_instructors = _query_one("SELECT COUNT(*) as cnt FROM users WHERE role='instructor'")["cnt"]
    total_admins = _query_one("SELECT COUNT(*) as cnt FROM users WHERE role='admin'")["cnt"]
    total_courses = _query_one("SELECT COUNT(*) as cnt FROM courses")["cnt"]
    total_challenges = _query_one("SELECT COUNT(*) as cnt FROM challenges")["cnt"]
    total_submissions = _query_one("SELECT COUNT(*) as cnt FROM submissions")["cnt"]
    accepted_submissions = _query_one("SELECT COUNT(*) as cnt FROM submissions WHERE status='accepted'")["cnt"]
    total_enrollments = _query_one("SELECT COUNT(*) as cnt FROM enrollments")["cnt"]
    total_notifications = _query_one("SELECT COUNT(*) as cnt FROM notifications")["cnt"]
    total_lessons = _query_one("SELECT COUNT(*) as cnt FROM lessons")["cnt"]
    total_modules = _query_one("SELECT COUNT(*) as cnt FROM modules")["cnt"]
    new_users_week = _query_one(
        "SELECT COUNT(*) as cnt FROM users WHERE created_at >= CURRENT_DATE - INTERVAL 7 DAY"
    )["cnt"]
    new_subs_week = _query_one(
        "SELECT COUNT(*) as cnt FROM submissions WHERE submitted_at >= CURRENT_DATE - INTERVAL 7 DAY"
    )["cnt"]
    return _ok({
        "total_users": total_users,
        "total_students": total_students,
        "total_instructors": total_instructors,
        "total_admins": total_admins,
        "total_courses": total_courses,
        "total_challenges": total_challenges,
        "total_submissions": total_submissions,
        "accepted_submissions": accepted_submissions,
        "total_enrollments": total_enrollments,
        "total_notifications": total_notifications,
        "total_lessons": total_lessons,
        "total_modules": total_modules,
        "new_users_week": new_users_week,
        "new_submissions_week": new_subs_week,
    })

@app.route("/api/admin/users", methods=["GET"])
def admin_list_users():
    if not DB_AVAILABLE:
        return _db_err()
    rows = _query(
        "SELECT u.id, u.full_name, u.username, u.email, u.role, u.points, u.bio, u.created_at, "
        "(SELECT COUNT(*) FROM submissions s WHERE s.user_id=u.id) as submissions_count, "
        "(SELECT COUNT(*) FROM enrollments e WHERE e.user_id=u.id) as enrollments_count "
        "FROM users u ORDER BY u.created_at DESC"
    )
    for r in rows:
        if r.get("created_at"):
            r["created_at"] = str(r["created_at"])
    return _ok({"users": rows, "total": len(rows)})

@app.route("/api/admin/users", methods=["POST"])
def admin_create_user():
    print(">>> admin_create_user START")
    if not DB_AVAILABLE:
        return _db_err()
    body = request.get_json(silent=True) or {}
    print(">>> parsed body")
    full_name = body.get("full_name", "").strip()
    username = body.get("username", "").strip()
    email = body.get("email", "").strip()
    password = body.get("password", "").strip()
    role = body.get("role", "student").strip().lower()
    if not full_name or not username or not email or not password:
        return _err("All fields (full_name, username, email, password) are required.")
    if len(password) < 6:
        return _err("Password must be at least 6 characters.")
    if role not in ("student", "instructor", "admin"):
        role = "student"
    print(">>> executing existing query")
    existing = _query("SELECT id FROM users WHERE email=%s OR username=%s LIMIT 1", (email, username))
    if existing:
        print(">>> existing found")
        return _err("Email or username already exists.")
    print(">>> generating hash")
    hashed_pw = generate_password_hash(password, method='pbkdf2:sha256:260000')
    print(">>> hashed generated")
    uid = _execute(
        "INSERT INTO users (full_name, username, email, password, role, points) VALUES (%s,%s,%s,%s,%s,0)",
        (full_name, username, email, hashed_pw, role),
    )
    print(">>> first execute done", uid)
    _execute(
        "INSERT INTO notifications (user_id, type, title, message) VALUES (%s,'info','Welcome to KODEX Studio!','Your account has been created by an administrator.')",
        (uid,),
    )
    print(">>> second execute done")
    return _ok({"user_id": uid, "message": f"User '{username}' created as {role}."}, 201)

@app.route("/api/admin/users/<int:user_id>", methods=["PUT"])
def admin_update_user(user_id):
    if not DB_AVAILABLE:
        return _db_err()
    body = request.get_json(silent=True) or {}
    role = body.get("role", "").strip().lower()
    full_name = body.get("full_name", "").strip()
    email = body.get("email", "").strip()
    if role and role not in ("student", "instructor", "admin"):
        return _err("Invalid role.")
    updates = []
    args = []
    if role:
        updates.append("role=%s")
        args.append(role)
    if full_name:
        updates.append("full_name=%s")
        args.append(full_name)
    if email:
        updates.append("email=%s")
        args.append(email)
    if not updates:
        return _err("Nothing to update.")
    args.append(user_id)
    _execute_no_return(f"UPDATE users SET {', '.join(updates)} WHERE id=%s", args)
    return _ok({"message": "User updated."})

@app.route("/api/admin/users/<int:user_id>", methods=["DELETE"])
def admin_delete_user(user_id):
    if not DB_AVAILABLE:
        return _db_err()
    user = _query_one("SELECT role FROM users WHERE id=%s", (user_id,))
    if not user:
        return _err("User not found.", 404)
    if user["role"] == "admin":
        admin_count = _query_one("SELECT COUNT(*) as cnt FROM users WHERE role='admin'")["cnt"]
        if admin_count <= 1:
            return _err("Cannot delete the last admin.")
    _execute_no_return("DELETE FROM notifications WHERE user_id=%s", (user_id,))
    _execute_no_return("DELETE FROM user_achievements WHERE user_id=%s", (user_id,))
    _execute_no_return("DELETE FROM user_streaks WHERE user_id=%s", (user_id,))
    _execute_no_return("DELETE FROM user_activity WHERE user_id=%s", (user_id,))
    _execute_no_return("DELETE FROM user_progress WHERE user_id=%s", (user_id,))
    _execute_no_return("DELETE FROM submissions WHERE user_id=%s", (user_id,))
    _execute_no_return("DELETE FROM enrollments WHERE user_id=%s", (user_id,))
    _execute_no_return("DELETE FROM users WHERE id=%s", (user_id,))
    return _ok({"message": "User deleted."})

@app.route("/api/admin/activity", methods=["GET"])
def admin_recent_activity():
    if not DB_AVAILABLE:
        return _db_err()
    recent_subs = _query(
        "SELECT s.id, s.status, s.submitted_at, s.language, c.title as challenge_name, u.username, u.full_name, u.role "
        "FROM submissions s JOIN challenges c ON c.id=s.challenge_id JOIN users u ON u.id=s.user_id "
        "ORDER BY s.submitted_at DESC LIMIT 20"
    )
    for r in recent_subs:
        if r.get("submitted_at"):
            r["submitted_at"] = str(r["submitted_at"])
    recent_enrollments = _query(
        "SELECT e.enrolled_at, c.title as course_name, u.username, u.full_name, u.role "
        "FROM enrollments e JOIN courses c ON c.id=e.course_id JOIN users u ON u.id=e.user_id "
        "ORDER BY e.enrolled_at DESC LIMIT 10"
    )
    for r in recent_enrollments:
        if r.get("enrolled_at"):
            r["enrolled_at"] = str(r["enrolled_at"])
    recent_users = _query(
        "SELECT id, full_name, username, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 10"
    )
    for r in recent_users:
        if r.get("created_at"):
            r["created_at"] = str(r["created_at"])
    return _ok({
        "recent_submissions": recent_subs,
        "recent_enrollments": recent_enrollments,
        "recent_users": recent_users,
    })

# ═══════════════════════════════════════════════════════════════════════════════
# HELP CENTER — /api/help/search
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/help/search", methods=["GET"])
def api_help_search():
    query = request.args.get("q", "").lower()
    faq_db = [
        {"title": "How do I start learning on KODEX Studio?", "tags": ["start", "learning", "enroll", "guide"]},
        {"title": "What programming languages are supported?", "tags": ["languages", "python", "javascript", "c++", "supported", "typescript"]},
        {"title": "Is the AI code feedback really free?", "tags": ["ai", "free", "feedback", "pricing", "premium", "cost"]},
        {"title": "How does the leaderboard system work?", "tags": ["leaderboard", "xp", "badges", "points", "rank", "ranking"]},
        {"title": "Can I download my course certificates?", "tags": ["certificates", "download", "pdf", "graduation", "pass"]},
        {"title": "What's included in the Premium plan?", "tags": ["premium", "plan", "features", "subscription", "price", "unlimited"]},
        {"title": "How do I reset my password?", "tags": ["password", "reset", "forgot", "login", "account"]},
    ]
    
    if not query:
        return _ok({"results": faq_db})
        
    results = []
    for faq in faq_db:
        if query in str(faq["title"]).lower() or any(query in tag for tag in faq["tags"]):
            results.append(faq)
            
    return _ok({"results": results})

# ═══════════════════════════════════════════════════════════════════════════════
# ACTIVITY HEATMAP — /api/activity/heatmap
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/activity/heatmap", methods=["GET"])
def api_activity_heatmap():
    if not DB_AVAILABLE:
        return _db_err()
    username = request.args.get("user", "")
    if not username:
        return _fail("Missing user parameter")
    user = _query_one("SELECT id FROM users WHERE username=%s", (username,))
    if not user:
        return _fail("User not found")
    rows = _query(
        "SELECT activity_date, activity_count FROM user_activity WHERE user_id=%s ORDER BY activity_date",
        (user["id"],),
    )
    for r in rows:
        r["date"] = str(r.pop("activity_date"))
        r["count"] = r.pop("activity_count")
    return _ok({"activity": rows})


@app.route("/api/activity/track", methods=["POST"])
def api_activity_track():
    if not DB_AVAILABLE:
        return _db_err()
    data = request.get_json(silent=True) or {}
    username = data.get("username", "")
    if not username:
        return _fail("Missing username")
    user = _query_one("SELECT id FROM users WHERE username=%s", (username,))
    if not user:
        return _fail("User not found")

    _exec_no_return(
        """INSERT INTO user_activity (user_id, activity_date, activity_count)
           VALUES (%s, CURRENT_DATE, 1)
           ON DUPLICATE KEY UPDATE activity_count = activity_count + 1""",
        (user["id"],),
    )

    today_str = str(date.today())
    streak_row = _query_one(
        "SELECT current_streak, longest_streak, last_active_date FROM user_streaks WHERE user_id=%s",
        (user["id"],),
    )
    if streak_row:
        last_active = str(streak_row["last_active_date"]) if streak_row["last_active_date"] else ""
        yesterday = str(date.today() - timedelta(days=1))
        if last_active == today_str:
            pass
        elif last_active == yesterday:
            new_streak = streak_row["current_streak"] + 1
            longest = max(streak_row["longest_streak"], new_streak)
            _exec_no_return(
                "UPDATE user_streaks SET current_streak=%s, longest_streak=%s, last_active_date=CURRENT_DATE WHERE user_id=%s",
                (new_streak, longest, user["id"]),
            )
            _check_streak_achievements(user["id"], new_streak)
        else:
            _exec_no_return(
                "UPDATE user_streaks SET current_streak=1, last_active_date=CURRENT_DATE WHERE user_id=%s",
                (user["id"],),
            )
    else:
        _exec_no_return(
            "INSERT INTO user_streaks (user_id, current_streak, longest_streak, last_active_date) VALUES (%s, 1, 1, CURRENT_DATE)",
            (user["id"],),
        )

    return _ok({"tracked": True})


def _check_streak_achievements(user_id, streak):
    thresholds = {3: "streak_3", 7: "streak_7", 30: "streak_30"}
    for threshold, key in thresholds.items():
        if streak >= threshold:
            _exec_no_return(
                "INSERT IGNORE INTO user_achievements (user_id, achievement_key) VALUES (%s, %s)",
                (user_id, key),
            )


# ═══════════════════════════════════════════════════════════════════════════════
# ACHIEVEMENTS — /api/achievements
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/achievements", methods=["GET"])
def api_achievements():
    if not DB_AVAILABLE:
        return _db_err()
    username = request.args.get("user", "")
    if not username:
        return _fail("Missing user parameter")
    user = _query_one("SELECT id FROM users WHERE username=%s", (username,))
    if not user:
        return _fail("User not found")
    rows = _query(
        "SELECT achievement_key, unlocked_at, is_new FROM user_achievements WHERE user_id=%s ORDER BY unlocked_at DESC",
        (user["id"],),
    )
    for r in rows:
        if r.get("unlocked_at"):
            r["unlocked_at"] = str(r["unlocked_at"])
    return _ok({"achievements": rows})


@app.route("/api/achievements/mark-seen", methods=["POST"])
def api_achievements_mark_seen():
    if not DB_AVAILABLE:
        return _db_err()
    data = request.get_json(silent=True) or {}
    username = data.get("username", "")
    if not username:
        return _fail("Missing username")
    user = _query_one("SELECT id FROM users WHERE username=%s", (username,))
    if not user:
        return _fail("User not found")
    _exec_no_return(
        "UPDATE user_achievements SET is_new=0 WHERE user_id=%s AND is_new=1",
        (user["id"],),
    )
    return _ok({"updated": True})


@app.route("/api/achievements/unlock", methods=["POST"])
def api_achievements_unlock():
    if not DB_AVAILABLE:
        return _db_err()
    data = request.get_json(silent=True) or {}
    username = data.get("username", "")
    key = data.get("achievement_key", "")
    if not username or not key:
        return _fail("Missing username or achievement_key")
    user = _query_one("SELECT id FROM users WHERE username=%s", (username,))
    if not user:
        return _fail("User not found")
    _exec_no_return(
        "INSERT IGNORE INTO user_achievements (user_id, achievement_key) VALUES (%s, %s)",
        (user["id"], key),
    )
    return _ok({"unlocked": True})


# ═══════════════════════════════════════════════════════════════════════════════
# STREAK — /api/streak
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/streak", methods=["GET"])
def api_streak():
    if not DB_AVAILABLE:
        return _db_err()
    username = request.args.get("user", "")
    if not username:
        return _fail("Missing user parameter")
    user = _query_one("SELECT id FROM users WHERE username=%s", (username,))
    if not user:
        return _fail("User not found")
    streak = _query_one(
        "SELECT current_streak, longest_streak, last_active_date FROM user_streaks WHERE user_id=%s",
        (user["id"],),
    )
    if streak and streak.get("last_active_date"):
        streak["last_active_date"] = str(streak["last_active_date"])
    return _ok({"streak": streak or {"current_streak": 0, "longest_streak": 0, "last_active_date": None}})


# ═══════════════════════════════════════════════════════════════════════════════
# DASHBOARD ENHANCED — /api/dashboard/full
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/dashboard/full", methods=["GET"])
def api_dashboard_full():
    if not DB_AVAILABLE:
        return _db_err()
    username = request.args.get("user", "")
    if not username:
        return _fail("Missing user parameter")
    user = _query_one("SELECT id, full_name, username, role, points FROM users WHERE username=%s", (username,))
    if not user:
        return _fail("User not found")

    uid = user["id"]

    stats = {}
    sub_count = _query_one("SELECT COUNT(*) as cnt FROM submissions WHERE user_id=%s", (uid,))
    stats["submissions"] = sub_count["cnt"] if sub_count else 0

    course_count = _query_one("SELECT COUNT(*) as cnt FROM enrollments WHERE user_id=%s", (uid,))
    stats["courses_enrolled"] = course_count["cnt"] if course_count else 0

    hour_row = _query_one("SELECT COALESCE(SUM(activity_count),0) as total FROM user_activity WHERE user_id=%s", (uid,))
    stats["hours_coded"] = hour_row["total"] if hour_row else 0

    stats["points"] = user["points"]

    rank_row = _query_one(
        "SELECT COUNT(*)+1 as rank FROM users WHERE points > (SELECT points FROM users WHERE id=%s)",
        (uid,),
    )
    stats["rank"] = rank_row["rank"] if rank_row else 0

    streak = _query_one(
        "SELECT current_streak, longest_streak FROM user_streaks WHERE user_id=%s",
        (uid,),
    )
    stats["streak"] = streak["current_streak"] if streak else 0
    stats["longest_streak"] = streak["longest_streak"] if streak else 0

    activity = _query(
        "SELECT activity_date, activity_count FROM user_activity WHERE user_id=%s ORDER BY activity_date",
        (uid,),
    )
    for r in activity:
        r["date"] = str(r.pop("activity_date"))
        r["count"] = r.pop("activity_count")

    achievements = _query(
        "SELECT achievement_key, unlocked_at, is_new FROM user_achievements WHERE user_id=%s ORDER BY unlocked_at DESC",
        (uid,),
    )
    for r in achievements:
        if r.get("unlocked_at"):
            r["unlocked_at"] = str(r["unlocked_at"])

    recent_subs = _query(
        """SELECT s.id, s.status, s.submitted_at, c.title as challenge_title
           FROM submissions s JOIN challenges c ON s.challenge_id=c.id
           WHERE s.user_id=%s ORDER BY s.submitted_at DESC LIMIT 5""",
        (uid,),
    )
    for r in recent_subs:
        if r.get("submitted_at"):
            r["submitted_at"] = str(r["submitted_at"])

    enrollments = _query(
        """SELECT e.progress_percentage, c.title
           FROM enrollments e JOIN courses c ON e.course_id=c.id
           WHERE e.user_id=%s ORDER BY e.enrolled_at DESC LIMIT 5""",
        (uid,),
    )

    weekly_data = _query(
        """SELECT activity_date, activity_count FROM user_activity
           WHERE user_id=%s AND activity_date >= CURRENT_DATE - INTERVAL 7 DAY
           ORDER BY activity_date""",
        (uid,),
    )
    sparkline = [r["activity_count"] for r in weekly_data] if weekly_data else [0]

    return _ok({
        "user": user,
        "stats": stats,
        "activity": activity,
        "achievements": achievements,
        "recent_submissions": recent_subs,
        "enrollments": enrollments,
        "sparkline_week": sparkline,
    })


# ═══════════════════════════════════════════════════════════════════════════════
# CERTIFICATES — /api/certificates
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/certificates", methods=["GET"])
def get_certificates():
    """List all certificates (for admin/teacher) or one student's certificate."""
    if not DB_AVAILABLE:
        return _ok({"certificates": []})

    username = request.args.get("user")
    if username:
        user = _query_one("SELECT id FROM users WHERE username = %s", (username,))
        if not user:
            return _err("User not found.", 404)
        cert = _query_one(
            "SELECT c.*, u.full_name, u.username, u.email "
            "FROM certificates c JOIN users u ON u.id = c.user_id "
            "WHERE c.user_id = %s",
            (user["id"],)
        )
        if cert and cert.get("issued_at"):
            cert["issued_at"] = str(cert["issued_at"])
        return _ok({"certificate": cert})
    else:
        certs = _query(
            "SELECT c.*, u.full_name, u.username, u.email "
            "FROM certificates c JOIN users u ON u.id = c.user_id "
            "ORDER BY c.issued_at DESC"
        )
        for c in certs:
            if c.get("issued_at"):
                c["issued_at"] = str(c["issued_at"])
        return _ok({"certificates": certs})


@app.route("/api/challenges/progress", methods=["GET"])
def challenge_progress():
    """Get student's challenge progress: level, points, completion status."""
    if not DB_AVAILABLE:
        return _db_err()

    username = request.args.get("user")
    if not username:
        return _err("User query parameter is required.")

    user = _query_one("SELECT id, points FROM users WHERE username = %s", (username,))
    if not user:
        return _err("User not found.", 404)

    uid = user["id"]
    total_challenges = _query_one("SELECT COUNT(*) AS cnt FROM challenges")["cnt"]
    approved_count = _query_one(
        "SELECT COUNT(DISTINCT challenge_id) AS cnt FROM submissions "
        "WHERE user_id = %s AND review_status = 'approved'",
        (uid,)
    )["cnt"]
    pending_count = _query_one(
        "SELECT COUNT(DISTINCT challenge_id) AS cnt FROM submissions "
        "WHERE user_id = %s AND review_status = 'pending_review'",
        (uid,)
    )["cnt"]

    current_level = approved_count + 1
    all_completed = approved_count >= total_challenges if total_challenges > 0 else False

    # Check certificate
    cert = _query_one("SELECT id, issued_at FROM certificates WHERE user_id = %s", (uid,))
    has_certificate = cert is not None
    if cert and cert.get("issued_at"):
        cert["issued_at"] = str(cert["issued_at"])

    return _ok({
        "progress": {
            "total_challenges": total_challenges,
            "approved": approved_count,
            "pending": pending_count,
            "current_level": current_level,
            "all_completed": all_completed,
            "points": user["points"],
            "has_certificate": has_certificate,
            "certificate": cert,
        }
    })


# ═══════════════════════════════════════════════════════════════════════════════
# ENTRY POINT
# ═══════════════════════════════════════════════════════════════════════════════
if __name__ == "__main__":
    logger.info("Starting KODEX Studio Backend API...")
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=True, use_reloader=False, threaded=True)