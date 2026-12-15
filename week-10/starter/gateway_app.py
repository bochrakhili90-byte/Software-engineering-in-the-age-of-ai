"""AI-Native Teams — gateway + routing skeleton for Week 10.

Two tasks of different difficulty share one routing and fallback gateway.

Uses LiteLLM (https://docs.litellm.ai) as an OpenAI-compatible gateway across providers.
You may point EASY_MODEL at a local Ollama model and HARD_MODEL at a hosted one.

Setup:
    pip install -r requirements.txt
    ollama pull llama3.2:1b && ollama pull llama3.2:3b
Run:
    python gateway_app.py
"""
import os
import time
from dataclasses import dataclass

import litellm

EASY_MODEL = os.getenv("EASY_MODEL", "ollama/llama3.2:1b")
HARD_MODEL = os.getenv("HARD_MODEL", "ollama/llama3.2:3b")
FALLBACK_MODEL = os.getenv("FALLBACK_MODEL", EASY_MODEL)
TIMEOUT_SECONDS = 60


@dataclass(frozen=True)
class Completion:
    text: str
    served_model: str
    latency_seconds: float
    cost_usd: float | None


def _get_cost(response, model):
    if model.startswith(("ollama/", "ollama_chat/")):
        return 0.0
    try:
        return litellm.completion_cost(completion_response=response, model=model)
    except Exception:
        # Pricing can be unavailable. Do not misreport it as zero.
        return None


def complete(model: str, prompt: str, *, max_tokens: int | None = None) -> Completion:
    """Attempt primary once, and a distinct fallback at most once."""
    started = time.perf_counter()
    models = (model, FALLBACK_MODEL) if model != FALLBACK_MODEL else (model,)
    attempted_fallback = False
    for index, selected in enumerate(models):
        try:
            response = litellm.completion(
                model=selected,
                messages=[{"role": "user", "content": prompt}],
                timeout=TIMEOUT_SECONDS,
                num_retries=0,
                **({"max_tokens": max_tokens} if max_tokens is not None else {}),
            )
            text = response["choices"][0]["message"]["content"]
            if not isinstance(text, str) or not text.strip():
                raise ValueError("empty completion")
        except Exception:
            if index + 1 == len(models):
                raise
            attempted_fallback = True
            continue
        # If the primary failed, its usage is unknown unless the provider confirms
        # otherwise. Local-only attempts still have zero provider charges.
        cost = (
            None
            if attempted_fallback and not model.startswith(("ollama/", "ollama_chat/"))
            else _get_cost(response, selected)
        )
        return Completion(text.strip(), selected, time.perf_counter() - started, cost)
    raise AssertionError("no model configured")


def call_model(model: str, prompt: str) -> str:
    """Single gateway API for callers that only need completion text."""
    result = complete(model, prompt)
    print(f"requested={model} served={result.served_model} latency={result.latency_seconds:.2f}s")
    return result.text


def model_for(task: str) -> str:
    if task == "easy":
        return EASY_MODEL
    if task == "hard":
        return HARD_MODEL
    raise ValueError(f"unknown task: {task}")


def route(task: str, prompt: str) -> str:
    return call_model(model_for(task), prompt)


# --- The two tasks -----------------------------------------------------------------
def classify_sentiment(review: str) -> str:  # EASY
    return route("easy", f"Reply with one word (positive/negative/neutral): {review}")


def explain_bug(code: str) -> str:  # HARD
    return route("hard", f"Explain the bug in this code and suggest a fix:\n{code}")


if __name__ == "__main__":
    print(classify_sentiment("This product totally changed my morning routine!"))
    print(explain_bug("def avg(xs): return sum(xs) / len(xs)  # crashes on []"))
