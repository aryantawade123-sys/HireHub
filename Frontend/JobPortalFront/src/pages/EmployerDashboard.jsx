import Analytics from '../hub/Analytics'
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaBriefcase,
  FaUsers,
  FaClock,
  FaCheckCircle,
  FaPlus,
  FaArrowRight,
  FaTimesCircle,
  FaChartLine,
  FaStar,
} from "react-icons/fa";
import apiClient from "../api/client";
import "./EmployerDashboard.css"; // New stylesheet for premium UI

// Status badge component
function StatusBadge({ status }) {
  const map = {
    PENDING: { cls: "badge-pending", label: "Pending" },
    INTERVIEW: { cls: "badge-interview", label: "Interview" },
    OFFERED: { cls: "badge-accepted", label: "Offered" },
    REJECTED: { cls: "badge-rejected", label: "Rejected" },
  };

  const { cls = "badge-pending", label = status } = map[status] || {};

  return (
    <span
      className={`${cls} px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap`}
    >
      {label}
    </span>
  );
}

// Stat card component
function StatCard({ icon, label, value, color, onClick, className = "" }) {
  return (
    <button type="button"
      onClick={onClick}
      className={`bg-white text-left border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all ${className} ${onClick ? "cursor-pointer" : ""}`}
    >
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${color}`}
      >
        {icon}
      </div>

      <div className="text-2xl font-bold text-gray-900">{value}</div>

      <div className="text-sm text-gray-500 mt-0.5">{label}</div>
    </button>
  );
}

export default function EmployerDashboard() {
  const [revision, refreshDashboard] = useState(0);
  const navigate = useNavigate();
  useEffect(() => {
    const update = () => refreshDashboard(value => value + 1);
    window.addEventListener("hirehub-notification", update);
    return () => window.removeEventListener("hirehub-notification", update);
  }, []);

  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("user"));
  } catch (error) {
    console.warn("Could not read the signed-in employer profile.", error);
  }

  const [allJobs, setAllJobs] = useState([]);
  const [recentJobs, setRecentJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [recentApplicants, setRecentApplicants] = useState([]);
  const [pending, setPending] = useState(0);
  const [interview, setInterview] = useState(0);
  const [loadingApps, setLoadingApps] = useState(true);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [funnelAnalytics, setFunnelAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [analyticsError, setAnalyticsError] = useState("");
  const [silverMedalists, setSilverMedalists] = useState([]);
  const [loadingSilverMedalists, setLoadingSilverMedalists] = useState(true);
  const [silverMedalistError, setSilverMedalistError] = useState("");

  useEffect(() => {
    async function fetchApplications() {
      try {
        const { data } = await apiClient.get("/applications/employer");

        setApplications(data);

        setPending(
          data.filter((a) => a.status === "PENDING").length
        );

        setInterview(
          data.filter((a) => a.status === "INTERVIEW").length
        );

        const sorted = [...data].sort(
          (a, b) =>
            new Date(b.appliedAt) - new Date(a.appliedAt)
        );

        setRecentApplicants(sorted.slice(0, 5));
      } catch (err) {
        console.error("Failed to fetch applications:", err);
      } finally {
        setLoadingApps(false);
      }
    }

    fetchApplications();
  }, [revision]);

  useEffect(() => {
    async function fetchSilverMedalists() {
      try {
        const { data } = await apiClient.get("/applications/employer/silver-medalists");
        setSilverMedalists(data);
      } catch (err) {
        console.error("Failed to fetch silver-medalist candidates:", err);
        setSilverMedalistError("Your silver-medalist pool could not be loaded.");
      } finally {
        setLoadingSilverMedalists(false);
      }
    }

    fetchSilverMedalists();
  }, [revision]);

  useEffect(() => {
    async function fetchFunnelAnalytics() {
      try {
        const { data } = await apiClient.get("/applications/employer/analytics");
        setFunnelAnalytics(data);
      } catch (err) {
        console.error("Failed to fetch hiring funnel analytics:", err);
        setAnalyticsError("Hiring funnel analytics could not be loaded.");
      } finally {
        setLoadingAnalytics(false);
      }
    }

    fetchFunnelAnalytics();
  }, [revision]);

  useEffect(() => {
    async function fetchJobs() {
      try {
        const { data } = await apiClient.get("/jobs/my");

        const sorted = [...data].sort(
          (a, b) =>
            new Date(b.postedAt) - new Date(a.postedAt)
        );

        setAllJobs(data);
        setRecentJobs(sorted.slice(0, 3));
      } catch (err) {
        console.error("Failed to fetch jobs:", err);
      } finally {
        setLoadingJobs(false);
      }
    }

    fetchJobs();
  }, [revision]);

  const isNew = (appliedAt) => {
    const daysAgo =
      (Date.now() - new Date(appliedAt)) /
      (1000 * 60 * 60 * 24);

    return daysAgo < 2;
  };

  const formatDate = (d) => {
    try {
      return new Date(d).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "—";
    }
  };

  const createReengagementDraft = (applicant) => {
    const recipient = encodeURIComponent(applicant.applicantEmail || "");
    const subject = encodeURIComponent(`Reconnecting about ${applicant.jobTitle}`);
    const body = encodeURIComponent(
      `Hi ${applicant.applicantName || applicant.applicantUsername},\n\n` +
      `We appreciated learning about your experience during the ${applicant.jobTitle} hiring process. ` +
      `We have a new opportunity that may be a good fit and would be glad to reconnect if you are interested.\n\n` +
      `Best,\n${user?.companyName || user?.name || "The Hiring Team"}`
    );
    return `mailto:${recipient}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 p-2 md:p-6">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">

        <header className="rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-800 p-6 text-white sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-200">{user?.companyName || user?.name || "Recruiter"}</p>
              <h1 className="my-2 text-3xl font-bold tracking-tight">Hiring overview</h1>
              <p className="text-sm text-indigo-100" aria-live="polite">
                {loadingApps ? "Loading your pipeline…" : pending
                  ? `${pending} application${pending === 1 ? "" : "s"} waiting for your review.`
                  : "No applications waiting for review."}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button onClick={() => navigate("/employer/applicants?status=PENDING")}
                className="rounded-xl border border-indigo-300 px-4 py-3 text-sm font-semibold hover:bg-white/10">Review queue</button>
              <button onClick={() => navigate("/create-job")}
                className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-indigo-950 hover:bg-indigo-50">
                <FaPlus className="text-xs" /> Post a Job
              </button>
            </div>
          </div>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

          <StatCard
            icon={<FaBriefcase className="text-blue-600 text-lg" />}
            color="bg-blue-50"
            label="Jobs Posted"
            value={loadingJobs ? "—" : allJobs.length}
            onClick={() => navigate("/employer/jobs")}
          />

          <StatCard
            icon={<FaUsers className="text-emerald-600 text-lg" />}
            color="bg-emerald-50"
            label="Total Applications"
            value={loadingApps ? "—" : applications.length}
            onClick={() => navigate("/employer/applicants")}
          />

          <StatCard
            icon={<FaClock className="text-amber-600 text-lg" />}
            color="bg-amber-50"
            label="Pending Review"
            value={loadingApps ? "—" : pending}
            onClick={() => navigate("/employer/applicants?status=PENDING")}
          />

          <StatCard
            icon={<FaCheckCircle className="text-violet-600 text-lg" />}
            color="bg-violet-50"
            label="Interview Stage"
            value={loadingApps ? "—" : interview}
            onClick={() => navigate("/employer/applicants?status=INTERVIEW")}
          />

        </div>

        <Analytics key={revision} onChange={() => refreshDashboard(v => v + 1)} />
        {/* Hiring Funnel */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
                <FaChartLine className="text-indigo-600" /> Hiring Funnel
              </h2>
              <p className="mt-1 text-xs text-gray-500">Application distribution across your hiring stages</p>
            </div>
            {!loadingAnalytics && funnelAnalytics && (
              <span className="text-xs text-gray-500">{funnelAnalytics.totalJobs} jobs · {funnelAnalytics.totalApplications} applications</span>
            )}
          </div>

          {loadingAnalytics ? (
            <div className="grid gap-4 p-5 sm:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-20 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : analyticsError ? (
            <p role="alert" className="px-5 py-6 text-sm text-red-700">{analyticsError}</p>
          ) : (
            <div className="p-5">
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { label: "Applications to interview", value: funnelAnalytics.interviewRate, color: "text-violet-700 bg-violet-50" },
                  { label: "Applications to offer", value: funnelAnalytics.offerRate, color: "text-emerald-700 bg-emerald-50" },
                  { label: "Total applications", value: funnelAnalytics.totalApplications, color: "text-indigo-700 bg-indigo-50", isCount: true },
                ].map((metric) => (
                  <div key={metric.label} className={`rounded-xl p-4 ${metric.color}`}>
                    <p className="text-xs font-semibold opacity-80">{metric.label}</p>
                    <p className="mt-1 text-2xl font-extrabold">
                      {metric.isCount ? metric.value : `${metric.value}%`}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                {funnelAnalytics.stages.map((stage) => (
                  <div key={stage.status}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                      <span className="font-semibold text-gray-700">{stage.status.replaceAll("_", " ")}</span>
                      <span className="text-gray-500">{stage.count} · {stage.percentOfApplications}%</span>
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-gray-100"
                      role="progressbar"
                      aria-label={`${stage.status.toLowerCase()} applications`}
                      aria-valuenow={stage.percentOfApplications}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all"
                        style={{ width: `${stage.percentOfApplications}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[11px] leading-5 text-gray-400">
                Rates are descriptive counts based on current application statuses, not predictions of hiring success.
              </p>
            </div>
          )}
        </section>

        {/* Silver-medalist talent pool */}
        <section className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-100 px-5 py-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
                <FaStar className="text-amber-500" /> Silver-medalist talent pool
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Keep strong rejected applicants visible for future openings.
              </p>
            </div>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              {loadingSilverMedalists ? "…" : silverMedalists.length} saved
            </span>
          </div>

          {loadingSilverMedalists ? (
            <div className="space-y-3 p-5">
              {[1, 2].map((item) => (
                <div key={item} className="h-14 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : silverMedalistError ? (
            <p role="alert" className="px-5 py-6 text-sm text-red-700">{silverMedalistError}</p>
          ) : silverMedalists.length === 0 ? (
            <p className="px-5 py-6 text-sm text-gray-500">
              No candidates saved yet. You can add rejected applicants from a job's applicant list.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {silverMedalists.map((applicant) => (
                <li key={applicant.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {applicant.applicantName || applicant.applicantUsername}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-gray-500">
                      {applicant.jobTitle} · {applicant.applicantEmail}
                    </p>
                  </div>
                  <a
                    href={createReengagementDraft(applicant)}
                    className="inline-flex min-h-[44px] items-center rounded-lg border border-amber-300 px-3 py-2 text-sm font-semibold text-amber-800 transition hover:bg-amber-50"
                    aria-label={`Draft a re-engagement email to ${applicant.applicantName || applicant.applicantUsername}`}
                  >
                    Draft email
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-gray-100 bg-amber-50/50 px-5 py-3 text-xs text-gray-500">
            Email drafts open in your email app. Nothing is sent automatically.
          </p>
        </section>

        {/* Two Column: Recent Jobs + Recent Applicants */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Recent Jobs */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">

            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-900">
                Recent Jobs
              </h2>

              <button
                onClick={() => navigate("/employer/jobs")}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
              >
                View all
                <FaArrowRight className="text-[10px]" />
              </button>
            </div>

            <div className="divide-y divide-gray-100">

              {loadingJobs ? (
                [1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="px-5 py-4 animate-pulse"
                  >
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                  </div>
                ))
              ) : recentJobs.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-gray-400">
                  No jobs posted yet.{" "}
                  <button
                    onClick={() => navigate("/create-job")}
                    className="text-blue-600 font-semibold cursor-pointer hover:underline"
                  >
                    Post your first job
                  </button>
                </div>
              ) : (
                recentJobs.map((job) => (
                  <div
                    key={job.id}
                    onClick={() =>
                      navigate(`/employer/jobs/${job.id}`)
                    }
                    className="px-5 py-4 hover:bg-gray-50 transition cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">

                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {job.title}
                        </p>

                        <p className="text-xs text-gray-500 mt-0.5">
                          {job.location || "Location not set"}
                        </p>
                      </div>

                      <span className="text-xs text-gray-400 whitespace-nowrap flex-shrink-0 mt-0.5">
                        {formatDate(job.postedAt)}
                      </span>

                    </div>

                    <div className="flex items-center gap-2 mt-2">

                      {/* Dynamic Job Status */}
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium border ${
                          job.active
                            ? "bg-green-50 text-green-700 border-green-100"
                            : "bg-gray-100 text-gray-600 border-gray-200"
                        }`}
                      >
                        {job.active ? "Open" : "Closed"}
                      </span>

                      {job.type && (
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                          {String(job.type).replace(/_/g, " ")}
                        </span>
                      )}

                    </div>
                  </div>
                ))
              )}

            </div>

            <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/50">
              <button
                onClick={() => navigate("/create-job")}
                className="w-full text-center text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer py-1"
              >
                + Post New Job
              </button>
            </div>

          </div>

          {/* Recent Applicants */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">

            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-900">
                Recent Applicants
              </h2>

              <button
                onClick={() => navigate("/employer/applicants")}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
              >
                View all
                <FaArrowRight className="text-[10px]" />
              </button>
            </div>

            <div className="divide-y divide-gray-100">

              {loadingApps ? (
                [1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="px-5 py-4 animate-pulse flex gap-3"
                  >
                    <div className="w-9 h-9 bg-gray-200 rounded-full flex-shrink-0" />

                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-gray-200 rounded w-2/3" />
                      <div className="h-2.5 bg-gray-100 rounded w-1/2" />
                    </div>
                  </div>
                ))
              ) : recentApplicants.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-gray-400">
                  No applications received yet.
                </div>
              ) : (
                recentApplicants.map((a, i) => (
                  <div
                    key={i}
                    onClick={() =>
                      navigate(`/employer/applications/${a.id}`)
                    }
                    className="px-5 py-3.5 hover:bg-gray-50 transition cursor-pointer flex items-center gap-3"
                  >

                    <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm flex-shrink-0 uppercase">
                      {(a.applicantUsername || "U")[0]}
                    </div>

                    <div className="flex-1 min-w-0">

                      <div className="flex items-center gap-2 flex-wrap">

                        <span className="text-sm font-semibold text-gray-900 truncate">
                          {a.applicantUsername}
                        </span>

                        {isNew(a.appliedAt) && (
                          <span className="text-xs bg-red-50 text-red-600 border border-red-100 px-1.5 py-0.5 rounded-full font-semibold">
                            New
                          </span>
                        )}

                      </div>

                      <p className="text-xs text-gray-500 truncate mt-0.5">
                        Applied for{" "}
                        <strong className="text-gray-700">
                          {a.jobTitle}
                        </strong>
                      </p>

                    </div>

                    <div className="flex-shrink-0">
                      <StatusBadge status={a.status} />
                    </div>

                  </div>
                ))
              )}

            </div>

          </div>

        </div>

      </div>
    </div>
  );
}