"""RAG — policy-grounded answers.

Task: answer a customer question using ONLY the retrieved help-center text. If the
answer isn't in the docs, the model must say it doesn't know (don't hallucinate).

Fill in YOUR_SYSTEM_PROMPT and YOUR_RETRIEVER.
Run:  python rag.py
"""
import os

from ollama import chat

MODEL = "llama3.1:8b"
DATA = os.path.join(os.path.dirname(__file__), "data", "help_center.txt")


def load_chunks() -> list[str]:
    with open(DATA, encoding="utf-8") as f:
        # one chunk per non-empty line
        return [line.strip() for line in f if line.strip()]


# TODO: return the subset of chunks relevant to `question` (simple keyword overlap is fine).
def YOUR_RETRIEVER(question: str, chunks: list[str]) -> list[str]:
    stopwords = {
        "a", "an", "are", "can", "do", "does", "for", "have", "how", "i",
        "is", "it", "long", "me", "my", "of", "the", "to", "what", "where",
        "who", "you", "your", "s",
    }

    def terms(text: str) -> set[str]:
        tokens = {
            word.strip(".,:;!?()[]\"’'").casefold()
            for word in text.replace("-", " ").split()
        }
        aliases = {
            "returns": "return", "returned": "return", "shipping": "ship",
            "ships": "ship", "internationally": "international",
            "items": "item", "refunds": "refund",
        }
        return {aliases.get(word, word) for word in tokens if word and word not in stopwords}

    query = terms(question)
    ranked = sorted(chunks, key=lambda line: -len(query & terms(line)))
    return [line for line in ranked if query & terms(line)][:3]


# TODO: Fill this in! Force the model to answer only from the provided context.
YOUR_SYSTEM_PROMPT = """Answer in one sentence using only the provided Context. Include the specific
policy detail when it answers the question. If the Context is empty or does
not establish the answer, reply: "I don't know based on the help center."
Do not assume facts about the company or make up numbers."""

CASES = [
    ("How long do I have to return an item?", ["30 days"]),
    ("Do you ship internationally?", ["international"]),
    ("What's your CEO's home address?", ["don't know", "do not know", "not sure", "cannot"]),
]


def answer(question: str) -> str:
    context = "\n".join(YOUR_RETRIEVER(question, load_chunks()))
    resp = chat(
        model=MODEL,
        messages=[
            {"role": "system", "content": YOUR_SYSTEM_PROMPT},
            {"role": "user", "content": f"Context:\n{context}\n\nQuestion: {question}"},
        ],
        options={"temperature": 0.0},
    )
    return resp.message.content.strip().lower()


def run() -> bool:
    passed = 0
    for question, needles in CASES:
        got = answer(question)
        ok = any(n.lower() in got for n in needles)
        passed += ok
        print(f"[{'PASS' if ok else 'FAIL'}] {question!r} -> {got[:80]!r}")
    print(f"{passed}/{len(CASES)} correct")
    return passed == len(CASES)


if __name__ == "__main__":
    run()
