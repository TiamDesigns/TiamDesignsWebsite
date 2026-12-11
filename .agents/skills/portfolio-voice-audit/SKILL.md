---
name: portfolio-voice-audit
description: Audits one or more Tiam Designs portfolio pages against .agents/rules/portfolio-voice-guidelines.md, returning a 0-10 voice score, rubric breakdown, and numbered suggested fixes.
---

# Portfolio Voice Audit

Use this skill whenever the user asks to audit, benchmark, score, or review copy on one or more pages of `tiamdesigns.com` against their voice guidelines.

## 1. Source of Truth

Always read `.agents/rules/portfolio-voice-guidelines.md` before evaluating or rewriting any copy. Treat it as the strict source of truth.

## 2. Audit Workflow

1. **Run the automated voice check** on the requested page(s) (or all root `*.html` pages if none are specified):
   ```powershell
   node scripts/check-voice.js <page.html>
   ```
   (Use `--json` if you want structured counts and warning details.)

2. **Read the target HTML page(s)** carefully, inspecting:
   - `<title>`, `<meta name="description">`, `og:description`, and JSON-LD `description`
   - Hero kicker, `<h1>`, subtitle, and team/status credits
   - Body sections (`<p>`, `<li>`, `<table>`, `.callout-box`, `<figcaption>`)
   - Contact/CTA copy and placeholders

3. **Evaluate qualitatively against `.agents/rules/portfolio-voice-guidelines.md`**:
   - **Core Voice Identity (Section 1):** Pragmatic & Realist, Candid & Transparent, Structured & Analytical, Polite & Approachable, strict First-Person (`I`, `my`) perspective.
   - **Mechanics & Style (Section 3):** Medium-to-short sentences (10–20 words typical, break up >25-word sentences), 2–4 sentence paragraphs, natural contractions (`I'm`, `I'd`, `I've`, `don't`), no `!` in body copy, `—` and `;` used sparingly in body prose (`—` in notes, titles, and taglines is fine), Canadian English (`colour`, `fulfilment`, `centred`; `aluminum` is standard).
   - **Vocabulary (Section 4):** Zero banned corporate jargon, AI-isms, or hype/fluff; natural use of Tiam's actual phrasing where appropriate.
   - **Section-Specific Tone (Section 5):**
     - *Hero:* Clear, grounded, ID + EE background and user-oriented/feasible hardware focus.
     - *Case Studies:* Methodical and honest — problem statement, constraints/limitations, specific role (`I` vs `we`), workflow, outcome/verification, plus real trade-offs or rough edges.
     - *About:* Candid and personal without oversharing — international upbringing, ID-to-EE transition, drive to understand feel and under-the-hood hardware.
     - *Contact / CTA:* Low-pressure, polite, direct.
   - **Few-Shot Calibration & Rewrite Checklist (Sections 6–7):** Verify realism, plain English, scannable structure, contractions/tone, and accuracy (never inflate impact or claim mastery where Tiam only has familiarity).

## 3. Scoring Rubric (0–10)

Report both the **Automated Mechanical Score** (from `scripts/check-voice.js`) and a **Combined Voice Score (0–10)** weighted across five dimensions:

| Dimension | Weight | What It Measures |
| :--- | :---: | :--- |
| **Voice & Realism** | 25% | Grounded, candid, pragmatic, first-person (`I`/`my`), no hype or corporate polish |
| **Vocabulary & Plain English** | 20% | Zero banned words/AI clichés, natural engineering/design phrasing |
| **Mechanics & Structure** | 20% | Sentence length (≤25w), short paragraphs (2–4 sentences), contractions, sparing `—`/`;`, Canadian spelling |
| **Section Tone Fit** | 20% | Matches Section 5 rules for Hero, About, Case Studies (including trade-offs/limitations), and CTA |
| **Accuracy & Honesty** | 15% | Clear `I` vs `we` credit, honest skill boundaries, real constraints and numbers |

## 4. Output Format

Always structure your audit response as:

1. **Benchmark Scorecard Table:**
   - Columns: `Page`, `Mechanical Score`, `Overall Voice Score`, `>25w Sentences`, `Body Em-Dashes`, `Semicolons`, `Uncontracted`, `US Spelling`, `Key Gap`.
2. **Detailed Findings & Numbered Suggested Fixes:**
   - Number every suggested change sequentially (`1.`, `2.`, `3.`, ...) so the user can approve or reject individually by number.
   - Include clickable `file://` links with line numbers for every finding.
   - For each item show: **Current**, **Suggested**, and **Why** (citing the rule/section).
3. **Wait for Approval Before Editing:**
   - Unless the user explicitly asked you to apply fixes immediately, wait for them to pick which numbered items to apply.

## 5. Guardrails When Applying Approved Fixes

- Never invent metrics, test results, vendor roles, or personal details—if a factual detail is missing, flag it and ask the user.
- Preserve `&nbsp;` orphan-prevention where used in headings/paragraphs and keep `%20` URL encoding in `srcset`.
- Escape literal `$` as `\$` in chat markdown so prices do not trigger KaTeX math formatting.
- Run `npm run check` (which executes Jest, build, `html-validate`, `check:site`, and `check:voice`) after applying edits.
