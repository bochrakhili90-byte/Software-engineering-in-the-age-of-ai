# LLM Gateway & Routing

Two LLM tasks (sentiment classification and bug explanation) use the same LiteLLM gateway, with task routing and a bounded fallback.

## Setup

    pip install -r requirements.txt

## Local no-key configuration

Start Ollama on localhost, and pull the two default models:

```bash
ollama pull llama3.2:1b
ollama pull llama3.2:3b
python gateway_app.py
python -m unittest -v
python benchmark.py > routed.csv
# Optional comparison on the identical 20 inputs:
python benchmark.py --always-hard > baseline.csv
```

Override `EASY_MODEL`, `HARD_MODEL` and `FALLBACK_MODEL` in the environment
using [LiteLLM model IDs](https://docs.litellm.ai/docs/providers). Put hosted
provider credentials in environment variables, never in source or logs.
Hosted requests may incur charges. The fallback only runs after an actual
failure and does not repeat a model already attempted for the request.

The CSV records per-input wall latency, requested and served model, provider
cost where available (blank means unknown) and the actual response. Local
calls are $0 **in provider charges**, not zero compute cost. Check sentiment
labels and whether bug explanations are correct before recommending a route.
Compare average latency and cost by task. Where baseline price is nonzero,
calculate savings as `(baseline - routed) / baseline`; for two entirely local
routes there is no dollar saving against a zero-cost baseline.
