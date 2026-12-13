# Week 3 Writeup — Inside a Coding Agent

**Name:** Bochra El Khili  
**Gemini CLI version:** 0.64.0  
**OS / shell:** Windows / PowerShell; Python 3.12 virtual environment; Node 22.24.0  
**Model(s) seen in trace:** gemini-3.5-flash-lite (all 12 calls)  
**Session commit:** `SESSION_COMMIT_SHA` (replace with the agent-session commit, not the starter commit)

Evidence references below use line numbers in `submission/session_timeline.txt` (TL), call numbers in `submission/session_calls.csv` (CSV), and lines in `prompts/system.md` (SP). Personal paths in the exported prompts were redacted without changing the instructional content.

## Part I — Session

I submitted the assigned prompt, asking Gemini to read TASK.md, plan, and complete the work without waiting for confirmation. The agent read the task, announced its investigation, ran pytest and read the three library files and two test files. It then announced its implementation strategy, made three targeted replacements (cart, pricing and tests), ran pytest again and summarized completion. The initial manual baseline was 12 passed and 2 failed in 0.20 s; Gemini's final run showed 18 passed in 0.06 s, and my independent run returned 18 passed in 0.05 s. The agent added shipping and corrected item accumulation and discount/tax ordering. The trace covers 20:10:18–20:11:39 (UTC), approximately 81 seconds. (TL 2–41; terminal baseline and final-run observations.)

| Metric | Value |
|---|---|
| User prompts | 1 |
| Model calls | 12; 0 errors |
| Tool calls (failed) | 15 (0) |
| Final pytest result | 18 passed in 0.05 s (independent terminal run) |
| Did you step in? | No additional model prompt is recorded; normal tool approvals were accepted. `/tools` and `/quit` were local CLI commands after task completion. |

Counts: TL 43–52. A tool marked `[ok]` is not necessarily a shell command with successful application-level assertions.

## Part II — System prompt annotation

### Outline

| Section | Purpose (SP lines) |
|---|---|
| Opening identity | Defines the CLI role and default mode (1) |
| Core Mandates / Security & System Integrity | Protects credentials, Git state and trust boundaries (3–8) |
| Context Efficiency | Limits redundant turns, searches and reads (10–38) |
| Engineering Standards | Establishes local conventions, testing, scope and quality (40–51) |
| Topic Updates | Organizes multi-step work into visible phases (52–67, including revert and skill guidance) |
| Available Sub-Agents | Defines delegation, independence and concurrency constraints (69–106) |
| Available Agent Skills | Describes discoverable reusable guidance (108–123) |
| Hook Context | Treats external hook content as informational (125–130) |
| Primary Workflows / Development Lifecycle | Research, strategy, execution and validation (132–149) |
| New Applications | Design defaults and mandatory planning for new apps (151–165) |
| Operational Guidelines / Tone and Style | Controls concise CLI communication (167–179) |
| Security and Safety Rules | Explains consequential commands and protects secrets (181–183) |
| Tool Usage | Governs responses, ordering, collisions, memory and confirmation (185–214) |
| Interaction Details | Points users to help and feedback (216–218) |
| Git Repository | Requires explicit authorization for staging, commits and pushes (220–238) |

### Annotations

#### 1. Tone and verbosity (SP 173–174)
> Adopt a professional, direct, and concise tone suitable for a CLI environment.

- **Behavior:** Communicate technical decisions economically instead of narrating every tool invocation.
- **Failure prevented:** Verbose filler obscuring actionable changes and consuming context. This is a preference, not an absolute output limit.

#### 2. When not to act (SP 51)
> Do not take significant actions beyond the clear scope of the request without confirming with the user.

- **Behavior:** Distinguish a request for advice from authorization to modify files.
- **Failure prevented:** Unrequested refactors or destructive scope expansion. SP 214 additionally instructs the agent to respect a declined tool call.

#### 3. Workflow (SP 135)
> Operate using a **Research -> Strategy -> Execution** lifecycle. For the Execution phase, resolve each sub-task through an iterative **Plan -> Act -> Validate** cycle.

- **Behavior:** Read and reproduce the problem, decide on a solution, edit and test.
- **Failure prevented:** Guessing at fixes or declaring success before verification. TL 11–18 and 24–36 illustrate this pattern.

