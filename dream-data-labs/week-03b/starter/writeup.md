# Week 3B: Prompting Techniques

Verification: Python syntax and retrieval-only checks passed. Full-model evidence is kept separate below.

## Few-shot classification

Final system prompt:

```text
Classify the main request in the customer message. Reply with exactly one
lowercase label: billing, shipping, returns, technical. No punctuation.
"My invoice includes an extra fee" -> billing
"The tracking number has not updated" -> shipping
"I need to send back a jacket that does not fit" -> returns
"The checkout page freezes when I open it" -> technical
A duplicate payment is billing; a refund tied to sending back an item is returns.
```

Examples show both the category boundary and the required output shape.

Observed starter check output:

```text
[PASS] 'My card was charged twice for order 4412.' -> got 'billing', expected 'billing'
[PASS] "Where is my package? It's been two weeks." -> got 'shipping', expected 'shipping'
[PASS] 'I want to send the shoes back for a refund.' -> got 'returns', expected 'returns'
[PASS] 'The app crashes every time I open my cart.' -> got 'technical', expected 'technical'
4/4 correct
```

## Structured refund decision

Final system prompt:

```text
Apply the refund policy to the order. Check the time limit, item condition,
and final-sale status separately. Give one brief reason in at most 12 words.
If any stated fact makes the order ineligible, choose NO. Otherwise say YES
only if the order satisfies the policy. End with exactly DECISION: YES or
DECISION: NO on its own line. Do not write anything after that line.
```

Checking the policy conditions before a final line separates the explanation from the decision the checker reads.

Observed starter check output:

```text
[PASS] 'Bought 10 days ago, unused, not final sale.' -> YES, expected YES
[PASS] 'Bought 45 days ago, unused.' -> NO, expected NO
[PASS] 'Bought 5 days ago but it was a final-sale item.' -> NO, expected NO
3/3 correct
```

## Order lookup through a tool

Final system prompt:

```text
When a customer asks about an existing order and gives its ID, your next
action must be a get_order_status tool call using their exact ID as a string.
Do not guess the status. If no ID was given, ask for it. If the tool returns
a result, use that result in a short reply.
```

Exact tool arguments and a returned status avoid guessing. The supplied script checks the tool call and prints its result; it does not perform a second model turn.

Observed starter check output:

```text
[PASS] tool called with order_id='4412'
tool result: shipped, arriving Friday
```

## Grounded Help Center answers

Final system prompt:

```text
Answer in one sentence using only the provided Context. Include the specific
policy detail when it answers the question. If the Context is empty or does
not establish the answer, reply: "I don't know based on the help center."
Do not assume facts about the company or make up numbers.
```

The retriever limits the model to relevant lines. The prompt says what to do when the evidence does not support an answer.

Observed starter check output:

```text
[PASS] 'How long do I have to return an item?' -> 'you may return most items within 30 days of delivery for a full refund.'
[PASS] 'Do you ship internationally?' -> 'yes, we offer international shipping to most countries.'
[PASS] "What's your CEO's home address?" -> "i don't know based on the help center."
3/3 correct
```

## Personal reflection

Add your own observation about when examples, precise rules, tools or retrieval changed the result. The notes above describe the implementation and do not represent your personal experience.
