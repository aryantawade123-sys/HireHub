import { useState } from "react";
import { FaCodeBranch, FaExternalLinkAlt, FaGithub, FaInfoCircle } from "react-icons/fa";
import apiClient from "../api/client";

export default function RepositoryReviewPage() {
  const [repositoryUrl, setRepositoryUrl] = useState("");
  const [review, setReview] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setReview(null);
    setError("");
    setLoading(true);
    try {
      const { data } = await apiClient.post("/ai/repository-review", { repositoryUrl });
      setReview(data);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message
        || "Unable to review this public repository. Check the URL and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-800 p-6 text-white shadow-lg sm:p-9">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold tracking-wide text-indigo-100">
            <FaCodeBranch aria-hidden="true" /> GIT-INTEGRATED REPOSITORY REVIEW
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Review public project signals.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100 sm:text-base">
            Inspect repository description, README presence, declared languages, and latest commit date to guide a structured conversation.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs font-medium text-indigo-100">
            <FaGithub aria-hidden="true" /> Public GitHub repositories only
          </p>
        </header>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
            <label className="min-w-0 flex-1 text-sm font-semibold text-slate-700">
              GitHub repository URL
              <input
                required
                type="url"
                maxLength={300}
                value={repositoryUrl}
                onChange={(event) => setRepositoryUrl(event.target.value)}
                placeholder="https://github.com/owner/repository"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <button disabled={loading} className="self-end rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">
              {loading ? "Reviewing..." : "Review repository"}
            </button>
          </form>
          {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
        </section>

        {review && (
          <section aria-live="polite" className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-lg text-white"><FaGithub aria-hidden="true" /></span>
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900">{review.repositoryName}</h2>
                    <p className="mt-1 text-sm text-slate-600">{review.description || "No repository description provided."}</p>
                  </div>
                </div>
                <a href={review.repositoryUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50">
                  Open GitHub <FaExternalLinkAlt aria-hidden="true" className="text-xs" />
                </a>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {review.defaultBranch && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">Default branch: {review.defaultBranch}</span>}
                {review.languages.map((language) => <span key={language} className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{language}</span>)}
                {review.languages.length === 0 && <span className="text-sm text-slate-500">No language metadata available.</span>}
              </div>
            </div>

            <div className="p-5 sm:p-7">
              <h3 className="font-bold text-slate-900">Review checklist</h3>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {review.signals.map((signal) => (
                  <li key={signal.name} className={`rounded-xl border p-4 ${signal.present ? "border-emerald-100 bg-emerald-50/50" : "border-slate-200 bg-slate-50"}`}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-bold text-slate-900">{signal.name}</span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${signal.present ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}>
                        {signal.present ? "Available" : "Not found"}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-5 text-slate-600">{signal.detail}</p>
                  </li>
                ))}
              </ul>
              {review.latestCommitAt && (
                <p className="mt-4 text-sm text-slate-600">
                  Latest commit: {new Date(review.latestCommitAt).toLocaleString()}
                </p>
              )}
              <p className="mt-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">
                <FaInfoCircle aria-hidden="true" className="mt-0.5 shrink-0" />
                {review.disclaimer}
              </p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
