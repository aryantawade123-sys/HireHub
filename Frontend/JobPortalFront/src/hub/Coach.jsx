import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Sparkles, Send, Mic, RotateCcw } from "lucide-react";
import api from "../api/client";
import { toast } from "react-toastify";
export default function Coach() {
  const job = useLocation().state || {};
  const navigate = useNavigate();
  const [title, setTitle] = useState(job.title || "");
  const [description, setDescription] = useState((job.description || "").slice(0, 2500));
  const [skills, setSkills] = useState("");
  const [includeResume, include] = useState(false);
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState([]);
  const [busy, wait] = useState(false);
  const stream = useRef(null);
  useEffect(() => {
    api
      .get("/user/me")
      .then(({ data }) => setSkills((s) => s || data.skills?.join(", ") || ""))
      .catch(() => toast.info("Enter your skills manually."));
  }, []);
  useEffect(() => {
    stream.current.scrollTop = stream.current.scrollHeight;
  }, [history]);
  async function ask(q) {
    if (!description.trim() || !skills.trim() || !q.trim())
      return toast.info("Add a job description, your skills and a question.");
    wait(true);
    try {
      const { data } = await api.post(
        "/ai/coach",
        {
          description: [title, description].filter(Boolean).join("\n").slice(0,2500),
          skills,
          includeResume,
          question: q,
          history: JSON.stringify(history).slice(-5000),
        },
        { timeout: 65000 },
      );
      setHistory([...history, { question: q, ...data }]);
      setQuestion("");
    } catch (e) {
      toast.error(e.response?.data?.message || "Unable to reach your coach. Please try again.");
    } finally {
      wait(false);
    }
  }
  function practice() {
    if (!title.trim() || !description.trim() || !skills.trim())
      return toast.info("Enter a role, job description and skills first.");
    navigate("/mock-interview", {
      state: {
        title,
        description: ("Candidate skills: " + skills + "\nJob description: " + description).slice(
          0,
          2500,
        ),
      },
    });
  }
  return (
    <main className="hh frame stack">
      <div>
        <div className="eyebrow">Career studio / Preparation</div>
        <h1>Prepare for your next role</h1>
        <p>Compare your experience with a job, then practice answering questions out loud.</p>
      </div>
      <div className="split">
        <section className="panel stack">
          <h2>Target role</h2>
          <label>
            Job title
            <input
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Backend engineer"
            />
          </label>
          <label>
            Job description
            <textarea
              rows={6}
              maxLength={2500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paste the responsibilities and requirements…"
            />
          </label>
          <label>
            Your skills
            <textarea
              rows={3}
              maxLength={800}
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="Java, SQL, Docker…"
            />
          </label>
          <small>Skills come from your uploaded PDF. Edit them here for this session.</small>
          <label>
            <input type="checkbox" checked={includeResume} onChange={(e) => include(e.target.checked)} />{" "}
            Include resume text in coaching
          </label>
          <small>
            AI requests share your inputs and chat history with Anthropic. Leave contact details out.
            Clear chat to remove prior context.
          </small>
          <button onClick={practice}>
            <Mic size={16} /> Practice interview
          </button>
        </section>
        <section className="panel stack">
          <div className="row justify-between">
            <h2 className="row">
              <Sparkles size={20} color="#2456bb" /> Career coach
            </h2>
            <button disabled={busy} onClick={() => setHistory([])}>
              <RotateCcw size={14} /> Clear chat
            </button>
          </div>
          <div ref={stream} className="stream" aria-live="polite">
            <div className="bubble">
              What would you like to work on? I can help you prioritize skills, improve a resume bullet
              or plan a practice project.
            </div>
            {history.map((item, i) => (
              <div className="stack" key={i}>
                <p className="bubble mine">{item.question}</p>
                <div className="bubble">
                  <b>{item.mode}</b>
                  <p>{item.answer}</p>
                </div>
              </div>
            ))}
            {busy && <small>Comparing your experience with the role…</small>}
          </div>
          <div className="row">
            {["Which skills should I learn first?", "Improve my resume", "Plan a 7-day project"].map(
              (q) => (
                <button key={q} disabled={busy} onClick={() => ask(q)}>
                  {q}
                </button>
              ),
            )}
          </div>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              ask(question);
            }}
          >
            <input
              className="flex-1"
              aria-label="Question"
              placeholder="Ask about this role…"
              maxLength={1200}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <button className="primary" disabled={busy}>
              <Send size={16} /> Send
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