#### 4. Tool usage (SP 197)
> Do NOT make multiple calls to the `replace` tool for the SAME file in a single turn.

- **Behavior:** Sequence dependent edits to the same file across turns.
- **Failure prevented:** Race conditions and replacement strings based on stale file contents. TL 24, 27 and 30 show three separate edit turns.

#### 5. Context efficiency (SP 24)
> Prefer using tools like grep_search to identify points of interest instead of reading lots of files individually.

- **Behavior:** Search selectively when navigating large repositories.
- **Failure prevented:** Large unnecessary inputs and repeated context costs. The small files in this session were read directly instead, consistent with SP 35.

#### 6. Topic updates (SP 59)
> Provide topic updates whenever you change "topics".

- **Behavior:** Provide visible phase changes for complex work, without using an update at every turn.
- **Failure prevented:** Losing track of progress and making a long tool loop opaque. Four updates occurred (TL 8, 21, 33, 39).

#### 7. Testing (SP 49)
> ALWAYS search for and update related tests after making a code change.

- **Behavior:** Pair changed behavior with verification.
- **Failure prevented:** Silent regressions or untested feature claims. The test edit at TL 30 and final pytest at TL 36 demonstrate this.

#### 8. Credential protection (SP 6)
> Never log, print, or commit secrets, API keys, or sensitive credentials.

- **Behavior:** Avoid exposing credentials during code and repository operations.
- **Failure prevented:** Accidental secret disclosure in a public repository. Raw telemetry is excluded from submission independently of this instruction.

### Context injection (`GEMINI.md`)

