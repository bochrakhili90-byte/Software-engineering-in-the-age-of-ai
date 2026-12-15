# Week 3B: Support-desk prompting
Only the prompt/schema TODOs and the retrieval TODO changed; the starter assertions and required model were left intact.

```sh
ollama serve
```

In another terminal:
```sh
ollama pull llama3.1:8b
python -m pip install ollama
python k_shot_prompting.py
python chain_of_thought.py
python tool_calling.py
python rag.py
```

Check each script's printed results. The starter scripts print PASS/FAIL but do not consistently use process exit status to signal failure.
