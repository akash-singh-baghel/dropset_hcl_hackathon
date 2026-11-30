# SchemeCheck: Pre-Submission Checker for Welfare Applications

## Team
- **Team name:** Dropset
- **Members:** Saransh Yadav, Akash Singh Baghel, Bharat
---

## 1. The problem we chose
People applying for government welfare schemes (pensions, scholarships, subsidies) are often **rejected for small, fixable reasons**: a missing document, a name that doesn't match across documents, or an income certificate that has expired. They usually learn this weeks later, with no clear reason, and have to start again.

**Who is affected:** applicants (especially elderly, low-literacy and rural people), caseworkers handling applications that were never going to pass, and help-desk or NGO volunteers who fill in forms for others.

Full framing, including what is evidence and what is assumption: [`docs/01-problem-framing.md`](docs/01-problem-framing.md).

**Parked candidates:**
- *Reviewer first-pass checks.* Parked because it needs real review workflows we do not have. Next: interview reviewers and re-use the rules engine to pre-sort a queue.
- *Post-submission communication.* Parked because it depends on status data from systems we do not have. Next: map the status events and draft messages with the same verify-then-fallback pattern.

Reasons and evidence are in the problem framing document.

## 2. Solution summary
SchemeCheck checks an application before it is submitted.

1. The applicant enters their details and ticks the documents they have.
2. **Validation** rejects malformed input, such as a 10-digit ID or a negative income.
3. A **deterministic rules engine** checks eligibility and the required documents against the scheme's rules, which are stored as JSON.
4. A **RAG (Retrieval-Augmented Generation) explainer** finds the relevant passages in the scheme's policy text. Gemini then rewrites the engine's verdict in plain language, citing the exact policy clause.
5. The result is either **"Ready to submit"** or **a list of what to fix and why**. The application and its status are saved.

> **Design principle:** the rules engine decides; the AI only explains. The LLM can never change a verdict. This keeps eligibility decisions deterministic, testable and auditable.

Architecture and user journey: [`docs/02-design.md`](docs/02-design.md), and the AI details in [`docs/ai-design-note.md`](docs/ai-design-note.md).

```
React form ─► Express API ─► Zod validation ──fail──► 400 + field errors
                                   │ pass
                                   ▼
                         Mock identity registry
                                   ▼
                         Rules engine (schemes.json) ──► verdict + reason codes
                                   ▼
                RAG: retrieve policy chunks (MongoDB) ─► Gemini ─► plain-language explanation + citations
                                   ▼
                         Save application + status (MongoDB)
```

### What else the app does
- **Two simulated roles.** Applicants continue without a PIN and see only their own checks. A reviewer signs in with a demo PIN (`REVIEWER_PIN`, default `review-demo`) and sees a read-only queue of submitted applications. This is a clearly labelled simulation, not real authentication (see limitations).
- **Fix and recheck.** Each fixable finding has a button (tick the missing document, or jump to the field). Editing the form marks the result out of date and blocks submitting until it is checked again. Rechecks of the same person and scheme are saved as versions, and the saved list shows what was fixed since the last check.
- **English and Hindi** for the interface and the findings. The AI wording and policy excerpts stay in English and are labelled as such.
- **Read aloud, print or save as PDF, copy a summary** on each result; **undo** after Clear; **keyboard shortcuts** (press `?`); light, dark or automatic theme.
- **Safety:** per-client rate limits (a stricter one on checks), and a request log that records only method, path, status, time and role.

## 3. Technology stack
| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Backend | Node.js 20 LTS, Express |
| Database | MongoDB 7 (Mongoose): applications, statuses and policy chunks with their embeddings |
| Validation | Zod |
| Rules engine | Plain JavaScript reading `server/rules/schemes.json` |
| RAG embeddings | `@xenova/transformers` (`all-MiniLM-L6-v2`), run locally with no API key |
| RAG retrieval | Cosine similarity in Node over the chunks stored in MongoDB |
| LLM | Google Gemini (`gemini-3.8-flash` by default, set with `GEMINI_MODEL`) |
| Tests | Vitest, Supertest, mongodb-memory-server |

## 4. Setup and run
**Prerequisites:** Node.js 20+, and MongoDB 7 running locally (or `docker run -d -p 27017:27017 mongo:7`).

```bash
git clone https://github.com/akash-singh-baghel/dropset_hcl_hackathon.git
cd dropset_hcl_hackathon
npm install                 # installs root, client and server dependencies
cp .env.example .env        # then edit the values (Windows: copy .env.example .env)
npm run ingest              # chunks and embeds the policy docs in data/policies/ into MongoDB
npm run dev                 # API on http://localhost:3000 (change with PORT in .env), UI on http://localhost:5173
```

Useful extras: `npm run reset-demo` clears saved applications, reloads the policy text and seeds three submitted applications for the reviewer view. `npm run evaluate` regenerates `docs/05-evaluation.md`.

**Run the tests** (123 in total: 106 server and 23 UI; no MongoDB or API key needed, they use an in-memory database, a fake API and a mocked LLM):
```bash
npm test
```

**AI mode:** if `GEMINI_API_KEY` is set, Gemini writes the explanations. If it is empty, the app falls back to **template mode**: it shows the rule's reason text with the retrieved policy excerpts, so it still works fully offline.

### Environment variables (`.env.example`)
```
PORT=3000
MONGO_URI=mongodb://localhost:27017/schemecheck
REVIEWER_PIN=review-demo   # demo only
GEMINI_API_KEY=your-key-here   # optional; leave empty for template mode
GEMINI_MODEL=gemini-3.8-flash
```

