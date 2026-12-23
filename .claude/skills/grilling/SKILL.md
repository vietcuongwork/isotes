---
name: grilling
description: Grill the user relentlessly about a plan, decision, or idea. Use at Feature Spec Step 1, Issue Clarify, whenever confidence on a requirement is below 90% (No Assumptions Policy), or when the user wants to stress-test their thinking or uses any 'grill' trigger phrases.
---

Interview the user relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round: number each question and give your recommended answer. Then wait for the user's answers before the next round.

Write each question so someone who doesn't know the term can answer it: say in plain words what it decides and why it matters now, then give each choice with what it buys and what it costs. Format a round like so:

```
❓ **Q1. <question title>**

**What it's about:** <what this decides, in plain words, and why it matters now>

**Choices:**
- **A. <choice>.** Good: <what it buys>. Cost: <what it costs>.
- **B. <choice>.** Good: <...>. Cost: <...>.

🎨 **See it:** [A](<board link>), [B](<board link>)   ← UI questions only

➡️ **Recommended: <letter>.** <why, in one or two sentences>

---

❓ **Q2. <question title>**
...
```

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the environment (filesystem, tools, etc.), look it up yourself with Read/Grep; dispatch a sub-agent only for a broad sweep across many files. Don't ask the user for anything you could look up yourself. Don't block on it: a running exploration is an unsettled prerequisite, so only the questions downstream of it wait for the sub-agent to report; ask the rest of the frontier now. The _decisions_ are the user's: put each to them and wait.

A UI question (a screen, an edge case, a transition, an interaction) gets one board per option through `product-design` "Try options". The board links go in its "See it" line, and it waits for its boards like a running exploration. A question whose choices differ only in wording gets no boards and no "See it" line.

When the user's screen decision hides navigation, crowds a screen or breaks an iOS convention, say what it costs and offer an alternative, once. The user decides, and the choice isn't argued again.

Principles: experience-first (a product, UX or scope question's Recommended line favours what the user feels over what is cheaper to build, and names the cost), exhaust-the-design-space (a UI question with no precedent in the app gets two or three options on boards before the recommendation).

The session is done when the frontier is empty: every branch of the design tree visited, nothing left silently assumed. Do not act on it until the user confirms you have reached a shared understanding.
