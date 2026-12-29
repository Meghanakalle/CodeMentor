import { useEffect, useState } from "react";
import { downloadSessionMarkdown } from "./utils/exportSession";
import {
  createSession,
  deleteSession,
  generatePracticeQuestions,
  getSession,
  listSessions,
  updateSessionFeedback,
} from "./api/client";

function OutlineIcon({ name, size = 18 }) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };

  switch (name) {
    case "code":
      return (
        <svg {...props}>
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      );
    case "bulb":
      return (
        <svg {...props}>
          <path d="M9 18h6" />
          <path d="M10 22h4" />
          <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
        </svg>
      );
    case "eye":
      return (
        <svg {...props}>
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "layers":
      return (
        <svg {...props}>
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
      );
    case "clock":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      );
    case "trash":
      return (
        <svg {...props}>
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6" />
          <path d="M14 11v6" />
        </svg>
      );
    default:
      return null;
  }
}

function normalizeSession(payload) {
  return payload?.session ?? payload?.data ?? payload;
}

function extractFirstErrorText(errors) {
  if (!Array.isArray(errors) || errors.length === 0) return "";
  const first = errors[0];
  if (typeof first === "string") return first;
  if (first && typeof first === "object") {
    return (
      first.cause ||
      first.message ||
      first.description ||
      first.reason ||
      first.error ||
      ""
    );
  }
  return "";
}

function buildSummaryText(analysis) {
  if (!analysis || typeof analysis !== "object") return "No summary available.";
  if (analysis.summary) return analysis.summary;

  const errorText = extractFirstErrorText(analysis.errors);
  const concept = analysis.concept || analysis.error_category || "";
  const combined = [concept, errorText].filter(Boolean).join(" — ");

  return combined || analysis.root_cause || "No summary available.";
}

