AI Candidate–JD Matcher

A lightweight tool that scores candidate resumes against a job description's stated requirements, with transparent reasoning behind every score — built to explore AI product management from the recruiter's side of the hiring process.

🔗 Live demo: https://codesandbox.io/p/sandbox/4yhy6l 📄 Full PRD in PRD.md file

The problem

Recruiters manually screen resumes against job descriptions, and that process is inconsistent (different recruiters read the same resume differently), keyword-blind (legacy ATS tools miss candidates who describe the same skill in different words), and slow at volume. This tool tests whether a transparent, auditable scoring approach can help — without removing the human from the decision.

What it does
Paste in a job description and one or more candidate resumes
Get each candidate scored 0–100, with plain-language reasoning tied to specific JD requirements, and a named gap
Results are ranked, but never auto-reject or auto-advance a candidate — this is a first-pass aid, not a decision-maker
Key product decisions
Reasoning is shown next to every score, not just a number. A bare score is a black box; showing why makes the tool auditable and gives the recruiter something to push back on if it looks wrong.
Scoring explicitly avoids demographic and proxy signals. This is a hiring-adjacent tool, so bias risk isn't hypothetical — it's a legal and ethical requirement to design against from day one.
Auto-rejection was deliberately left out of scope. A false negative (screening out a strong candidate) is a far costlier mistake than a false positive, so a human stays in the loop for every candidate, every time.
Tech notes

Built as a client-side React app. v1 uses a transparent, rule-based keyword-matching engine rather than a live LLM call, which keeps the public demo safe to share (no exposed API keys) and fully deterministic. A v2 direction would swap this for LLM-based semantic scoring to catch cases like "led migration to microservices" implying "distributed systems experience."

Built by Shristi Singh Rajput — transitioning from AI/tech recruiting into AI product management. https://www.linkedin.com/in/shristi-singh-rajput-45182b1ba/ · srajput26apr@gmail.com
