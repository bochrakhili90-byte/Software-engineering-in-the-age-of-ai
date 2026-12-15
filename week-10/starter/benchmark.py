"""Run and record 20 genuine provider requests; no simulated metrics."""
import argparse
import csv
import sys

from gateway_app import complete, model_for


REVIEWS = [
    "Perfect fit and arrived early.", "It broke the first day.",
    "The package arrived on Tuesday.", "The staff were patient and helpful.",
    "The battery dies in an hour.", "It comes in a plain box.",
    "Excellent build quality at a fair price.", "My order was never delivered.",
    "The item weighs 400 grams.", "I'd happily order this again.",
]
SNIPPETS = [
    "def avg(xs): return sum(xs) / len(xs)  # crashes on []",
    "def add(x, bucket=[]): bucket.append(x); return bucket",
    "def first(xs): return xs[1]",
    "def count_to(n): return list(range(n))  # should include n",
    "def is_even(n): return n % 2 == 1",
    "def lookup(d, key): return d[key]  # should return None if missing",
    "def flatten(rows): return sum(rows)  # rows contain lists",
    "def lowercase(xs): return [x.lower for x in xs]",
    "def pct(part, total): return part // total * 100",
    "def as_date(day): return int(day) + 1  # day may be an empty string",
]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--always-hard", action="store_true", help="Run the same inputs on the hard model for comparison.")
    args = parser.parse_args()
    writer = csv.writer(sys.stdout)
    writer.writerow(["task", "case", "requested_model", "served_model", "latency_seconds", "cost_usd", "output"])
    samples = [
        ("easy", [f"Reply with one word (positive/negative/neutral): {review}" for review in REVIEWS]),
        ("hard", [f"In at most two short sentences, explain the bug in this code and suggest a fix:\n{snippet}" for snippet in SNIPPETS]),
    ]
    for task, prompts in samples:
        for case, prompt in enumerate(prompts, 1):
            model = model_for("hard" if args.always_hard else task)
            result = complete(model, prompt, max_tokens=8 if task == "easy" else 60)
            writer.writerow([
                task, case, model, result.served_model, f"{result.latency_seconds:.4f}",
                "" if result.cost_usd is None else result.cost_usd,
                result.text,
            ])
            sys.stdout.flush()


if __name__ == "__main__":
    main()
