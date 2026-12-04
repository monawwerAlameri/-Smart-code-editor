"""
Programming Interactive Interface AI Analyzer — Llama Edition  (v4 — Ultra-Strict Tutor Prompt)
=========================================================================
Primary AI: Llama 3 via Ollama local API (http://localhost:11434)
Fallback:   Static rule-based analysis (always available)

CHANGES IN v4:
  • _build_prompt() tutor contract tightened further:
      ─ NEW: Rule 0 — "You are NEVER allowed to write corrected code."
             This is stated BEFORE any other rules so the model internalizes it first.
      ─ NEW: Explicit "FORBIDDEN PATTERNS" list (full function, corrected line,
             replacement block, working solution). Model told to STOP and say
             "Think about how you might fix this" instead.
      ─ NEW: Rule reinforces output FORMAT with worked examples of good vs bad hints.
      ─ temperature lowered to 0.10 (more deterministic, less creative/solution-giving)
      ─ num_predict kept at 450 (focused, concise answers)
  • All other public APIs (analyze_code, check_similarity) unchanged.
  • Comments updated to reflect v4 philosophy.
"""

import re
import time
import json
import logging
import urllib.request
import urllib.error
from typing import Optional

from ai.codesearch_loader import find_similar, dataset_info, load_dataset

logger = logging.getLogger(__name__)

# ─── Config ───────────────────────────────────────────────────────────────────
OLLAMA_URL       = "http://localhost:8080/completion"
OLLAMA_MODEL     = "gemma"      # name doesn't matter for llama.cpp /completion endpoint
OLLAMA_TIMEOUT   = 60           # seconds to wait for AI
OLLAMA_AVAILABLE = None         # cached: None=unchecked, True/False
_LAST_CHECK_TIME = 0            # timestamp of last connectivity check


# ─── AI connectivity (llama.cpp server) ───────────────────────────────────────

def _check_ollama() -> bool:
    """Check whether local AI Server is reachable. Re-checks every 30 seconds."""
    import time, socket
    global OLLAMA_AVAILABLE, _LAST_CHECK_TIME
    
    now = time.time()
    # Re-check every 30 seconds, or on first call
    if OLLAMA_AVAILABLE is not None and (now - _LAST_CHECK_TIME) < 30:
        return OLLAMA_AVAILABLE
    
    _LAST_CHECK_TIME = now
    try:
        with socket.create_connection(("127.0.0.1", 8080), timeout=2):
            OLLAMA_AVAILABLE = True
    except Exception:
        OLLAMA_AVAILABLE = False
            
    logger.info(f"Local AI Server status: {'online' if OLLAMA_AVAILABLE else 'offline'}")
    return OLLAMA_AVAILABLE


def _call_llama(prompt: str) -> Optional[str]:
    """
    Send a prompt to llama.cpp server and return the full response text.
    """
    if not _check_ollama():
        return None

    # llama.cpp /completion endpoint format
    payload = json.dumps({
        "prompt": prompt,
        "temperature": 0.10,
        "n_predict": 450,
        "stop": ["</s>", "<|im_end|>", "<|endoftext|>", "<end_of_turn>"]
    }).encode("utf-8")

    try:
        req = urllib.request.Request(
            OLLAMA_URL,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=OLLAMA_TIMEOUT) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data.get("content", "").strip()
    except urllib.error.URLError as exc:
        logger.warning(f"AI Server request failed: {exc}")
        global OLLAMA_AVAILABLE
        OLLAMA_AVAILABLE = False
        return None
    except Exception as exc:
        logger.warning(f"AI Server unexpected error: {exc}")
        return None


# ─── Static rule-based analysis (Python-focused) ─────────────────────────────

