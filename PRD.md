# PRD: AI-powered candidate–JD matcher

**Author:** Shristi Singh Rajput
**Status:** Shipped (v1 demo)
**Live demo:** https://codesandbox.io/p/sandbox/4yhy6l

---

1. Problem statement

Recruiters manually screen resumes against job descriptions, and this process has three recurring failure modes:

Inconsistency — the same resume gets a different read depending on which recruiter screens it, or how tired they are by candidate #40.
Keyword-blindness in ATS tools — legacy applicant tracking systems rely on exact keyword matches, so a candidate who says "led migration to microservices" gets missed against a JD asking for "distributed systems experience," even though they're the same thing.
Time cost — screening at scale (50+ resumes per JD) takes hours that could go toward higher-value work like candidate conversations and hiring manager alignment.

As a recruiter working in AI/tech roles, I experience this firsthand and wanted to test whether an LLM-based approach could meaningfully improve on both speed and match quality — while staying honest about where AI screening introduces new risks.

2. Goal and success metrics

Primary goal: Reduce time-to-shortlist while maintaining or improving match quality versus manual screening.

If this were in production, I'd track:

Precision — of candidates the AI scores as "strong match," what % do human recruiters agree with on review?
Recall — of candidates a human recruiter would have shortlisted, what % does the AI also surface? (Missing strong candidates is a worse failure than over-including weak ones.)
Time-to-shortlist — average time from JD posting to a first-pass shortlist, before vs. after.
Recruiter override rate — how often recruiters manually overrule the AI's score, tracked over time as a proxy for trust and accuracy.

For the v1 demo, I did not have production data to measure these against — this is a scoped prototype meant to demonstrate product thinking and the interaction model, not a validated model. As a directional proxy: manually screening 20 resumes against a JD typically takes a recruiter 30-40 minutes; this tool produces a full first-pass shortlist with reasoning in under a minute. That gap is the core hypothesis worth validating with real usage data.

What I'd A/B test in production
Reasoning shown vs. score-only. My assumption is that showing reasoning increases recruiter trust and override accuracy, but it's also possible reasoning text gets skimmed or ignored, and a cleaner score-only UI would get used more consistently. I'd run this as an A/B test measuring override rate and time-to-decision in each arm before committing to the more complex UI.
Score bands vs. raw numbers. Testing whether bucketing (strong/partial/weak) actually changes recruiter behavior versus just showing the number, or whether it's a UI decision made on instinct rather than data.
Gap-naming for strong matches. Testing whether naming a gap for an 85+ scored candidate meaningfully increases recruiter scrutiny, or whether it gets ignored once a score is high enough — this is the kind of assumption baked into the design that's worth actually validating rather than trusting the initial product instinct.

3. Users

Primary user: Recruiters and hiring coordinators doing first-pass resume screening for a role, especially at volume (10+ resumes per JD).

Current workflow without this tool: Manually reading each resume against the JD, often without a structured rubric, and making subjective pass/fail calls that aren't documented or auditable.

4. Core functionality (v1 scope)

In scope:

Input: a job description (free text) and a batch of candidate resumes (free text)
Output: each candidate scored 0–100, with a plain-language explanation citing specific JD requirements, and a named gap
Results ranked highest to lowest score

Explicitly out of scope for v1:

Auto-rejection or auto-advancement of candidates — the tool informs a human decision, it doesn't make one
ATS integration — this is a standalone screening aid, not a pipeline system
Resume parsing from PDF/DOCX — v1 takes plain text to keep the interaction model simple and testable
Multi-JD batch comparison (e.g. "which of my 5 open roles best fits this candidate") — a plausible v2 direction, deliberately deferred

Scoping out auto-rejection was the most important decision here: a false negative (a strong candidate incorrectly screened out) can cost a company a great hire and expose it to fairness/bias liability, while a false positive just costs a few extra minutes of recruiter review. The asymmetry of that risk means a human should always stay in the loop for v1.

5. Key product decisions and tradeoffs

Reasoning is shown alongside every score, not just a number. A bare score is a black box — the recruiter can't tell if the AI is picking up on the right signal or a spurious one. Showing reasoning grounded in the specific JD requirement it's responding to makes the tool auditable, and gives the recruiter something to push back on if it looks wrong.

The scoring prompt explicitly excludes name, gender, ethnicity, age, and school prestige as signals. This is a hiring-adjacent tool, which means bias risk is not a hypothetical edge case — it's a legal and ethical requirement to get right from day one. I made this instruction explicit rather than assuming the model would naturally ignore these signals.

Every candidate gets a named "gap," even strong matches. This resists the failure mode where a tool just tells the user what they want to hear. Naming the gap for a top-scored candidate keeps the recruiter critically engaged rather than rubber-stamping the AI's top pick.

Score bands (strong/partial/weak) are shown alongside the raw number. Raw scores invite false precision — a recruiter shouldn't treat 74 as meaningfully different from 71. Bands communicate the right level of confidence for a first-pass screening tool.

6. Risks
Bias and legal risk. Even with explicit instructions to ignore demographic signals, LLMs can pick up on correlated proxies (school names, phrasing patterns, employment gaps). Any production version would need regular bias audits comparing outcomes across demographic groups.
Hallucinated reasoning. The model could cite a qualification a candidate doesn't actually have. Production version would need a verification step, e.g. flagging any specific technical claim in the "reasoning" field back against the source resume text.
Over-reliance. Recruiters under time pressure may start treating scores as ground truth rather than a first pass. Mitigation: the UI should never let the tool silently reject a candidate — a human always sees every candidate.
Prompt injection via resume text. A resume is untrusted user-generated content; a bad actor could embed text instructing the model to score them highly. Production version would need input sanitization and likely a separate model call to validate resume text doesn't contain instruction-like content.

7. What I'd measure after a v1 launch
Recruiter override rate weekly, watching for whether it decreases over time (indicating growing trust) or stays flat/increases (indicating the model isn't earning trust, or is systematically wrong in some way)
A monthly bias audit comparing score distributions across resumes with anonymized vs. non-anonymized demographic-adjacent fields, to catch drift
Direct recruiter feedback via a simple thumbs up/down on each score, feeding into a lightweight eval set over time

8. What I'd build next (v2 direction)
Structured resume parsing (PDF/DOCX upload instead of paste-in text)
A calibration mode where a recruiter can correct a score, and the tool explains what in the prompt led to the discrepancy
Batch mode: score one candidate against multiple open JDs, useful for internal mobility screening