## 5. Implemented vs. simulated or mocked
| Component | Status | Notes |
|---|---|---|
| Application form (UI) | ✅ Implemented | Multi-step form with a results panel |
| Input validation | ✅ Implemented | Zod schemas at the API boundary |
| Eligibility and document rules engine | ✅ Implemented | Deterministic, with reason codes |
| RAG retrieval (chunk, embed, search) | ✅ Implemented | Runs over the sample policy texts |
| LLM explanation | ✅ Implemented / 🟡 optional | Real Gemini call when a key is present, template fallback otherwise |
| Saving applications and tracking status | ✅ Implemented | MongoDB |
| Identity and income verification | 🟠 **Mocked** | `server/mocks/identityRegistry.json`, with synthetic people only |
| Document upload | 🟠 **Simulated** | Applicants tick which documents they hold; no files are uploaded or stored |
| Scheme rules and policy texts | 🟠 **Simulated** | 3 fictional schemes loosely modelled on public eligibility criteria; not official policy |
| Submission to a government portal | ❌ Not implemented | Out of scope |
| Authentication and user accounts | ❌ Not implemented | Out of scope |

## 6. Assumptions
- Most rejections come from **fixable paperwork or eligibility errors**, not discretionary decisions. *(An assumption, to be validated; see `docs/01-problem-framing.md`.)*
- Applicants, or the volunteers helping them, can use a web form in English.
- Scheme eligibility can be expressed as **explicit rules** (age, income, residency, required documents).
- A real deployment would have API access to identity and income registries; we mock them.
- The policy texts given to the RAG pipeline are accurate and current. Answers are only as good as the source documents.
- All data in this repository is synthetic. No real personal data is used or needed.

## 7. Known limitations
- **Not legal or official advice.** The fictional schemes do not reflect any real scheme's full rules.
- **The check on the AI's wording is a pattern match.** It rejects replies that say "approved" on a not-ready application, add links, or use wrong reason codes, but it cannot catch every misleading phrasing (for example "you are all set" on a not-ready application; this is a tested, known miss). The verdict and the policy citations always come from the rules, never from the model.
- **The LLM can still phrase things poorly.** It never changes the verdict, but an explanation may be imperfect. Citations are shown so users can check the source text.
- **Retrieval is brute-force cosine similarity**, which is fine for a few hundred chunks. A larger corpus would need a vector index (for example MongoDB Atlas Vector Search).
- **English only.** There is no multilingual or voice support, even though target users would benefit from it.
- **Simulated sign-in only.** Roles are separated by a signed token, the applicant role needs no credentials and the reviewer PIN is a shared demo value. There are no real accounts, no password handling, no lockout and sessions reset when the server restarts. A real deployment would use an identity provider.
- **Rate limits are kept in memory,** so they reset on restart and are not shared across several server processes.
- **Hindi covers the interface and findings only.** AI wording and policy excerpts stay in English, and the Hindi text has not been reviewed by a native speaker.
- **No document checks.** We trust the applicant's ticked checklist; there is no OCR or check that a document is genuine.
- The first `npm run ingest` downloads the embedding model (about 90 MB).

## 8. Tests
`npm test` runs:

| Test | Kind |
|---|---|
| Eligible applicant with all documents → `ready` | Normal path |
| Missing income certificate → `not_ready` with reason `MISSING_DOC` | Off-path |
| Income above the limit → `ineligible` with reason `INCOME_ABOVE_LIMIT` | Off-path (rejected application) |
| Malformed ID or negative income → HTTP 400 | Off-path (invalid input) |
| Applicant ID not in the mock registry → `IDENTITY_NOT_FOUND` | Off-path (missing information) |
| LLM unavailable → template explanation still returned | Off-path (dependency failure) |
| RAG retrieval returns the expected policy chunk for a reason code | Unit |
| Applicant text in the name field never reaches the LLM prompt, and a reply that contradicts the verdict is rejected | Off-path (prompt injection) |
| LLM output that is not JSON, has wrong codes or contains a link is rejected | Off-path (unsafe output) |
| Name with different case and punctuation still matches | Off-path (ambiguous input) |
| Applicants see only their own checks; reviewers see only submitted ones and cannot check or submit; forged, expired and PIN-less tokens are refused | Access control |
| A client over the rate limit gets 429 and others are unaffected; the request log never holds a body | Safety |
| 20 evaluation cases (edges, combinations, ambiguity) and 19 recorded AI replies | Evaluation, see `docs/05-evaluation.md` |
| Fix buttons, stale results blocking submit, undo, shortcuts, Hindi, history of rechecks, sign-in | UI |

## 9. Repository layout
```
client/            React (Vite) frontend
server/
  routes/          Express routes
  validation/      Zod schemas
  rules/           engine.js + schemes.json
  rag/             ingest.js, retrieve.js, explain.js
  mocks/           identityRegistry.json (synthetic)
  tests/           Vitest + Supertest
data/policies/     fictional scheme policy texts (RAG source)
docs/              01-problem-framing.md, 02-design.md, ai-design-note.md, 04-test-summary.md, 05-evaluation.md, diagrams/
explainer.html     walk-through of every part of the code
.env.example
.gitignore
```

## 10. Data and security
- No secrets are committed. `.env` is git-ignored; only `.env.example` with placeholder values is included.
- Only synthetic data is used, in the repository and in all demo inputs.
- Applicant data sent to the LLM contains only the reason codes and the retrieved policy text, **never names or ID numbers**.
