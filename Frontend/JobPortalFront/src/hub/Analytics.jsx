import { useEffect, useState } from "react";
import api from "../api/client";
import { toast } from "react-toastify";
function Funnel({ job, reload, onChange }) {
  const [ids, choose] = useState([]);
  const [stage, select] = useState("REVIEWED");
  const [busy, wait] = useState(false);
  async function apply() {
    if (!ids.length) return toast.info("Select one or more applicants.");
    wait(true);
    try {
      await api.patch("/api/employer/applications/bulk-status", { applicationIds: ids, status: stage });
      choose([]);
      toast.success("Application stages updated");
      reload();
      onChange();
    } catch (e) {
      toast.error(e.response?.data?.message || "Update failed");
    } finally {
      wait(false);
    }
  }
  return (
    <details className="border-t border-slate-200 py-3">
      <summary className="cursor-pointer">
        <b>{job.title}</b> · {job.views} views · {job.totalApplicants} applicants ·{" "}
        {Math.round(job.averageMatch)}% average match
      </summary>
      <div className="stack mt-4">
        <div className="row">
          {Object.entries(job.funnel).map(([stage, n]) => (
            <span className="pill" key={stage}>
              {stage} · {n}
            </span>
          ))}
        </div>
        {job.applicants.map((a) => (
          <label key={a.id}>
            <input
              type="checkbox"
              checked={ids.includes(a.id)}
              onChange={(e) =>
                choose(e.target.checked ? [...ids, a.id] : ids.filter((id) => id !== a.id))
              }
            />{" "}
            {a.name} · {a.status} · {a.match}% Match
          </label>
        ))}
        {!!job.applicants.length && (
          <div className="row">
            <label>
              Move selected to
              <select value={stage} onChange={(e) => select(e.target.value)}>
                {Object.keys(job.funnel).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <button className="primary" disabled={busy} onClick={apply}>
              Update {ids.length} selected
            </button>
          </div>
        )}
      </div>
    </details>
  );
}
export default function Analytics({ onChange }) {
  const [jobs, set] = useState([]);
  const load = () =>
    api
      .get("/api/employer/analytics")
      .then((r) => set(r.data))
      .catch(() => toast.error("Cannot load analytics"));
  useEffect(() => {
    load();
  }, []);
  return (
    <section className="hh panel stack">
      <h2>Hiring analytics & bulk actions</h2>
      {jobs.length ? (
        jobs.map((job) => <Funnel key={job.id} job={job} reload={load} onChange={onChange} />)
      ) : (
        <small>Post a job to start tracking applications.</small>
      )}
    </section>
  );
}