PYTHON_RULES = [
    {
        "pattern": r"\beval\s*\(",
        "severity": "high",
        "message": "Avoid eval() — it executes arbitrary code and is a security risk.",
    },
    {
        "pattern": r"\bexec\s*\(",
        "severity": "high",
        "message": "Avoid exec() — prefer explicit, readable code paths.",
    },
    {
        "pattern": r"password\s*=\s*['\"][^'\"]+['\"]",
        "severity": "high",
        "message": "Hard-coded password detected. Use environment variables or a secrets manager.",
    },
    {
        "pattern": r"except\s*:",
        "severity": "medium",
        "message": "Bare 'except:' catches everything incl. KeyboardInterrupt. Specify the exception type.",
    },
    {
        "pattern": r"import \*",
        "severity": "medium",
        "message": "Wildcard imports pollute the namespace. Import only what you need.",
    },
    {
        "pattern": r"\bprint\s*\(",
        "severity": "low",
        "message": "Consider using the 'logging' module instead of print() for production code.",
    },
    {
        "pattern": r"TODO|FIXME|HACK",
        "severity": "low",
        "message": "Found a TODO/FIXME/HACK comment — address it before shipping.",
    },
    {
        "pattern": r"def\s+\w+\s*\([^)]*\)\s*:\s*\n\s*(pass|\.\.\.)\s*$",
        "severity": "low",
        "message": "Found an empty function body. Implement the function logic.",
    },
    {
        "pattern": r"if __name__\s*==\s*['\"]__main__['\"]",
        "severity": "low",
        "message": "Good practice: using if __name__ == '__main__' guard (informational).",
    },
]


import ast

def _static_analysis(code: str) -> list:
    """Run regex-based static analysis and return a list of issues."""
    issues = []
    
    # Let's verify syntax first!
    try:
        ast.parse(code)
    except SyntaxError as e:
        issues.append({
            "severity": "high",
            "message":  f"SyntaxError on line {e.lineno}: {e.msg} - Fix this to allow your code to run.",
        })
        
    for rule in PYTHON_RULES:
        if re.search(rule["pattern"], code, re.IGNORECASE | re.MULTILINE):
            issues.append({
                "severity": rule["severity"],
                "message":  rule["message"],
            })
    return issues


def _quality_score(issues: list) -> float:
    deductions = {"high": 20, "medium": 10, "low": 3}
    score = 100.0
    for issue in issues:
        score -= deductions.get(issue["severity"], 5)
    return round(max(0.0, min(100.0, score)), 1)


def _summary(score: float, issues: list) -> str:
    total = len(issues)
    highs = sum(1 for i in issues if i["severity"] == "high")

    if score >= 90:
        quality, emoji = "Excellent", "🌟"
    elif score >= 75:
        quality, emoji = "Good", "✅"
    elif score >= 55:
        quality, emoji = "Fair", "⚠️"
    else:
        quality, emoji = "Needs Improvement", "🚨"

    parts = [f"{emoji} Code quality: {quality} ({score}/100)."]
    if total == 0:
        parts.append("No static issues found.")
    else:
        parts.append(f"Found {total} issue(s).")
        if highs:
            parts.append(f"Fix the {highs} critical issue(s) immediately.")
    return " ".join(parts)


def _recommendations(code: str, issues: list) -> list:
    recs = []
    has_high   = any(i["severity"] == "high"   for i in issues)
    has_medium = any(i["severity"] == "medium"  for i in issues)
    lines      = code.strip().split("\n")
    line_count = len(lines)

    if has_high:
        recs.append("🚨 Fix all HIGH severity issues first — they are security or correctness risks.")
    if has_medium:
        recs.append("⚠️ Address MEDIUM severity issues to improve reliability.")

    if "def " not in code and line_count > 10:
        recs.append("📦 Refactor your code into functions for better reusability.")
    if '"""' not in code and "'''" not in code and line_count > 5:
        recs.append("📝 Add docstrings to your functions to document their purpose.")
    if "try" not in code and line_count > 10:
        recs.append("🛡️ Add error handling (try/except) for robust code.")
    if not recs:
        recs.append("✅ Your code looks clean! Keep up the good work.")
    return recs