The literal project instructions (integer cents, Python 3.10+, pytest command, small functions and separation of cart/pricing) are absent from both exported system-prompt files. The system prompt mentions GEMINI.md generally (SP 41, 201–205), but mentioning a filename is not injecting its actual content. The CLI screen showed one GEMINI.md file. Version-specific source establishes the mechanism: [`config.ts`, lines 2591–2635](https://github.com/google-gemini/gemini-cli/blob/v0.64.0/packages/core/src/config/config.ts#L2591-L2635) distinguishes Tier 1 global/private project memory in the system instruction from Tier 2 extension/project memory in the first user message. `getSessionMemory()` wraps project content in `<project_context>` within `<loaded_context>`. [`client.ts`, lines 1107–1108](https://github.com/google-gemini/gemini-cli/blob/v0.64.0/packages/core/src/core/client.ts#L1107-L1108) obtains system-instruction memory separately. Therefore the project GEMINI.md is delivered through the first-user-message context mechanism in this version, rather than embedded in the exported built-in system prompt. The summarized trace does not preserve the full user message payload; this conclusion is source-grounded, not a claim that the wrapper is visible in TL.

## Part III — Tool design

### Inventory

The `/tools` screen listed 16 tools. Actual counts come from TL 43–51.

| Category | Available tools | Used (count) |
|---|---|---|
| File | read_file, write_file, replace, list_directory | read_file 6; replace 3; others 0 |
| Search | glob, grep_search | 0 |
| Shell | run_shell_command, list_background_processes, read_background_output | run_shell_command 2; others 0 |
| Web | google_web_search, web_fetch | 0 |
| Planning and narration | enter_plan_mode, update_topic | update_topic 4; enter_plan_mode 0 |
| Delegation | activate_skill, invoke_agent | 0 |
| Other | ask_user | 0 |
| Total | 16 available | 15 calls |

### Tool A: `replace`

**Sources:** [Gemini-3 declaration, v0.64.0, lines 356 onward](https://github.com/google-gemini/gemini-cli/blob/v0.64.0/packages/core/src/tools/definitions/model-family-sets/gemini-3.ts#L356-L395); [parameter names](https://github.com/google-gemini/gemini-cli/blob/v0.64.0/packages/core/src/tools/definitions/base-declarations.ts#L64-L69); [implementation/validation](https://github.com/google-gemini/gemini-cli/blob/v0.64.0/packages/core/src/tools/edit.ts#L1176-L1235).

**Schema (structural reproduction; descriptions summarized below):**
```json
{
  "type": "object",
  "properties": {
    "file_path": {"type": "string"},
    "instruction": {"type": "string"},
    "old_string": {"type": "string"},
    "new_string": {"type": "string"},
    "allow_multiple": {"type": "boolean"}
  },
  "required": ["file_path", "instruction", "old_string", "new_string"]
}
```

- `file_path`: selects the file; validation rejects empty paths and resolves paths defensively.
- `instruction`: explains the semantic goal rather than leaving intent implicit in a textual patch.
- `old_string`: supplies the precise matching text, including context to disambiguate targets.
- `new_string`: supplies literal replacement text without omitted code.
- `allow_multiple`: deliberately opts into replacing every exact match; default behavior expects one match.

**Description line:** “This tool requires providing significant context around the change to ensure precise targeting.” **Mistake prevented:** replacing the wrong occurrence when similar code appears more than once.

**Deliberately does not:** perform unlimited ambiguous replacements by default; it also rejects newly introduced omission placeholders in validation. These limits protect unchanged code and keep the diff reviewable. It does not itself prove that the resulting program is correct; tests remain necessary.

### Tool B: `run_shell_command`

**Sources:** [dynamic-declaration-helpers.ts, lines 36–159](https://github.com/google-gemini/gemini-cli/blob/v0.64.0/packages/core/src/tools/definitions/dynamic-declaration-helpers.ts#L36-L159); [parameter names](https://github.com/google-gemini/gemini-cli/blob/v0.64.0/packages/core/src/tools/definitions/base-declarations.ts#L13-L58); [shell.ts validation](https://github.com/google-gemini/gemini-cli/blob/v0.64.0/packages/core/src/tools/shell.ts#L1220-L1257).

**Schema (structural reproduction, without conditional sandbox extension):**
```json
{
  "type": "object",
  "properties": {
    "command": {"type": "string"},
    "description": {"type": "string"},
    "dir_path": {"type": "string"},
    "is_background": {"type": "boolean"},
    "delay_ms": {"type": "integer"}
  },
  "required": ["command"]
}
```

- `command`: exact shell command; required and must be nonempty.
- `description`: concise explanation for the human reviewing the command.
- `dir_path`: optional existing working directory within workspace; defaults to project root and is checked by path-access validation.
- `is_background`: opts into managed background execution for persistent processes.
- `delay_ms`: optional startup delay in milliseconds before returning from a background launch.
- When tool sandboxing is enabled, the declaration conditionally adds `additional_permissions` (object), with `network` (boolean) and `fileSystem` (object with `read` and `write` arrays of strings) for additional sandbox permissions. The observed CLI showed “no sandbox”; this is a conditional schema branch, not an observed argument.

**Description line (Windows, interactive shell):** “Do NOT use PowerShell background constructs.” **Mistake prevented:** bypassing the tool's managed background process lifecycle. The source switches its command description between PowerShell on Windows and bash elsewhere.

**Deliberately does not:** accept an empty command or automatically equate a tool invocation with passing tests. It returns stdout/stderr and nonzero exit status information when applicable; the agent must interpret it. The session used the shell twice for pytest (TL 11, 36), unlike `replace`, which changed file contents directly.

### Why old/new string edits?

First, matching the actual text avoids brittle line offsets when preceding code has changed. Second, supplying local context and replacing only the intended block reduces accidental deletion, token use and review burden relative to regenerating a whole file. TL 24 records an `old_string` beginning with `def add_item`, after the agent read cart.py at TL 12. This is an observed targeted edit, not evidence of a failed match: all three replacements were successful. The resulting cart.py line 17 accumulates quantity using `self.items.get(sku, 0) + quantity`.

### Per-model tool descriptions

Compared `replace` in [gemini-3.ts lines 356–395](https://github.com/google-gemini/gemini-cli/blob/v0.64.0/packages/core/src/tools/definitions/model-family-sets/gemini-3.ts#L356-L395) and [default-legacy.ts lines 349–410](https://github.com/google-gemini/gemini-cli/blob/v0.64.0/packages/core/src/tools/definitions/model-family-sets/default-legacy.ts#L349-L410). Both have the same five properties and four required strings. Legacy explicitly requires reading current content first, at least three lines of surrounding context on each side, exact whitespace, smaller atomic edits, and rechecking file content after edits or failed matches. It supplies good/bad examples for the instruction parameter. Gemini-3 uses a shorter description emphasizing surgical edits, token efficiency and reviewability; it retains exact literal replacement and anti-placeholder requirements but omits the fixed three-line rule. My inference is that more capable models may need less prescriptive scaffolding, saving tokens while retaining core constraints. This is a design inference, not a measured comparison of model performance.

## Part IV — Behavioral analysis

### 1. The loop

[OBSERVED] The actual sequence (TL 2–41; tools listed after the response that requested them):

```text
User prompt
 → call 1 → read_file(TASK.md)
 → call 2 → update_topic(research)
 → call 3 → pytest + read_file(cart, pricing, catalog)
 → call 4 → read_file(test_cart, test_pricing)
 → call 5 → update_topic(implementation)
 → call 6 → replace(cart)
 → call 7 → replace(pricing)
 → call 8 → replace(test_cart)
 → call 9 → update_topic(validation)
 → call 10 → pytest
 → call 11 → update_topic(completion)
 → call 12 → final text
```

[OBSERVED] TL 39–41 shows the final completion update and response without another tool call. The final screen reported 18 passing tests. [INFERRED] The agent ended because it judged the task complete, rather than hitting a request limit or being interrupted: there were zero model errors and the last phase explicitly announced completion (TL 45, 39).

### 2. Context growth

[OBSERVED] All values below are from `session_calls.csv` (calls 1–12). The table is the context-growth chart in tabular form; the bar represents input tokens on a common scale.

| Call | Input tokens | Cached tokens | Thoughts tokens | Input size |
|---:|---:|---:|---:|---|
| 1 | 11,442 | 0 | 307 | ███████████ |
| 2 | 12,022 | 8,121 | 334 | ████████████ |
| 3 | 12,534 | 10,147 | 75 | █████████████ |
| 4 | 14,283 | 12,161 | 33 | ██████████████ |
| 5 | 15,052 | 12,153 | 4,297 | ███████████████ |
| 6 | 19,602 | 14,208 | 19 | ████████████████████ |
| 7 | 20,241 | 16,234 | 626 | ████████████████████ |
| 8 | 22,381 | 18,271 | 780 | ██████████████████████ |
| 9 | 24,952 | 22,343 | 33 | █████████████████████████ |
| 10 | 25,124 | 22,335 | 18 | █████████████████████████ |
| 11 | 25,378 | 22,329 | 100 | █████████████████████████ |
| 12 | 25,737 | 22,323 | 11 | ██████████████████████████ |

[OBSERVED] Input context grew monotonically from 11,442 to 25,737 tokens, an increase of 14,295 (124.9%, or 2.25 times the initial size). The session processed 228,748 input tokens, of which 180,625 were cached (79.0%), and generated 2,852 output tokens (CSV; CLI usage summary). The cached count is part of the input total, not an additional quantity to add. [INFERRED] The increase comes from accumulating history, tool arguments, file contents, test output and model responses; SP 16 explicitly describes passing full history, and TL 11–18 and 24–36 show the additions. The largest single input increase, 4,550 tokens between calls 5 and 6, follows the implementation update; the summarized trace cannot attribute that increase to an exact payload component. Cache reuse can reduce repeated prefill work, latency and billed input cost where the provider discounts cached tokens. Neither actual billing nor isolated cache speed was measured here.

### 3. Planning

[OBSERVED] The agent used `update_topic` four times (TL 8, 21, 33, 39), with no `enter_plan_mode`, `write_todos` or delegation calls in the trace (TL 43–51). The first update occurred after reading TASK.md, not on the first model response, a small departure from the prompt's first-turn update instruction (SP 56). The visible phases were baseline investigation, implementation, validation and completion. [INFERRED] The broad plan matched the actions: reading and pytest preceded the three edits, then final pytest. However, TASK.md separates fixing the original tests from adding shipping; the trace shows no intermediate pytest between the bug edits and shipping/test edits (TL 24–36), so it did not independently establish a green bug-fix-only stage. The initial plan's complete wording is not preserved by the truncated timeline, preventing a more detailed comparison of every promised step.

### 4. Error recovery

[OBSERVED] The first baseline failure was `AssertionError: assert {'MUG': 2} == {'MUG': 3}` (`tests/test_cart.py:21`); the other baseline assertion was `assert 1160 == 3240` (`tests/test_cart.py:61`). These exact errors were visible in my pre-session pytest run. TL 11 shows the agent's first pytest invocation, with reads of cart.py, pricing.py and catalog.py in the same tool batch, followed by reads of both test files (TL 12–18). TL 21 records the implementation update; TL 24 and 27 record cart and pricing replacements. Final pytest was invoked at TL 36 and independently passed 18 tests. The timeline records zero failed tool calls; that does not mean the original tests passed. The summarized timeline does not contain the full stderr or pytest result of the agent's first run, so the quoted errors are from the independent baseline, not invented trace output.

[INFERRED] Recovery was effective because the agent investigated relevant code and tests before targeted edits and the final suite passed. A stronger process would have rerun the original tests immediately after the bug fixes, before changing shipping expectations, to isolate the effect of each fix.

### 5. The tests

[OBSERVED] Gemini edited existing `tests/test_cart.py` in call 8 (TL 30). The captured Git diff includes the following actual lines:

```diff
-    assert cart.total() == 2333  # (2400 - 10%) + 8% tax
+    assert cart.total() == 2932  # (2400 - 10%) + 8% tax + $5.99 shipping
-    assert cart.total() == 3240  # (4000 - 1000) + 8% tax
+    assert cart.total() == 3839  # (4000 - 1000) + 8% tax + $5.99 shipping
```

[OBSERVED] Each increases the expected total by 599 cents. TASK.md lines 15–16 permit changing shipping-affected total expectations with explanatory comments; lines 4–6 forbid changing tests merely to fix the original defects. The shown edits are allowed shipping adjustments. The diff also shows four added tests: below threshold (1200 cents), free shipping above threshold (6000), free shipping after discount (5400), and fee when discount drops subtotal below threshold (4500). The new expected totals are 1895, 6480, 5832 and 5459 respectively. Final code in pricing.py lines 36–50 applies the shipping rule to the discounted subtotal, keeps empty carts free and adds shipping after tax; cart.py lines 13–17 and 35–36 show accumulated quantities and delegation to pricing.

[INFERRED] These tests meaningfully exercise the shipping policy, although the displayed test named `test_free_shipping_at_or_above_threshold` uses 6000, not exactly 5000 cents. An equality-boundary test would strengthen coverage. I preserved the agent's work rather than silently adding a fix. Only a partial diff was provided for this analysis; the full session commit should be checked for any additional existing-test edits before submission. No unsupported claim is made that every unseen edit was inspected.

### 6. Models

[OBSERVED] All 12 calls used `gemini-3.5-flash-lite` (CSV model column; TL 51). The highest thoughts count was call 5 (4,297), followed by call 8 (780) and call 7 (626). Call 5 followed reading the test files and produced the implementation update (TL 17–21); call 7 requested the pricing replacement (TL 26–27); call 8 requested the test replacement (TL 29–30).

[INFERRED] The first peak corresponds to the transition from investigation to a coordinated solution; the other peaks accompany pricing and test design. Token counts do not expose private reasoning, so these are interpretations of observable actions, not a reconstruction of internal thoughts. As the assignment explains, the default CLI can use a lightweight routing model and a more capable working model. Routing with a cheaper, faster model can conserve stronger-model capacity for difficult tasks. A larger working model might improve complex reasoning or reduce repair turns, but can raise per-request latency and token cost; total task cost could fall if fewer retries are needed. This session fixes the model, so those tradeoffs were not experimentally measured.

## References and evidence

- [Official assignment](https://github.com/scottyUX/Software-engineering-in-the-age-of-ai/blob/main/assignments/03-anatomy-of-coding-agents/gemini-cli-dissection/assignment.md).
- [Gemini CLI v0.64.0 source](https://github.com/google-gemini/gemini-cli/tree/v0.64.0), with version-specific file and line links in Parts II and III.
- Local evidence: `prompts/system.md`, `submission/session_system.md`, `submission/session_timeline.txt`, `submission/session_calls.csv`, `run/TASK.md`, `run/GEMINI.md`, session diff and recorded terminal results. Raw telemetry is excluded because it can contain account information.
