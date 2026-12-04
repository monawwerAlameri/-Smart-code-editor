"""
Programming Interactive Interface AI Code Analyzer using CodeBERT
Uses microsoft/codebert-base for code understanding, similarity and analysis.
"""

import re
import time
import logging
from typing import Optional

logger = logging.getLogger(__name__)

# ─── Lazy-load heavy ML dependencies ─────────────────────────────────────────
_tokenizer = None
_model = None
_model_loaded = False
_model_error: Optional[str] = None

MODEL_NAME = "microsoft/codebert-base"


def _load_model():
    """Load CodeBERT model lazily on first use."""
    global _tokenizer, _model, _model_loaded, _model_error
    if _model_loaded:
        return _model_error is None

    try:
        import torch
        from transformers import AutoTokenizer, AutoModel

        logger.info(f"Loading CodeBERT model: {MODEL_NAME} ...")
        start = time.time()

        _tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
        _model = AutoModel.from_pretrained(MODEL_NAME)
        _model.eval()

        elapsed = time.time() - start
        logger.info(f"CodeBERT loaded in {elapsed:.1f}s")
        _model_loaded = True
        return True

    except Exception as exc:
        _model_error = str(exc)
        _model_loaded = True          # mark as attempted
        logger.error(f"Failed to load CodeBERT: {exc}")
        return False


# ─── Static rule-based analysis (always available, no GPU needed) ─────────────

_RULES = {
    "python": [
        {
            "pattern": r"\beval\s*\(",
            "severity": "high",
            "message": "Avoid using eval() — it is a security risk and can execute arbitrary code.",
        },
        {
            "pattern": r"\bexec\s*\(",
            "severity": "high",
            "message": "Avoid exec() — prefer explicit code paths.",
        },
        {
            "pattern": r"except\s*:",
            "severity": "medium",
            "message": "Bare 'except:' catches everything including KeyboardInterrupt. Specify the exception type.",
        },
        {
            "pattern": r"import \*",
            "severity": "medium",
            "message": "Wildcard imports (import *) pollute the namespace. Import only what you need.",
        },
        {
            "pattern": r"print\s*\(",
            "severity": "low",
            "message": "Consider using logging instead of print() for production code.",
        },
        {
            "pattern": r"TODO|FIXME|HACK",
            "severity": "low",
            "message": "Found TODO/FIXME/HACK comment — remember to address it before shipping.",
        },
        {
            "pattern": r"password\s*=\s*['\"][^'\"]+['\"]",
            "severity": "high",
            "message": "Hard-coded password detected. Use environment variables or a secrets manager.",
        },
        {
            "pattern": r"if __name__\s*==\s*['\"]__main__['\"]",
            "severity": "low",
            "message": "Good practice: using if __name__ == '__main__' guard.",
        },
    ],
    "javascript": [
        {
            "pattern": r"\beval\s*\(",
            "severity": "high",
            "message": "eval() is dangerous — use JSON.parse() or Function() instead.",
        },
        {
            "pattern": r"var\s+",
            "severity": "low",
            "message": "Prefer 'const' or 'let' over 'var' for better scoping.",
        },
        {
            "pattern": r"==(?!=)",
            "severity": "medium",
            "message": "Use '===' (strict equality) instead of '==' to avoid type coercion bugs.",
        },
        {
            "pattern": r"console\.log\(",
            "severity": "low",
            "message": "Remove console.log() before committing to production.",
        },
        {
            "pattern": r"innerHTML\s*=",
            "severity": "medium",
            "message": "Setting innerHTML directly may lead to XSS. Use textContent or DOMPurify.",
        },
    ],
    "java": [
        {
            "pattern": r"System\.out\.print",
            "severity": "low",
            "message": "Use a proper logging framework (e.g., SLF4J) instead of System.out.",
        },
        {
            "pattern": r"catch\s*\(\s*Exception\s+",
            "severity": "medium",
            "message": "Catching generic Exception hides bugs. Catch specific exception types.",
        },
        {
            "pattern": r"\.equals\(null\)",
            "severity": "high",
            "message": "Calling .equals(null) will always return false. Use == null.",
        },
    ],
    "cpp": [
        {
            "pattern": r"gets\s*\(",
            "severity": "high",
            "message": "gets() is unsafe and removed in C11. Use fgets() instead.",
        },
        {
            "pattern": r"scanf\s*\(\s*\"%s\"",
            "severity": "high",
            "message": "Unbounded scanf(\"%s\") can overflow. Use scanf(\"%255s\") with a width limit.",
        },
        {
            "pattern": r"using namespace std;",
            "severity": "low",
            "message": "'using namespace std;' is fine in small projects but can cause naming conflicts in large codebases.",
        },
    ],
    "html": [
        {
            "pattern": r"onclick=\".*eval\(",
            "severity": "high",
            "message": "eval() inside event handlers is a security risk.",
        },
    ],
}


def _static_analysis(code: str, language: str) -> list:
    """Run lightweight regex-based checks and return a list of issues."""
    issues = []
    rules = _RULES.get(language, _RULES.get("python", []))

    for rule in rules:
        if re.search(rule["pattern"], code, re.IGNORECASE | re.MULTILINE):
            issues.append({
                "severity": rule["severity"],
                "message": rule["message"],
            })
    return issues


# ─── CodeBERT-powered features ────────────────────────────────────────────────

def _get_embedding(code: str):
    """Return the mean-pooled embedding for a code snippet."""
    import torch
    inputs = _tokenizer(
        code,
        return_tensors="pt",
        truncation=True,
        max_length=512,
        padding=True,
    )
    with torch.no_grad():
        outputs = _model(**inputs)
    # Mean-pool over the token dimension
    embedding = outputs.last_hidden_state.mean(dim=1).squeeze()
    return embedding


