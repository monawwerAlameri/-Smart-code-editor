"""
CodeSearchNet Python Dataset Loader
=====================================
Loads a sample of the CodeSearchNet Python test dataset and provides
token-based similarity search for code examples.

Used to:
  1. Enrich Llama analysis prompts with real-world similar Python functions
  2. Power the /api/ai/codesearch endpoint for "Similar Code Examples" feature
  3. Provide context-aware hints based on actual open-source Python code

Dataset path: CodeSearchNet/python/test.jsonl (50 MB — manageable for in-memory)
Max records loaded: MAX_SAMPLES (configurable)
"""

import json
import re
import logging
import pathlib
from typing import Optional

logger = logging.getLogger(__name__)

# ─── Config ───────────────────────────────────────────────────────────────────

DATASET_PATH = (
    pathlib.Path(__file__).parent.parent / "CodeSearchNet" / "python" / "test.jsonl"
)

MAX_SAMPLES = 8000      # cap for memory safety (~50 MB file, ~8k entries)
MIN_CODE_LEN = 30       # skip very short snippets
MAX_CODE_PREVIEW = 400  # chars to store per entry for display
MAX_DOC_PREVIEW = 200   # chars to store per docstring

# ─── In-memory cache ──────────────────────────────────────────────────────────

_CACHE: Optional[list] = None   # None = not loaded yet; [] = loaded but empty
_LOAD_ERROR: Optional[str] = None


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _tokenize(text: str) -> set:
    """Extract meaningful lowercase word tokens (length >= 3)."""
    return set(re.findall(r"\b[a-z_][a-z0-9_]{2,}\b", text.lower()))


def _jaccard(a: set, b: set) -> float:
    """Jaccard similarity between two token sets."""
    if not a or not b:
        return 0.0
    inter = len(a & b)
    union = len(a | b)
    return inter / union if union else 0.0


# ─── Dataset management ───────────────────────────────────────────────────────

def load_dataset() -> list:
    """
    Load and cache CodeSearchNet Python examples.
    Safe to call multiple times — loads only once.
    Returns the cached list (empty list if unavailable).
    """
    global _CACHE, _LOAD_ERROR

    if _CACHE is not None:
        return _CACHE

    if not DATASET_PATH.exists():
        _LOAD_ERROR = f"Dataset file not found: {DATASET_PATH}"
        logger.warning(_LOAD_ERROR)
        _CACHE = []
        return _CACHE

    logger.info(f"Loading CodeSearchNet Python dataset from {DATASET_PATH} ...")
    samples = []

    try:
        with open(DATASET_PATH, "r", encoding="utf-8", errors="replace") as fh:
            for i, line in enumerate(fh):
                if i >= MAX_SAMPLES:
                    break
                line = line.strip()
                if not line:
                    continue
                try:
                    obj = json.loads(line)
                    code = obj.get("code", "").strip()
                    if len(code) < MIN_CODE_LEN:
                        continue

                    docstring = (
                        obj.get("docstring")
                        or obj.get("original_docstring")
                        or ""
                    ).strip()
                    func_name = obj.get("func_name", "").strip()
                    repo      = obj.get("repo", "").strip()

                    samples.append({
                        "func_name": func_name,
                        "docstring": docstring[:MAX_DOC_PREVIEW],
                        "code":      code[:MAX_CODE_PREVIEW],
                        "repo":      repo,
                        "tokens":    _tokenize(code + " " + docstring),
                    })
                except (json.JSONDecodeError, KeyError, TypeError):
                    continue

    except Exception as exc:
        _LOAD_ERROR = str(exc)
        logger.error(f"Failed to load CodeSearchNet dataset: {exc}")
        _CACHE = []
        return _CACHE

    _CACHE = samples
    logger.info(f"Loaded {len(samples)} CodeSearchNet Python examples into memory.")
    return _CACHE


def find_similar(code: str, top_k: int = 3, min_similarity: float = 0.04) -> list:
    """
    Find the top-K most similar Python functions from CodeSearchNet.

    Args:
        code:           The user's Python code snippet.
        top_k:          Maximum number of results to return.
        min_similarity: Minimum Jaccard similarity threshold (0-1).

    Returns:
        List of dicts:
          { func_name, docstring, code_preview, repo, similarity_percent }
    """
    dataset = load_dataset()
    if not dataset:
        return []

    query_tokens = _tokenize(code)
    if not query_tokens:
        return []

    scored = []
    for entry in dataset:
        sim = _jaccard(query_tokens, entry["tokens"])
        if sim >= min_similarity:
            scored.append((sim, entry))

    scored.sort(key=lambda x: x[0], reverse=True)

    results = []
    for sim, entry in scored[:top_k]:
        results.append({
            "func_name":          entry["func_name"],
            "docstring":          entry["docstring"],
            "code_preview":       entry["code"],
            "repo":               entry["repo"],
            "similarity_percent": round(sim * 100, 1),
        })
    return results


def dataset_info() -> dict:
    """Return status information about the loaded dataset."""
    return {
        "available": DATASET_PATH.exists(),
        "loaded":    _CACHE is not None,
        "size":      len(_CACHE) if _CACHE is not None else 0,
        "path":      str(DATASET_PATH),
        "error":     _LOAD_ERROR,
    }