# ─── Ultra-Strict Tutor Prompt Builder (v4) ──────────────────────────────────
#
# PHILOSOPHY:
#   The prompt structure puts the ABSOLUTE PROHIBITION first (Rule 0) so the
#   language model sees it before any other instruction. Research shows models
#   are more likely to obey constraints that appear early in the prompt.
#
#   The "FORBIDDEN PATTERNS" section gives the model concrete examples of what
#   it must NEVER output, making the constraint behavioral rather than abstract.
#
#   The "GOOD vs BAD HINT" example table gives the model a reference anchor
#   so it calibrates what "guiding without solving" looks like in practice.

def _build_prompt(code: str, static_issues: list, similar_examples: list = None) -> str:
    """
    Build an ultra-strict Socratic tutor prompt.

    The model receives:
      - Rule 0: Absolute prohibition on writing any corrected code
      - FORBIDDEN PATTERNS: Concrete examples of output that is not allowed
      - GOOD vs BAD HINT: One example pair showing guiding vs solving style
      - The 9-rule STRICT TUTOR CONTRACT
      - Static issues already found (do not repeat)
      - The student's code annotated with line numbers
      - Optional: similar function names as conceptual inspiration
    """
    # ── Format static issues context ───────────────────────────────────────────
    if static_issues:
        issues_lines = "\n".join(
            f"  [{i['severity'].upper()}] {i['message']}"
            for i in static_issues
        )
    else:
        issues_lines = "  None — static analysis found no problems."

    # ── Annotate code with 1-based line numbers ────────────────────────────────
    numbered_code = "\n".join(
        f"{idx + 1:>3} | {line}"
        for idx, line in enumerate(code.splitlines())
    )

    # ── Optional: real-world function names as conceptual inspiration ──────────
    # Deliberately share ONLY names and docstring — never code — to block copy.
    inspiration = ""
    if similar_examples:
        snippets = []
        for ex in similar_examples[:2]:
            name = ex.get("func_name", "")
            doc  = (ex.get("docstring") or "").strip().split("\n")[0][:80]
            sim  = ex.get("similarity_percent", 0)
            if name:
                line = f"  • {name}()"
                if doc:
                    line += f' — "{doc}"  ({sim}% similar)'
                snippets.append(line)
        if snippets:
            inspiration = (
                "\n\nCONCEPTUAL INSPIRATION (reference concepts only — NEVER copy code):\n"
                + "\n".join(snippets)
            )

    # ── Build the full prompt ──────────────────────────────────────────────────
    return f"""You are a warm, patient Python tutor helping a student learn to code.

╔══════════════════════════════════════════════════════════════════════╗
║  ⚠️  RULE 0 — ABSOLUTE PROHIBITION (read this first)                ║
║                                                                      ║
║  You are NEVER, under any circumstance, allowed to:                  ║
║    • Write corrected code, even one line                             ║
║    • Write a fixed version of a function or block                    ║
║    • Show what the correct output "should look like" in code         ║
║    • Provide working code examples as suggestions                    ║
║                                                                      ║
║  If you feel tempted to write code — STOP. Instead, write:          ║
║    "Think about how you might approach this."                        ║
╚══════════════════════════════════════════════════════════════════════╝

╔══════════════════════════════════════════════════════════════════════╗
║  FORBIDDEN OUTPUT PATTERNS (never produce these)                     ║
╠══════════════════════════════════════════════════════════════════════╣
║  ✗  "Here is the corrected version: def foo(x): return x * 2"       ║
║  ✗  "Change line 5 to: result = value + 1"                           ║
║  ✗  "The fix is: except ValueError:"                                 ║
║  ✗  "Try this: import os; os.path.join(...)"                         ║
║  ✗  Any multi-line code block (even in a 'for example' context)      ║
╚══════════════════════════════════════════════════════════════════════╝

╔══════════════════════════════════════════════════════════════════════╗
║  GOOD vs BAD HINT EXAMPLE                                           ║
╠══════════════════════════════════════════════════════════════════════╣
║  BAD  → "On line 3, change `except:` to `except ValueError:`"       ║
║  GOOD → "On line 3, think about which specific error type your code  ║
║           could raise. What happens if you catch only that one?"     ║
╚══════════════════════════════════════════════════════════════════════╝

╔══════════════════════════════════════════════════════════════════════╗
║              STRICT TUTOR CONTRACT — 9 RULES                         ║
╠══════════════════════════════════════════════════════════════════════╣
║ 1. NEVER write the corrected code, function, or full line.           ║
║    Your job is to guide — not to solve. (See Rule 0 above.)          ║
║ 2. Give AT MOST 2 hints. Each = 1–3 short sentences.                 ║
║ 3. Always say "On line N, …" when referencing specific code lines.   ║
║ 4. Use plain language. No jargon. Speak to a beginner.               ║
║ 5. Use ONLY guiding phrases:                                         ║
║      "Think about…"  "Consider…"  "What happens if…"                ║
║      "Have you thought about…"  "Can you identify why…"             ║
║ 6. If the code looks good → praise warmly + give ONE small           ║
║    "level-up" challenge (e.g., "Try adding type hints").             ║
║ 7. You may use at most ONE inline `identifier` per response.         ║
║    It must be ≤ 1 word — a name, never a full statement.             ║
║ 8. Format your response EXACTLY like this (these labels are required):║
║                                                                      ║
║      SUMMARY: <1 sentence — what does this code do?>                ║
║      HINTS: <hint 1 — pointing to concept, not solution>            ║
║             <hint 2 — optional, only if there is a second issue>     ║
║      TRY THIS: <one concrete next action the student can take>       ║
║                                                                      ║
║ 9. Do NOT repeat the static issues listed below.                     ║
║    Add ONLY new observations not already covered.                    ║
╚══════════════════════════════════════════════════════════════════════╝

STATIC ISSUES ALREADY REPORTED (do not repeat — add new insights only):
{issues_lines}
{inspiration}

STUDENT'S PYTHON CODE (line numbers shown for easy reference):
{numbered_code}

YOUR TUTOR RESPONSE (follow the contract above exactly — no code, no solutions):"""