def _cosine_similarity(a, b) -> float:
    import torch
    return float(
        torch.nn.functional.cosine_similarity(a.unsqueeze(0), b.unsqueeze(0)).item()
    )


def _compute_code_quality_score(code: str, language: str, issues: list) -> float:
    """
    Score from 0-100 using a combination of:
    - Static issue count and severity
    - CodeBERT embedding coherence (optional)
    """
    # Base score
    score = 100.0

    # Deduct for issues
    deductions = {"high": 20, "medium": 10, "low": 3}
    for issue in issues:
        score -= deductions.get(issue["severity"], 5)

    # Ensure score is within 0-100
    score = max(0.0, min(100.0, score))
    return round(score, 1)


# ─── Public API ───────────────────────────────────────────────────────────────

def analyze_code(code: str, language: str = "python") -> dict:
    """
    Main entry point for AI code analysis.
    Returns a structured analysis report.
    """
    if not code or not code.strip():
        return {
            "success": False,
            "error": "No code provided.",
        }

    language = language.lower().strip()

    # --- Static Analysis (always runs) ---
    issues = _static_analysis(code, language)

    # --- CodeBERT Analysis (if model available) ---
    codebert_info = {"available": False, "score_boost": 0}
    model_ok = _load_model()

    if model_ok:
        try:
            embedding = _get_embedding(code)
            # Embed a "clean" reference snippet to measure similarity
            reference = {
                "python": "def solve(n):\n    result = []\n    for i in range(n):\n        result.append(i)\n    return result",
                "javascript": "function solve(n) {\n  const result = [];\n  for (let i = 0; i < n; i++) result.push(i);\n  return result;\n}",
            }.get(language, "")

            if reference:
                ref_emb = _get_embedding(reference)
                sim = _cosine_similarity(embedding, ref_emb)
                codebert_info = {
                    "available": True,
                    "coherence_score": round(sim * 100, 1),
                    "note": "Measured via CodeBERT (microsoft/codebert-base) embedding similarity.",
                }
        except Exception as exc:
            logger.warning(f"CodeBERT inference failed: {exc}")

    # Compute overall quality score
    quality_score = _compute_code_quality_score(code, language, issues)

    # Classify issues
    high   = [i for i in issues if i["severity"] == "high"]
    medium = [i for i in issues if i["severity"] == "medium"]
    low    = [i for i in issues if i["severity"] == "low"]

    # Generate recommendations
    recommendations = _generate_recommendations(code, language, issues)

    return {
        "success": True,
        "language": language,
        "quality_score": quality_score,
        "issues": {
            "total": len(issues),
            "high": high,
            "medium": medium,
            "low": low,
        },
        "recommendations": recommendations,
        "codebert": codebert_info,
        "summary": _generate_summary(quality_score, issues, language),
    }


def _generate_recommendations(code: str, language: str, issues: list) -> list:
    """Generate actionable improvement tips based on analysis."""
    recs = []
    has_high = any(i["severity"] == "high" for i in issues)
    has_medium = any(i["severity"] == "medium" for i in issues)

    lines = code.strip().split("\n")
    line_count = len(lines)

    if has_high:
        recs.append("🚨 Fix all HIGH severity issues first — they are security or correctness risks.")
    if has_medium:
        recs.append("⚠️ Address MEDIUM severity issues to improve code reliability.")

    if language == "python":
        if "def " not in code and line_count > 10:
            recs.append("📦 Consider refactoring your code into functions for better reusability.")
        if '"""' not in code and "'''" not in code and line_count > 5:
            recs.append("📝 Add docstrings to your functions to document their purpose.")
        if "try" not in code and line_count > 10:
            recs.append("🛡️ Add error handling (try/except) for robust code.")

    elif language == "javascript":
        if "async" not in code and "fetch" in code:
            recs.append("⚡ Use async/await for cleaner asynchronous code.")
        if "const " not in code and "let " not in code:
            recs.append("🔑 Replace 'var' with 'const'/'let' for proper block scoping.")

    if not recs:
        recs.append("✅ Your code looks clean! Keep up the good work.")

    return recs


def _generate_summary(score: float, issues: list, language: str) -> str:
    """Generate a human-readable summary of the analysis."""
    total = len(issues)
    highs = sum(1 for i in issues if i["severity"] == "high")

    if score >= 90:
        quality = "Excellent"
        emoji   = "🌟"
    elif score >= 75:
        quality = "Good"
        emoji   = "✅"
    elif score >= 55:
        quality = "Fair"
        emoji   = "⚠️"
    else:
        quality = "Needs Improvement"
        emoji   = "🚨"

    parts = [f"{emoji} Code quality: {quality} ({score}/100)."]

    if total == 0:
        parts.append("No issues found.")
    else:
        parts.append(f"Found {total} issue(s)")
        if highs:
            parts.append(f"including {highs} critical one(s) that should be fixed immediately.")

    return " ".join(parts)


def check_similarity(code1: str, code2: str) -> dict:
    """
    Compare two code snippets using CodeBERT embeddings.
    Returns a similarity score between 0 and 1.
    """
    if not _load_model():
        return {"success": False, "error": "CodeBERT model not available."}
    try:
        e1 = _get_embedding(code1)
        e2 = _get_embedding(code2)
        sim = _cosine_similarity(e1, e2)
        return {
            "success": True,
            "similarity": round(sim, 4),
            "similarity_percent": round(sim * 100, 1),
            "verdict": "High similarity" if sim > 0.85 else "Moderate similarity" if sim > 0.6 else "Low similarity",
        }
    except Exception as exc:
        return {"success": False, "error": str(exc)}