export default function App() {
  const [activeTab, setActiveTab] = useState("submission");

  // Submission state
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState("python");
  const [difficulty, setDifficulty] = useState("beginner");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [question, setQuestion] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Active session state
  const [currentSession, setCurrentSession] = useState(null);
  const [showHints, setShowHints] = useState(false);
  const [showCorrection, setShowCorrection] = useState(false);
  const [copiedCorrection, setCopiedCorrection] = useState(false);
  const [revealedAnswers, setRevealedAnswers] = useState({});
  const [generatingPractice, setGeneratingPractice] = useState(false);
  const [feedbackSaving, setFeedbackSaving] = useState(false);

  // History state
  const [sessions, setSessions] = useState([]);
  const [filterLang, setFilterLang] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [banner, setBanner] = useState(null);

  const activeSessionId = currentSession?.id;

  async function loadHistory(lang = filterLang, q = searchQuery) {
    setLoadingHistory(true);
    try {
      const data = await listSessions({ language: lang, q });
      setSessions(Array.isArray(data) ? data : data?.results || []);
    } catch (err) {
      setBanner({ type: "danger", text: err.message });
    } finally {
      setLoadingHistory(false);
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingHistory(true);
      try {
        const data = await listSessions({ language: "", q: "" });
        if (active) {
          setSessions(Array.isArray(data) ? data : data?.results || []);
        }
      } catch (err) {
        if (active) {
          setBanner({ type: "danger", text: err.message });
        }
      } finally {
        if (active) {
          setLoadingHistory(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function resetRevealsForSession(session) {
    const normalized = normalizeSession(session);
    setCurrentSession(normalized && typeof normalized === "object" ? normalized : null);
    setShowHints(false);
    setShowCorrection(false);
    setCopiedCorrection(false);
    setRevealedAnswers({});
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setBanner(null);

    if (!codeSnippet.trim() && !errorMessage.trim() && !question.trim()) {
      setBanner({
        type: "warning",
        text: "Provide at least a code snippet, error message, or debugging question.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const created = await createSession({
        title: title.trim() || "Untitled Debug Session",
        language,
        difficulty,
        code_snippet: codeSnippet,
        error_message: errorMessage,
        question,
      });
      resetRevealsForSession(created);
      setActiveTab("explanation");
      await loadHistory();
    } catch (err) {
      setBanner({ type: "danger", text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOpenSession(id) {
    if (id == null) return;
    setBanner(null);
    try {
      const session = await getSession(id);
      resetRevealsForSession(session);
      setActiveTab("explanation");
    } catch (err) {
      setBanner({ type: "danger", text: err.message });
    }
  }

  async function handleDeleteSession(id) {
    if (id == null) return;
    setBanner(null);
    try {
      await deleteSession(id);
      if (currentSession?.id === id) {
        setCurrentSession(null);
      }
      await loadHistory();
    } catch (err) {
      setBanner({ type: "danger", text: err.message });
    }
  }

  async function handleFeedback(helpful) {
    if (!activeSessionId) {
      setBanner({
        type: "warning",
        text: "Select or create a session before saving feedback.",
      });
      return;
    }
    setFeedbackSaving(true);
    setBanner(null);
    try {
      const updated = await updateSessionFeedback(activeSessionId, helpful);
      const normalized = normalizeSession(updated);
      setCurrentSession((prev) => ({
        ...prev,
        ...(normalized && typeof normalized === "object" ? normalized : {}),
        id: normalized?.id ?? prev?.id,
      }));
      await loadHistory();
    } catch (err) {
      setBanner({ type: "danger", text: err.message });
    } finally {
      setFeedbackSaving(false);
    }
  }

  async function handleGeneratePractice() {
    if (!activeSessionId) {
      setBanner({
        type: "warning",
        text: "Select or create a session before generating practice questions.",
      });
      return;
    }
    setGeneratingPractice(true);
    setBanner(null);
    try {
      const updated = await generatePracticeQuestions(activeSessionId, 3);
      const normalized = normalizeSession(updated);
      setCurrentSession((prev) => {
        if (!prev) return normalized && typeof normalized === "object" ? normalized : null;
        if (normalized && typeof normalized === "object" && !Array.isArray(normalized)) {
          return {
            ...prev,
            ...normalized,
            id: normalized.id ?? prev.id,
          };
        }
        const questions = Array.isArray(normalized?.practice_questions)
          ? normalized.practice_questions
          : Array.isArray(normalized)
            ? normalized
            : prev.practice_questions;
        return {
          ...prev,
          id: prev.id,
          practice_questions: questions,
        };
      });
      setRevealedAnswers({});
      setActiveTab("practice");
    } catch (err) {
      setBanner({ type: "danger", text: err.message });
    } finally {
      setGeneratingPractice(false);
    }
  }

  async function handleCopyCorrection() {
    if (!correctionText) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(correctionText);
      } else {
        const ta = document.createElement("textarea");
        ta.value = correctionText;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopiedCorrection(true);
      setTimeout(() => setCopiedCorrection(false), 1800);
    } catch {
      setBanner({
        type: "warning",
        text: "Could not copy automatically. Select and copy the code manually.",
      });
    }
  }

  function togglePracticeField(key, field) {
    setRevealedAnswers((prev) => {
      const current = prev[key] || { hint: false, answer: false };
      return {
        ...prev,
        [key]: { ...current, [field]: !current[field] },
      };
    });
  }

  const analysis = currentSession?.analysis || {};
  const hints = Array.isArray(analysis.hints) ? analysis.hints : [];
  const summaryText = buildSummaryText(analysis);
  const rootCauseText =
    analysis.root_cause ||
    (!analysis.summary && analysis.concept ? extractFirstErrorText(analysis.errors) : "");
  const correctionText =
    analysis.suggested_correction ||
    analysis.corrected_code ||
    "No correction provided.";
  const practiceQuestions = Array.isArray(currentSession?.practice_questions)
    ? currentSession.practice_questions
    : [];

  const categoryOptions = Array.from(
    new Set(
      sessions
        .map((s) => s.analysis?.error_category || s.analysis?.concept || "")
        .map((v) => v.trim())
        .filter(Boolean)
    )
  );

  const visibleSessions = filterCategory
    ? sessions.filter(
      (s) =>
        (s.analysis?.error_category || s.analysis?.concept || "") ===
        filterCategory
    )
    : sessions;

  return (
    <div className="min-vh-100 d-flex flex-column">
      <nav className="navbar cm-navbar sticky-top">
        <div className="container py-2 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            <span className="cm-brand-badge">
              <OutlineIcon name="code" size={18} />
            </span>
            <div>
              <span className="fw-bold cm-heading fs-5">CodeMentor</span>
              <span className="text-secondary small ms-2 d-none d-sm-inline">
                Guided Debugging Workspace
              </span>
            </div>
          </div>

          <ul className="nav nav-pills gap-1">
            {[
              { id: "submission", label: "Submission", icon: "code" },
              { id: "explanation", label: "Explanation", icon: "bulb" },
              { id: "practice", label: "Practice", icon: "layers" },
              { id: "history", label: "History", icon: "clock" },
            ].map((tab) => (
              <li className="nav-item" key={tab.id}>
                <button
                  type="button"
                  className={`nav-link d-flex align-items-center gap-1 ${activeTab === tab.id ? "active cm-btn-primary" : "text-dark"
                    }`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <OutlineIcon name={tab.icon} size={15} />
                  <span>{tab.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <main className="container my-4 flex-grow-1">
        {banner && (
          <div
            className={`alert alert-${banner.type} alert-dismissible fade show`}
            role="alert"
          >
            {banner.text}
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={() => setBanner(null)}
            />
          </div>
        )}

        {/* 1. SUBMISSION */}
        {activeTab === "submission" && (
          <section className="cm-card p-4">
            <h1 className="h4 mb-1">Submit Code for Guided Analysis</h1>
            <p className="text-secondary small mb-4">
              Hints and suggested fixes stay hidden until you choose to reveal them.
            </p>

            <form onSubmit={handleSubmit}>
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-medium">Session Title</label>
                  <input
                    type="text"
                    className="form-control"
                    maxLength={150}
                    placeholder="e.g., List index out of range in loop"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label fw-medium">Language</label>
                  <select
                    className="form-select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    <option value="python">Python</option>
                    <option value="javascript">JavaScript</option>
                    <option value="typescript">TypeScript</option>
                    <option value="java">Java</option>
                    <option value="cpp">C++</option>
                    <option value="sql">SQL</option>
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label fw-medium">Difficulty</label>
                  <select
                    className="form-select"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-medium">Code Snippet</label>
                <textarea
                  className="form-control font-monospace"
                  rows={7}
                  placeholder="Paste the snippet you are debugging..."
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                />
              </div>

              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <label className="form-label fw-medium">Error Message</label>
                  <textarea
                    className="form-control font-monospace"
                    rows={3}
                    placeholder="Traceback or compiler error..."
                    value={errorMessage}
                    onChange={(e) => setErrorMessage(e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-medium">Question</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    maxLength={500}
                    placeholder="What behavior surprised you?"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn cm-btn-primary px-4"
                disabled={submitting}
              >
                {submitting ? "Analyzing..." : "Analyze Session"}
              </button>
            </form>
          </section>
        )}

        {/* 2. EXPLANATION */}
        {activeTab === "explanation" && (
          <section className="cm-card p-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setActiveTab("history")}
              >
                &larr; Back to History
              </button>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={() => setActiveTab("submission")}
              >
                New Session
              </button>
            </div>

            {!currentSession ? (
              <div className="text-center py-5 text-secondary">
                No session selected yet. Submit a snippet or open one from History.
              </div>
            ) : (
              <>
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                  <div>
                    <h1 className="h4 mb-1">{currentSession.title}</h1>
                    <div className="d-flex flex-wrap gap-2 small text-secondary">
                      <span className="badge text-bg-light border">
                        {currentSession.language}
                      </span>
                      <span className="badge text-bg-light border">
                        {currentSession.difficulty}
                      </span>
                      {(analysis.error_category || analysis.concept) && (
                        <span className="badge text-bg-light border">
                          {analysis.error_category || analysis.concept}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn cm-btn-primary"
                    onClick={handleGeneratePractice}
                    disabled={!activeSessionId || generatingPractice}
                  >
                    {generatingPractice
                      ? "Generating..."
                      : "Generate 3 Practice Questions"}
                  </button>
                </div>

                <div className="cm-callout p-3 mb-4">
                  <div className="fw-semibold mb-1">Summary &amp; Root Cause</div>
                  <p className="mb-2">{summaryText}</p>
                  {rootCauseText && rootCauseText !== summaryText && (
                    <p className="mb-0 small text-secondary">
                      <strong>Root cause:</strong> {rootCauseText}
                    </p>
                  )}
                </div>

                <div className="d-flex flex-wrap gap-2 mb-3">
                  <button
                    type="button"
                    className="btn btn-outline-primary d-inline-flex align-items-center gap-1"
                    onClick={() => setShowHints((v) => !v)}
                  >
                    <OutlineIcon name="bulb" size={16} />
                    <span>
                      {showHints ? "Hide Hints" : `Reveal Hints (${hints.length})`}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-primary d-inline-flex align-items-center gap-1"
                    onClick={() => setShowCorrection((v) => !v)}
                  >
                    <OutlineIcon name="eye" size={16} />
                    <span>
                      {showCorrection
                        ? "Hide Suggested Correction"
                        : "Reveal Suggested Correction"}
                    </span>
                  </button>
                </div>

                {showHints && (
                  <div className="mb-4">
                    <h2 className="h6">Progressive Hints</h2>
                    {hints.length === 0 ? (
                      <p className="text-secondary small">No hints recorded.</p>
                    ) : (
                      <ol className="list-group list-group-numbered">
                        {hints.map((hint, idx) => (
                          <li key={idx} className="list-group-item">
                            {typeof hint === "string"
                              ? hint
                              : hint?.text || hint?.hint || JSON.stringify(hint)}
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}

                {showCorrection && (
                  <div className="mb-4">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                      <h2 className="h6 mb-0">Suggested Correction</h2>
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={handleCopyCorrection}
                        >
                          {copiedCorrection ? "Copied!" : "Copy Fix"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => downloadSessionMarkdown(currentSession)}
                        >
                          Export .md
                        </button>
                      </div>
                    </div>
                    <pre className="cm-code mb-0">{correctionText}</pre>
                  </div>
                )}

                <hr />
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <span className="small text-secondary">
                    Was this explanation helpful?
                  </span>
                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className={`btn btn-sm ${currentSession.helpful === true
                        ? "btn-success"
                        : "btn-outline-secondary"
                        }`}
                      disabled={!activeSessionId || feedbackSaving}
                      onClick={() => handleFeedback(true)}
                    >
                      Helpful
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${currentSession.helpful === false
                        ? "btn-danger"
                        : "btn-outline-secondary"
                        }`}
                      disabled={!activeSessionId || feedbackSaving}
                      onClick={() => handleFeedback(false)}
                    >
                      Needs Work
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* 3. PRACTICE */}
        {activeTab === "practice" && (
          <section className="cm-card p-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h1 className="h4 mb-1">Practice Questions</h1>
                <p className="text-secondary small mb-0">
                  Try answering each prompt before revealing the hint or sample answer.
                </p>
              </div>
              <div className="d-flex flex-wrap gap-2">
                {currentSession && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setActiveTab("explanation")}
                  >
                    &larr; Back to Explanation
                  </button>
                )}
                {currentSession && (
                  <button
                    type="button"
                    className="btn cm-btn-primary"
                    onClick={handleGeneratePractice}
                    disabled={!activeSessionId || generatingPractice}
                  >
                    {generatingPractice
                      ? "Generating..."
                      : "Regenerate 3 Questions"}
                  </button>
                )}
              </div>
            </div>

            {practiceQuestions.length === 0 ? (
              <div className="text-center py-5 text-secondary">
                No practice questions for this session yet. Click{" "}
                <strong>Generate 3 Practice Questions</strong> from Explanation.
              </div>
            ) : (
              <div className="vstack gap-3">
                {practiceQuestions.map((pq, index) => {
                  const key = pq.id ?? index;
                  const state = revealedAnswers[key] || {
                    hint: false,
                    answer: false,
                  };
                  return (
                    <div key={key} className="border rounded-3 p-3 bg-white">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="fw-semibold">Question {index + 1}</span>
                        <span className="badge text-bg-light border">
                          {pq.difficulty || currentSession?.difficulty}
                        </span>
                      </div>
                      <p className="mb-3">{pq.question}</p>

                      <div className="d-flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => togglePracticeField(key, "hint")}
                        >
                          {state.hint ? "Hide Hint" : "Show Hint"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => togglePracticeField(key, "answer")}
                        >
                          {state.answer
                            ? "Hide Sample Answer"
                            : "Show Sample Answer"}
                        </button>
                      </div>

                      {state.hint && (
                        <div className="cm-callout p-2 mt-3 small">
                          <strong>Hint:</strong> {pq.hint || "No hint provided."}
                        </div>
                      )}
                      {state.answer && (
                        <pre className="cm-code mt-3 mb-0">
                          {pq.sample_answer || "No sample answer provided."}
                        </pre>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* 4. HISTORY */}
        {activeTab === "history" && (
          <section className="cm-card p-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h1 className="h4 mb-0">Session History</h1>
              {currentSession && (
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => setActiveTab("explanation")}
                >
                  Back to Current Explanation
                </button>
              )}
            </div>

            <form
              className="row g-2 mb-4"
              onSubmit={(e) => {
                e.preventDefault();
                loadHistory(filterLang, searchQuery);
              }}
            >
              <div className="col-md-4">
                <input
                  type="search"
                  className="form-control"
                  placeholder="Search title, question, or error..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="col-md-2">
                <select
                  className="form-select"
                  value={filterLang}
                  onChange={(e) => {
                    const nextLang = e.target.value;
                    setFilterLang(nextLang);
                    loadHistory(nextLang, searchQuery);
                  }}
                >
                  <option value="">All languages</option>
                  <option value="python">Python</option>
                  <option value="javascript">JavaScript</option>
                  <option value="typescript">TypeScript</option>
                  <option value="java">Java</option>
                  <option value="cpp">C++</option>
                  <option value="sql">SQL</option>
                </select>
              </div>
              <div className="col-md-3">
                <select
                  className="form-select"
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="">All categories</option>
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-3 d-flex gap-2">
                <button type="submit" className="btn cm-btn-primary">
                  Filter
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => {
                    setFilterLang("");
                    setFilterCategory("");
                    setSearchQuery("");
                    loadHistory("", "");
                  }}
                >
                  Reset
                </button>
              </div>
            </form>

            {loadingHistory ? (
              <p className="text-secondary small">Loading sessions...</p>
            ) : visibleSessions.length === 0 ? (
              <p className="text-secondary small mb-0">
                No saved sessions match your filter.
              </p>
            ) : (
              <div className="list-group">
                {visibleSessions.map((s) => (
                  <div
                    key={s.id}
                    className="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2"
                  >
                    <div>
                      <button
                        type="button"
                        className="btn btn-link p-0 fw-semibold text-decoration-none text-start"
                        onClick={() => handleOpenSession(s.id)}
                      >
                        {s.title}
                      </button>
                      <div className="small text-secondary">
                        {s.language} • {s.difficulty}
                        {(s.analysis?.error_category || s.analysis?.concept) &&
                          ` • ${s.analysis?.error_category || s.analysis?.concept}`}
                        {s.helpful === true && " • Helpful"}
                        {s.helpful === false && " • Needs Work"}
                      </div>
                    </div>
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => handleOpenSession(s.id)}
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger d-inline-flex align-items-center"
                        aria-label={`Delete ${s.title}`}
                        onClick={() => handleDeleteSession(s.id)}
                      >
                        <OutlineIcon name="trash" size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}