# ─── Public API ───────────────────────────────────────────────────────────────

def analyze_code(code: str, language: str = "python") -> dict:
    """
    Main entry point for AI code analysis.
    Only Python is supported. Other languages return a 'coming soon' message.
    """
    if not code or not code.strip():
        return {"success": False, "error": "No code provided."}

    language = language.lower().strip()

    # Only Python is fully supported
    if language != "python":
        return {
            "success": True,
            "language": language,
            "quality_score": 0,
            "issues": {"total": 0, "high": [], "medium": [], "low": []},
            "recommendations": [],
            "llama": {"available": False, "note": "Coming soon for this language."},
            "llama_insight": None,
            "summary": f"🚧 AI analysis for '{language}' is coming soon. Currently only Python is supported.",
        }

    # 1. Static analysis (always runs)
    issues       = _static_analysis(code)
    score        = _quality_score(issues)
    summary_text = _summary(score, issues)
    recs         = _recommendations(code, issues)

    high   = [i for i in issues if i["severity"] == "high"]
    medium = [i for i in issues if i["severity"] == "medium"]
    low    = [i for i in issues if i["severity"] == "low"]

    # 2. CodeSearchNet — find similar real-world Python functions
    similar_examples = []
    codesearch_info  = {"available": False, "note": "Dataset not loaded."}
    try:
        similar_examples = find_similar(code, top_k=3)
        info = dataset_info()
        codesearch_info = {
            "available": info.get("available", False),
            "loaded":    info.get("loaded", False),
            "size":      info.get("size", 0),
            "matches":   len(similar_examples),
        }
    except Exception as exc:
        logger.warning(f"CodeSearchNet lookup failed: {exc}")
        codesearch_info = {"available": False, "note": str(exc)}

    # 3. Llama tutor analysis (if Ollama is online)
    llama_info    = {"available": False}
    llama_insight = None

    if _check_ollama():
        prompt   = _build_prompt(code, issues, similar_examples)
        response = _call_llama(prompt)
        if response:
            llama_info = {
                "available": True,
                "model":     OLLAMA_MODEL,
                "note":      "Tutor powered by Local AI via llama.cpp",
            }
            llama_insight = response
        else:
            llama_info = {
                "available": False,
                "note":      "Local AI model responded with empty output.",
            }
    else:
        llama_info = {
            "available": False,
            "note":      "Local AI server offline. Start server on port 8080.",
        }

    return {
        "success":          True,
        "language":         language,
        "quality_score":    score,
        "issues": {
            "total":  len(issues),
            "high":   high,
            "medium": medium,
            "low":    low,
        },
        "recommendations":  recs,
        "llama":            llama_info,
        "llama_insight":    llama_insight,
        "summary":          summary_text,
        "similar_examples": similar_examples,
        "codesearch":       codesearch_info,
    }

