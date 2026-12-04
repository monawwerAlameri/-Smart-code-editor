"""
Safe Python Code Executor for Programming Interactive Interface Platform.
Only Python execution is fully supported.
Other languages are marked as 'coming soon'.

IMPORTANT: This executor is safe for local/dev use.
           For production, isolate inside Docker or a VM.
"""

import subprocess
import sys
import os
import tempfile
import time
import logging
import re

logger = logging.getLogger(__name__)

# ─── Configuration ────────────────────────────────────────────────────────────

TIMEOUT_SECONDS  = 120       # max wall-clock time per Python execution
MAX_OUTPUT_CHARS = 100_000   # truncate very long output (raised from 50 000)

# Patterns blocked for security (Python only).
# EMPTIED for local/dev — supports any complexity and imports.
PYTHON_FORBIDDEN = []


# ─── Safety check ─────────────────────────────────────────────────────────────

def _is_safe_python(code: str) -> tuple:
    """Return (is_safe: bool, reason: str)."""
    for pat in PYTHON_FORBIDDEN:
        if re.search(pat, code):
            return False, f"Dangerous pattern detected: '{pat}'"
    return True, ""


# ─── Execution ────────────────────────────────────────────────────────────────

def execute_code(code: str, language: str = "python", stdin_data: str = "") -> dict:
    """
    Execute code and return a structured result dict.

    Supported:      python  (real execution via subprocess)
    Coming soon:    javascript, java, cpp, c, ruby, go, php, …
    """
    language = language.lower().strip()

    if language == "python":
        return _execute_python(code, stdin_data)

    COMING_SOON_LANGS = {
        "javascript": "Node.js",
        "java":       "Java JDK",
        "cpp":        "C++ / GCC",
        "c":          "C / GCC",
        "ruby":       "Ruby",
        "go":         "Go",
        "php":        "PHP",
        "typescript": "TypeScript / ts-node",
        "rust":       "Rust",
        "swift":      "Swift",
    }
    lang_name = COMING_SOON_LANGS.get(language, language.capitalize())
    return {
        "success":        False,
        "stdout":         "",
        "stderr":         "",
        "exit_code":      -1,
        "execution_time": 0,
        "coming_soon":    True,
        "message": (
            f"🚧 {lang_name} execution is coming soon!\n\n"
            f"The Programming Interactive Interface platform currently supports Python for real code execution.\n"
            f"Support for {lang_name} will be added in a future release.\n\n"
            f"In the meantime, you can:\n"
            f"  • Switch to Python using the language selector above\n"
            f"  • Use the AI Analysis button to review your {lang_name} code quality"
        ),
    }


def _execute_python(code: str, stdin_data: str) -> dict:
    """Run Python code in a temp file via subprocess."""

    # ── Security check ────────────────────────────────────────────────────────
    safe, reason = _is_safe_python(code)
    if not safe:
        return {
            "success":        False,
            "stdout":         "",
            "stderr":         f"⛔ Execution blocked: {reason}",
            "exit_code":      -1,
            "execution_time": 0,
        }

    # ── Write code to a temp file ────────────────────────────────────────────
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            suffix=".py",
            delete=False,
            encoding="utf-8",
        ) as tmp:
            tmp.write(code)
            tmp_path = tmp.name

        # ── Run via subprocess ───────────────────────────────────────────────
        # -u  = unbuffered stdout/stderr so we get all output even on crash
        # -W default = show all warnings (helps students learn)
        cmd = [sys.executable, "-u", "-W", "default", tmp_path]

        # Normalise stdin: always a string, always ends with newline if non-empty
        if stdin_data is None:
            stdin_data = ""
        stdin_str = str(stdin_data)
        if stdin_str and not stdin_str.endswith("\n"):
            stdin_str += "\n"

        start_time = time.perf_counter()

        proc = subprocess.run(
            cmd,
            input=stdin_str,
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS,
            encoding="utf-8",
            errors="replace",
        )

        elapsed = round(time.perf_counter() - start_time, 3)
        stdout  = proc.stdout or ""
        stderr  = proc.stderr or ""

        # ── Truncate very large outputs ──────────────────────────────────────
        if len(stdout) > MAX_OUTPUT_CHARS:
            stdout = stdout[:MAX_OUTPUT_CHARS] + f"\n\n… [output truncated at {MAX_OUTPUT_CHARS:,} characters]"
        if len(stderr) > MAX_OUTPUT_CHARS:
            stderr = stderr[:MAX_OUTPUT_CHARS] + f"\n\n… [stderr truncated at {MAX_OUTPUT_CHARS:,} characters]"

        # ── Enrich stderr: highlight the most relevant traceback line ────────
        if stderr and proc.returncode != 0:
            stderr = _enrich_traceback(stderr, tmp_path)

        return {
            "success":        proc.returncode == 0,
            "stdout":         stdout,
            "stderr":         stderr,
            "exit_code":      proc.returncode,
            "execution_time": elapsed,
        }

    except subprocess.TimeoutExpired:
        return {
            "success":        False,
            "stdout":         "",
            "stderr":         (
                f"⏱️ Execution timed out after {TIMEOUT_SECONDS} seconds.\n"
                f"Possible causes:\n"
                f"  • Infinite loop (while True without break)\n"
                f"  • Waiting for input() that was never provided\n"
                f"  • Very slow algorithm on large input"
            ),
            "exit_code":      -1,
            "execution_time": TIMEOUT_SECONDS,
        }
    except FileNotFoundError:
        return {
            "success":        False,
            "stdout":         "",
            "stderr":         "Python interpreter not found. Please check your installation.",
            "exit_code":      -1,
            "execution_time": 0,
        }
    except Exception as exc:
        logger.exception("Unexpected Python execution error")
        return {
            "success":        False,
            "stdout":         "",
            "stderr":         f"Internal executor error: {exc}",
            "exit_code":      -1,
            "execution_time": 0,
        }
    finally:
        if tmp_path:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass


def _enrich_traceback(stderr: str, tmp_path: str) -> str:
    """
    Replace the temp-file path in tracebacks with a clean label so
    students see  File "<your code>", line N  instead of a /tmp/… path.
    """
    if not tmp_path:
        return stderr
    # Normalise path separators and replace with friendly label
    clean_path = tmp_path.replace("\\", "/")
    stderr = stderr.replace(tmp_path, "<your code>")
    stderr = stderr.replace(clean_path, "<your code>")
    return stderr