import { useState } from "react";
import { matchJobDescription } from "../api/chat.js";

const SAMPLE_JD = `AI / Backend Engineer (Entry-Level / Intern)
Requirements:
- Strong Python skills and experience building REST APIs with FastAPI
- Hands-on experience with LLMs, RAG, embeddings, and vector databases (e.g., Pinecone)
- Familiarity with AWS cloud services (Lambda, S3, Bedrock, DynamoDB)
- Experience with Docker, Git, and CI/CD pipelines
- Nice to have: Kubernetes and 2+ years of production industry experience`;

export default function JobMatchView() {
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    const trimmed = jobDescription.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError("");

    try {
      const data = await matchJobDescription(trimmed);
      setResult(data);
    } catch (err) {
      setError(
        err?.message ||
          "Failed to analyze job description. Make sure the FastAPI backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  const score = Math.max(0, Math.min(100, Number(result?.match_score ?? 0)));

  return (
    <section className="jd-container">
      <div className="jd-inner">
        <div className="jd-hero">
          <span className="welcome-badge">HR Evaluation Tool</span>
          <h1>Job Description Matcher</h1>
          <p className="jd-subtitle">
            Paste any job description to evaluate Samarth&apos;s suitability,
            matching strengths, missing skills, and interview recommendation.
          </p>
        </div>

        <form className="jd-form" onSubmit={handleAnalyze}>
          <div className="jd-form-header">
            <label htmlFor="jd-textarea" className="jd-label">
              Job Description
            </label>
            <button
              type="button"
              className="jd-sample-btn"
              onClick={() => setJobDescription(SAMPLE_JD)}
              disabled={loading}
            >
              Load sample JD
            </button>
          </div>

          <textarea
            id="jd-textarea"
            className="jd-textarea"
            rows={7}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the role requirements, responsibilities, and desired skills here..."
            disabled={loading}
          />

          <div className="jd-form-actions">
            {result && (
              <button
                type="button"
                className="jd-clear-btn"
                onClick={() => {
                  setJobDescription("");
                  setResult(null);
                  setError("");
                }}
                disabled={loading}
              >
                Clear
              </button>
            )}

            <button
              type="submit"
              className="jd-submit-btn"
              disabled={!jobDescription.trim() || loading}
            >
              {loading ? (
                <>
                  <span className="btn-spinner" aria-hidden="true" />
                  <span>Analyzing candidate fit...</span>
                </>
              ) : (
                "Analyze Match"
              )}
            </button>
          </div>
        </form>

        {error && (
          <div className="jd-error" role="alert">
            {error}
          </div>
        )}

        {result && (
          <div className="jd-results" aria-live="polite">
            <div className="jd-score-grid">
              <div className="jd-stat-card">
                <div className="jd-stat-label">Match Score</div>
                <div className="jd-score-row">
                  <span className="jd-score-value">{score}%</span>
                  <div className="jd-progress-track">
                    <div
                      className="jd-progress-fill"
                      style={{ width: `${score}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="jd-stat-card">
                <div className="jd-stat-label">Candidate Suitability</div>
                <span
                  className={`jd-pill ${
                    result.suitable ? "pill-positive" : "pill-negative"
                  }`}
                >
                  {result.suitable ? "Suitable" : "Not Suitable"}
                </span>
              </div>

              <div className="jd-stat-card">
                <div className="jd-stat-label">Interview Recommendation</div>
                <span
                  className={`jd-pill ${
                    result.should_interview ? "pill-positive" : "pill-warning"
                  }`}
                >
                  {result.should_interview
                    ? "Yes — Schedule Interview"
                    : "No — Gaps Too High"}
                </span>
              </div>
            </div>

            <div className="jd-summary-card">
              <h2>Evaluation Summary</h2>
              <p>{result.summary}</p>
            </div>

            <div className="jd-lists-grid">
              <div className="jd-list-card">
                <h2 className="jd-list-title strengths">
                  Candidate Strengths ({result.strengths?.length ?? 0})
                </h2>
                {result.strengths?.length ? (
                  <ul>
                    {result.strengths.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="jd-empty-list">
                    No directly matching strengths identified.
                  </p>
                )}
              </div>

              <div className="jd-list-card">
                <h2 className="jd-list-title missing">
                  Missing Skills / Gaps ({result.missing_skills?.length ?? 0})
                </h2>
                {result.missing_skills?.length ? (
                  <ul>
                    {result.missing_skills.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="jd-empty-list">No missing skills flagged.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