def ai_autocomplete(code_before_cursor: str) -> str:
    """GitHub Copilot style inline ghost text continuation generator."""
    if not _check_ollama() or not code_before_cursor.strip():
        return ""
        
    prompt_text = (
        "<start_of_turn>user\n"
        "You are an AI code autocomplete engine. Your task is to continue the code snippet below EXACTLY where it leaves off.\n"
        "- Reply ONLY with the direct continuation of the code.\n"
        "- DO NOT wrap the code in markdown (no ```).\n"
        "- DO NOT write any explanations.\n"
        "- DO NOT repeat the code that is already written.\n\n"
        f"CODE TO CONTINUE:\n{code_before_cursor}\n<end_of_turn>\n<start_of_turn>model\n"
    )

    payload = json.dumps({
        "prompt": prompt_text,
        "temperature": 0.1,
        "n_predict": 20,  # Short snippets (one line usually) = super fast completion
        "stop": ["</s>", "<start_of_turn>", "<end_of_turn>", "\n\n"]
    }).encode("utf-8")

    try:
        req = urllib.request.Request(
            OLLAMA_URL,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=8.0) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data.get("content", "")
    except Exception as exc:
        logger.warning(f"AI Autocomplete error: {exc}")
        return ""

def check_similarity(code1: str, code2: str) -> dict:
    """
    Compare two Python snippets using Llama (semantic) or fallback Jaccard.
    Unchanged from v3.
    """
    if not _check_ollama():
        tokens1 = set(re.findall(r"\w+", code1))
        tokens2 = set(re.findall(r"\w+", code2))
        if not tokens1 and not tokens2:
            return {"success": True, "similarity": 0, "similarity_percent": 0, "verdict": "Empty code"}
        intersection = len(tokens1 & tokens2)
        union        = len(tokens1 | tokens2)
        sim          = intersection / union if union else 0
        return {
            "success":            True,
            "similarity":         round(sim, 4),
            "similarity_percent": round(sim * 100, 1),
            "verdict":            "High similarity" if sim > 0.85 else "Moderate" if sim > 0.5 else "Low similarity",
            "method":             "token_jaccard (Ollama offline)",
        }

    prompt = f"""Compare the following two Python code snippets and return a JSON object with:
- "similarity_percent": integer from 0 to 100
- "verdict": one of "Very Similar", "Moderately Similar", "Different"
- "explanation": one sentence

Snippet A:
{code1}

Snippet B:
{code2}

Respond with ONLY valid JSON, no explanation outside the JSON.
"""
    response = _call_llama(prompt)
    if not response:
        return {"success": False, "error": "Llama did not respond."}

    try:
        match = re.search(r"\{.*?\}", response, re.DOTALL)
        if match:
            data = json.loads(match.group(0))
            pct  = float(data.get("similarity_percent", 50))
            return {
                "success":            True,
                "similarity":         round(pct / 100, 4),
                "similarity_percent": pct,
                "verdict":            data.get("verdict", "Unknown"),
                "explanation":        data.get("explanation", ""),
                "method":             f"llama ({OLLAMA_MODEL})",
            }
    except (json.JSONDecodeError, ValueError):
        pass

    return {"success": False, "error": "Could not parse Llama response.", "raw": response}