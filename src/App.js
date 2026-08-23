import { useState } from "react";

const SAMPLE_JD = `Senior Backend Engineer, Payments
- 5+ years building production backend systems
- Strong experience with Python or Go
- Experience with distributed systems and high-throughput APIs
- Familiarity with PCI compliance a plus
- Comfortable owning a service end-to-end`;

const SAMPLE_RESUMES = [
  `Priya Nair - 6 years backend engineering. Built payments API at a fintech startup handling 2M transactions/day using Go. Owns service on-call rotation. No mention of PCI compliance.`,
  `Daniel Osei - 3 years full-stack engineer, mostly React and Node.js. Built one internal admin tool with a small Python backend. No distributed systems experience listed.`,
  `Marcus Chen - 8 years backend, Python and Java. Led migration of monolith to microservices at a bank, directly involved in PCI-DSS audits. Managed a team of 4.`,
];

const scoreColor = (score) => {
  if (score >= 75) return { bg: "#E7F5EE", text: "#1A7A4C", label: "Strong match" };
  if (score >= 45) return { bg: "#FDF3DC", text: "#96690B", label: "Partial match" };
  return { bg: "#FBEAEA", text: "#B3261E", label: "Weak match" };
};

export default function CandidateMatcher() {
  const [jd, setJd] = useState(SAMPLE_JD);
  const [resumes, setResumes] = useState(SAMPLE_RESUMES);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const updateResume = (i, val) => {
    const next = [...resumes];
    next[i] = val;
    setResumes(next);
  };

  const addResume = () => setResumes([...resumes, ""]);
  const removeResume = (i) => setResumes(resumes.filter((_, idx) => idx !== i));

  // Rule-based matching engine. This runs entirely in the browser (no API key,
  // no server, safe to share publicly) and produces a real result for whatever
  // JD and resumes are pasted in, rather than fixed canned output.
  //
  // How it works: pull requirement lines out of the JD, pull significant
  // keywords out of each requirement and each resume, and score by requirement
  // coverage. This is a legitimate v1 approach for a screening aid — it's
  // transparent and auditable, at the cost of not understanding synonyms or
  // context the way an LLM-based v2 would (e.g. it won't know "led migration
  // to microservices" implies "distributed systems experience" unless the
  // words overlap).
  const STOPWORDS = new Set([
    "the", "a", "an", "and", "or", "with", "in", "of", "to", "for", "on", "is",
    "are", "be", "at", "by", "as", "it", "this", "that", "you", "your", "we",
    "our", "will", "have", "has", "experience", "years", "year", "strong",
    "comfortable", "familiarity", "plus", "role", "team", "end", "using",
  ]);

  const extractKeywords = (text) =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9+\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w));

  const extractRequirements = (jdText) => {
    const bulletLines = jdText
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => /^[-•*]/.test(l))
      .map((l) => l.replace(/^[-•*]\s*/, ""));
    if (bulletLines.length > 0) return bulletLines;
    // Fallback: no bullets found, split into sentences instead.
    return jdText
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 10);
  };

  const extractName = (resumeText) => {
    const firstLine = resumeText.split("\n")[0].trim();
    const dashSplit = firstLine.split(/\s[-–]\s/);
    if (dashSplit.length > 1 && dashSplit[0].length < 40) return dashSplit[0].trim();
    const commaSplit = firstLine.split(",");
    if (commaSplit.length > 1 && commaSplit[0].length < 40) return commaSplit[0].trim();
    const words = firstLine.split(/\s+/).filter(Boolean);
    return words.slice(0, 2).join(" ") || "Candidate";
  };

  const scoreCandidate = (resumeText, requirements) => {
    const resumeWords = new Set(extractKeywords(resumeText));
    const matched = [];
    const unmatched = [];

    requirements.forEach((req) => {
      const reqWords = extractKeywords(req);
      if (reqWords.length === 0) return;
      const hits = reqWords.filter((w) => resumeWords.has(w)).length;
      const ratio = hits / reqWords.length;
      if (ratio >= 0.3) matched.push(req);
      else unmatched.push(req);
    });

    const total = matched.length + unmatched.length;
    const score = total > 0 ? Math.round((matched.length / total) * 100) : 0;
    return { score, matched, unmatched };
  };

  const buildReasoning = (matched) => {
    if (matched.length === 0) return "Resume text did not clearly cover the JD's stated requirements.";
    const cited = matched.slice(0, 2).join("; ");
    return `Matches on: ${cited}${matched.length > 2 ? `, and ${matched.length - 2} more requirement${matched.length - 2 > 1 ? "s" : ""}` : ""}.`;
  };

  const buildGaps = (unmatched) => {
    if (unmatched.length === 0) return "None significant — covers all stated requirements.";
    return `Gap: ${unmatched[0]}${unmatched.length > 1 ? ` (and ${unmatched.length - 1} more)` : ""}.`;
  };

  const runMatch = async () => {
    setLoading(true);
    setError("");
    setResults(null);

    const filled = resumes.filter((r) => r.trim().length > 0);
    if (!jd.trim() || filled.length === 0) {
      setError("Add a job description and at least one resume before running the match.");
      setLoading(false);
      return;
    }

    // Small artificial delay so the loading state is visible — this runs
    // instantly since it's local computation, not a network call.
    await new Promise((resolve) => setTimeout(resolve, 500));

    const requirements = extractRequirements(jd);
    const scored = filled.map((resumeText) => {
      const name = extractName(resumeText);
      const { score, matched, unmatched } = scoreCandidate(resumeText, requirements);
      return {
        name,
        score,
        reasoning: buildReasoning(matched),
        gaps: buildGaps(unmatched),
      };
    });

    scored.sort((a, b) => b.score - a.score);
    setResults(scored);
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: 20, fontWeight: 500, margin: "0 0 4px" }}>Candidate match</h1>
        <p style={{ fontSize: 13, color: "#5B6472", margin: 0 }}>
          v1 scope: scoring and reasoning only. No auto-rejection, no ATS integration.
        </p>
      </div>

      <div style={{ marginBottom: "1.25rem" }}>
        <label style={{ fontSize: 13, fontWeight: 500, display: "block", marginBottom: 6 }}>
          Job description
        </label>
        <textarea
          value={jd}
          onChange={(e) => setJd(e.target.value)}
          rows={6}
          style={{
            width: "100%",
            fontSize: 13,
            padding: 10,
            border: "0.5px solid #E1E4E8",
            borderRadius: "8px",
            background: "#FFFFFF",
            color: "#1A1F27",
            resize: "vertical",
            boxSizing: "border-box",
            fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif",
          }}
        />
      </div>

      <div style={{ marginBottom: "1.25rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <label style={{ fontSize: 13, fontWeight: 500 }}>Candidate resumes</label>
          <button onClick={addResume} style={{ fontSize: 12, padding: "4px 10px" }}>
            <i className="ti ti-plus" style={{ fontSize: 14, verticalAlign: -2, marginRight: 4 }} aria-hidden="true" />
            Add candidate
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {resumes.map((r, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <textarea
                value={r}
                onChange={(e) => updateResume(i, e.target.value)}
                rows={2}
                placeholder="Paste resume summary or notes for this candidate"
                style={{
                  flex: 1,
                  fontSize: 13,
                  padding: 10,
                  border: "0.5px solid #E1E4E8",
                  borderRadius: "8px",
                  background: "#FFFFFF",
                  color: "#1A1F27",
                  resize: "vertical",
                  boxSizing: "border-box",
                  fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif",
                }}
              />
              <button
                onClick={() => removeResume(i)}
                aria-label="Remove candidate"
                style={{ padding: "8px 10px", flexShrink: 0 }}
              >
                <i className="ti ti-x" style={{ fontSize: 14 }} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <p style={{ fontSize: 13, color: "#B3261E", marginBottom: 12 }}>{error}</p>
      )}

      <button
        onClick={runMatch}
        disabled={loading}
        style={{
          width: "100%",
          padding: "10px 0",
          fontSize: 14,
          fontWeight: 500,
          background: "#F5F6F8",
          border: "0.5px solid #C7CCD3",
          borderRadius: "8px",
          cursor: loading ? "default" : "pointer",
        }}
      >
        {loading ? "Scoring candidates…" : "Run match"}
      </button>

      {results && (
        <div style={{ marginTop: "1.75rem", display: "flex", flexDirection: "column", gap: 10 }}>
          {results.map((c, i) => {
            const sc = scoreColor(c.score);
            return (
              <div
                key={i}
                style={{
                  border: "0.5px solid #E1E4E8",
                  borderRadius: 12,
                  padding: "1rem 1.25rem",
                  background: "#FFFFFF",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 500 }}>{c.name}</span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      padding: "3px 10px",
                      borderRadius: "8px",
                      background: sc.bg,
                      color: sc.text,
                    }}
                  >
                    {c.score} · {sc.label}
                  </span>
                </div>
                <p style={{ fontSize: 13, color: "#5B6472", margin: "0 0 6px", lineHeight: 1.6 }}>
                  {c.reasoning}
                </p>
                <p style={{ fontSize: 13, color: "#8A93A0", margin: 0, lineHeight: 1.6 }}>
                  <i className="ti ti-alert-triangle" style={{ fontSize: 13, verticalAlign: -1, marginRight: 4 }} aria-hidden="true" />
                  {c.gaps}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
