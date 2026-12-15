# Week 10 verification

20 real local requests; the first call on each route may include model load time.

| Route | Recorded inputs | Mean wall latency | Median wall latency | Provider fee/request |
| --- | ---: | ---: | ---: | ---: |
| easy (ollama/llama3.2:1b) | 10 | 1.23 s | 0.28 s | $0.00 |
| hard (ollama/llama3.2:3b) | 10 | 8.20 s | 7.16 s | $0.00 |

Manual sentiment check: 6/10 easy labels matched the reference after case and trailing-period normalization. Raw requested and served model IDs, outputs, and latencies are in the accompanying CSV when results are available.

Recommendation: use the small model for clear positive/negative language, but don't ship it for all reviews on this evidence. Add neutral examples and test on new examples; if confidence is low or labels are invalid, use the larger model or ask for review. Use the larger model for bug explanations and validate the proposed fix with tests. Some answers may be cut short by the benchmark's response cap (8 easy, 60 hard tokens).

Both tested models are local, so provider fees are $0 for both the routed and always-large policies; claiming a percentage saving against a $0 baseline would be misleading. No cloud spending or always-large latency measurements were performed. Five unit tests used mocked provider responses to verify fallback behavior separately.

Student reflection: add what you noticed about the quality–latency tradeoff after reviewing the actual outputs.

## Examples to review

- Case 6 should identify the missing key's `KeyError` and suggest `d.get(key)`. The model mistakenly said the original already returns `None`.
- Case 8 should call the method (`x.lower()`), rather than return bound methods. The model did not give the correct fix.
- Case 9 should address integer truncation from `//` as well as zero division. The model only mentioned division by zero.
- Case 10 raises `ValueError` for `int("")`, not `TypeError` as stated by the model.
