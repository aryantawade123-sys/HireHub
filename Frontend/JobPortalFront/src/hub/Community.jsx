import { useContext, useEffect, useRef, useState } from "react";
import api from "../api/client";
import { AuthContext } from "../context/AuthContext";
import { toast } from "react-toastify";
const error = (e) => toast.error(e.response?.data?.message || "Unable to complete this request.");
function Verify({ refresh }) {
  const dialog = useRef(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const form = e.currentTarget;
    try {
      await api.post(
        "/api/company/verify-email" + (sent ? "/confirm" : ""),
        sent ? { email, code: form.elements.code.value } : { email },
      );
      if (sent) {
        dialog.current.close();
        toast.success("Work email verified");
        refresh();
        setSent(false);
        form.reset();
      } else setSent(true);
    } catch (e) {
      error(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button onClick={() => dialog.current.showModal()}>Verify Work Email</button>
      <dialog className="panel" ref={dialog}>
        <form className="stack" onSubmit={submit}>
          <h2>Verify your work email</h2>
          <small>Only a matching company domain earns a badge. Your address stays private.</small>
          <label>
            Work email
            <input
              type="email"
              required
              readOnly={sent}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          {sent && (
            <>
              <label>
                Six-digit code · valid for 5 minutes
                <input name="code" pattern="[0-9]{6}" inputMode="numeric" required />
              </label>
              <button type="button" onClick={() => setSent(false)}>
                Change email or resend
              </button>
            </>
          )}
          <div className="row">
            <button disabled={busy} className="primary">
              {sent ? "Confirm" : "Send code"}
            </button>
            <button type="button" onClick={() => dialog.current.close()}>
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
function Badge({ item }) {
  return item.isVerifiedEmployee ? <span className="pill">✓ Work email verified</span> : null;
}
export default function Community({ companyName }) {
  const { user } = useContext(AuthContext);
  const [tab, setTab] = useState("reviews");
  const [data, setData] = useState(null);
  const [reply, setReply] = useState(null);
  const [version, update] = useState(0);
  const [busy, setBusy] = useState(false);
  const refresh = () => {
    update((v) => v + 1);
    window.dispatchEvent(new CustomEvent("review-change", { detail: companyName }));
  };
  useEffect(() => {
    let active = true;
    api
      .get("/api/" + tab, { params: { companyName } })
      .then((r) => {
        if (active) setData(r.data);
      })
      .catch((e) => {
        if (active) {
          setData(false);
          error(e);
        }
      });
    return () => {
      active = false;
    };
  }, [companyName, tab, version]);
  async function save(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try {
      await api.post("/api/" + tab, {
        companyName,
        ...Object.fromEntries(new FormData(form)),
        ...(tab === "discussions" ? { parentId: reply?.id } : {}),
      });
      form.reset();
      setReply(null);
      refresh();
      toast.success("Published");
    } catch (e) {
      error(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="hh panel stack mb-6">
      <div className="row justify-between">
        <h2>Company Reviews & Ratings</h2>
        {user && <Verify refresh={refresh} />}
      </div>
      <div className="row">
        {["reviews", "discussions"].map((t) => (
          <button
            key={t}
            className={tab === t ? "primary" : ""}
            onClick={() => {
              if (tab !== t) {
                setData(null);
                setTab(t);
                setReply(null);
              }
            }}
          >
            {t === "reviews" ? "Reviews" : "Company Q&A"}
          </button>
        ))}
      </div>
      {data === false ? (
        <button onClick={refresh}>Retry</button>
      ) : !data ? (
        <p>Loading…</p>
      ) : (
        <div className="split">
          {!user ? (
            <button onClick={() => window.dispatchEvent(new CustomEvent("hirehub:open-auth-modal"))}>
              Sign in to contribute
            </button>
          ) : (
            <form className="stack" onSubmit={save}>
              {tab === "reviews" ? (
                <>
                  {["overallRating", "cultureRating", "salaryGrowthRating"].map((k, i) => (
                    <label key={k}>
                      {["Overall", "Culture", "Salary growth"][i]}
                      <select required name={k} defaultValue="">
                        <option disabled value="">
                          Choose rating
                        </option>
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option value={n} key={n}>
                            {"★".repeat(n)}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                  <label>
                    Interview difficulty
                    <select name="interviewDifficulty">
                      {["EASY", "MEDIUM", "HARD"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Pros
                    <textarea name="pros" required maxLength={2000} />
                  </label>
                  <label>
                    Cons
                    <textarea name="cons" required maxLength={2000} />
                  </label>
                </>
              ) : (
                <>
                  {reply && (
                    <button type="button" onClick={() => setReply(null)}>
                      Cancel reply
                    </button>
                  )}
                  <label>
                    {reply ? "Reply to: " + reply.content : "Ask a question"}
                    <textarea required maxLength={2000} name="content" />
                  </label>
                </>
              )}
              <button disabled={busy} className="primary">
                {tab === "reviews" ? "Publish review" : reply ? "Post reply" : "Ask community"}
              </button>
            </form>
          )}
          <div className="stack">
            {tab === "reviews" ? (
              <>
                {data.reviews.length ? (
                  <div className="row">
                    {["overall", "culture", "salaryGrowth"].map((k, i) => (
                      <span className="pill" key={k}>
                        {["Overall", "Culture", "Salary growth"][i]} ★ {data[k].toFixed(1)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p>No reviews yet. Share your experience at {companyName}.</p>
                )}
                {data.reviews.map((r) => (
                  <article key={r.id} className="panel stack">
                    <div className="row">
                      <b className="text-amber-600">{"★".repeat(r.overallRating)}</b>
                      <Badge item={r} />
                      <small>Interview · {r.interviewDifficulty}</small>
                    </div>
                    <p>
                      <b>Pros</b> {r.pros}
                    </p>
                    <p>
                      <b>Cons</b> {r.cons}
                    </p>
                  </article>
                ))}
              </>
            ) : (
              <>
                {!data.length && <p>Start a conversation about the team or hiring process.</p>}
                {data
                  .filter((d) => !d.parentId)
                  .map((d) => (
                    <article key={d.id} className="panel stack">
                      <p>
                        <b>{d.content}</b> <Badge item={d} />
                      </p>
                      {data
                        .filter((r) => r.parentId === d.id)
                        .map((r) => (
                          <p className="bubble" key={r.id}>
                            {r.content} <Badge item={r} />
                          </p>
                        ))}
                      {user && <button onClick={() => setReply(d)}>Reply</button>}
                    </article>
                  ))}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
