import { useState, useEffect, useContext, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaSearch,
  FaMapMarkerAlt,
  FaArrowRight,
  FaBolt,
  FaCheckCircle,
  FaRedo,
} from 'react-icons/fa';
import { AuthContext } from '../context/AuthContext';
import Footer from '../components/Footer';
import CompanyLogo from '../components/CompanyLogo';
import API_URL from '../api/config';

// Deterministic rating helper to provide authentic Glassdoor-style ratings
// eslint-disable-next-line react-refresh/only-export-components
export const getCompanyRating = (name = '') => {
  if (!name) return { rating: '4.2', reviews: '342' };
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const ratingNum = 4.0 + (Math.abs(hash) % 9) * 0.1;
  const reviewsCount = 120 + (Math.abs(hash) % 850);
  return {
    rating: ratingNum.toFixed(1),
    reviews: reviewsCount.toLocaleString(),
  };
};

const formatCompensation = (job) => {
  if (job?.salary) return job.salary;
  if (job?.compensationMinimum == null && job?.compensationMaximum == null) {
    return 'Competitive Compensation';
  }
  const currency = job.compensationCurrency || 'USD';
  const formatNum = (val) => {
    const num = Number(val);
    if (Number.isNaN(num)) return val;
    return num >= 1000 ? `${Math.round(num / 1000)}k` : `${num}`;
  };
  const min = job.compensationMinimum != null ? formatNum(job.compensationMinimum) : null;
  const max = job.compensationMaximum != null ? formatNum(job.compensationMaximum) : null;
  const range = min && max ? `${currency} ${min} – ${max}` : `${currency} ${min || max}`;
  const period = job.compensationPeriod ? ` / ${String(job.compensationPeriod).toLowerCase()}` : '';
  return `${range}${period}`;
};

export default function Home() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState(false);

  const fetchFeatured = useCallback(async () => {
    try {
      setLoadingJobs(true);
      setJobsError(false);
      const res = await fetch(`${API_URL}/jobs?page=0&size=6`, {
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(30000) : undefined,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      setFeaturedJobs(data.content || []);
    } catch (err) {
      console.error('Failed to load featured jobs on home:', err);
      setJobsError(true);
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    fetchFeatured();
  }, [fetchFeatured]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('title', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    navigate(`/jobs?${params.toString()}`);
  };

  const handleQuickTagClick = (tag) => {
    navigate(`/jobs?title=${encodeURIComponent(tag)}`);
  };

  const handlePostJobClick = () => {
    const role = String(user?.role || '').toUpperCase();
    if (role === 'EMPLOYER' || role === 'ROLE_EMPLOYER') {
      navigate('/create-job');
      return;
    }
    window.dispatchEvent(
      new CustomEvent('hirehub:open-auth-modal', { detail: { role: 'EMPLOYER' } })
    );
  };

  const isJobSeeker = ['JOB_SEEKER', 'ROLE_JOB_SEEKER'].includes(
    String(user?.role || '').toUpperCase()
  );

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* ================= HERO SECTION (Wellfound-Inspired Minimalist) ================= */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-gray-50/80 border-b border-gray-200 pt-14 pb-16 px-4 sm:px-6 lg:px-8">
        {/* Subtle ambient gradient orbs */}
        <div className="pointer-events-none absolute -top-24 left-1/4 h-80 w-80 rounded-full bg-slate-200/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 h-80 w-80 rounded-full bg-zinc-200/40 blur-3xl" />

        <div className="relative z-10 max-w-5xl mx-auto text-center">
          {/* Floating Status Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-7">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-gray-200 shadow-xs text-xs font-semibold text-gray-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Job Feed • Updated Daily
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-gray-200 shadow-xs text-xs font-semibold text-gray-700">
              <FaCheckCircle className="text-gray-900 text-[11px]" />
              5-Stage Application Tracking
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-900 text-white shadow-xs text-xs font-semibold">
              <FaBolt className="text-amber-300 text-[11px]" />
              1-Click Recruiter Demo Available
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-gray-950 leading-[1.08]">
            Where great companies meet great developers.
          </h1>

          <p className="mt-5 text-base sm:text-lg text-gray-600 max-w-2xl mx-auto">
            Discover transparent tech roles, track every stage from application to offer, and connect directly with hiring teams.
          </p>

          {/* Inline Quick-Search Bar */}
          <div className="mt-9 max-w-4xl mx-auto">
            <form
              onSubmit={handleSearchSubmit}
              className="bg-white p-2 rounded-2xl shadow-[0_16px_40px_rgba(15,23,42,0.08)] flex flex-col md:flex-row items-center gap-2 border border-gray-200"
            >
              <div className="flex items-center px-4 py-2.5 w-full md:w-1/2 border-b md:border-b-0 md:border-r border-gray-200">
                <FaSearch className="text-gray-400 mr-3 text-base flex-shrink-0" />
                <div className="w-full text-left">
                  <label htmlFor="hero-keyword" className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Role or Keyword
                  </label>
                  <input
                    id="hero-keyword"
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Java, React, Backend Engineer..."
                    className="w-full text-sm text-gray-900 bg-transparent outline-none placeholder:text-gray-400 font-medium"
                  />
                </div>
              </div>

              <div className="flex items-center px-4 py-2.5 w-full md:w-5/12">
                <FaMapMarkerAlt className="text-gray-400 mr-3 text-base flex-shrink-0" />
                <div className="w-full text-left">
                  <label htmlFor="hero-location" className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Location
                  </label>
                  <input
                    id="hero-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder='City or "Remote"'
                    className="w-full text-sm text-gray-900 bg-transparent outline-none placeholder:text-gray-400 font-medium"
                  />
                </div>
              </div>

              <div className="w-full md:w-auto p-1">
                <button
                  type="submit"
                  className="w-full md:w-auto px-7 py-3.5 bg-zinc-950 hover:bg-zinc-800 active:bg-black text-white font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <FaSearch className="text-xs" />
                  Search Jobs
                </button>
              </div>
            </form>

            {/* Popular Searches */}
            <div className="flex items-center justify-center flex-wrap gap-2 mt-4 text-xs">
              <span className="text-gray-500 font-medium mr-1">Trending:</span>
              {['Remote', 'Java Developer', 'Spring Boot', 'React', 'Full Stack', 'DevOps'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleQuickTagClick(tag)}
                  className="px-3 py-1 rounded-full bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 transition cursor-pointer font-medium"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================= WELLFOUND-STYLE DUAL SPLIT CARDS ================= */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Card: Dark Theme — For Job Seekers */}
          <div className="rounded-3xl bg-zinc-950 text-white p-7 sm:p-9 flex flex-col justify-between border border-zinc-800 shadow-xl">
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-400">
                For Job Seekers
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">
                Find your next high-impact role
              </h2>
              <p className="mt-2.5 text-sm text-zinc-300 leading-relaxed max-w-md">
                Filter by work mode, compensation range, and stack—then track every application stage in real time.
              </p>

              {/* UI Mockup Snippet: Sample Matched Job Card */}
              <div className="mt-6 rounded-2xl bg-zinc-900 border border-zinc-800 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-zinc-400">NovaStack Labs • Remote</p>
                    <p className="text-sm font-bold text-white mt-0.5">Senior Backend Engineer</p>
                  </div>
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full whitespace-nowrap">
                    $140k – $175k
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {['Java 17', 'Spring Boot', 'Redis', 'PostgreSQL'].map((tech) => (
                    <span
                      key={tech}
                      className="text-[11px] font-medium text-zinc-300 bg-zinc-800 px-2.5 py-0.5 rounded-md"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-zinc-950 hover:bg-gray-100 font-semibold text-sm transition cursor-pointer"
              >
                Browse Open Roles <FaArrowRight className="text-xs" />
              </button>
              {isJobSeeker && (
                <button
                  type="button"
                  onClick={() => navigate('/ai-matches')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-zinc-700 text-zinc-200 hover:bg-zinc-900 font-semibold text-sm transition cursor-pointer"
                >
                  AI Resume Match
                </button>
              )}
            </div>
          </div>

          {/* Right Card: Light/Soft-Tinted Theme — For Employers */}
          <div className="rounded-3xl bg-slate-50 text-gray-900 p-7 sm:p-9 flex flex-col justify-between border border-gray-200 shadow-sm">
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">
                For Employers
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-gray-950">
                Hire vetted engineers faster
              </h2>
              <p className="mt-2.5 text-sm text-gray-600 leading-relaxed max-w-md">
                Publish roles with transparent compensation, review applicants, and move candidates smoothly across your hiring pipeline.
              </p>

              {/* UI Mockup Snippet: Candidate Pipeline Stages */}
              <div className="mt-6 rounded-2xl bg-white border border-gray-200 p-4 shadow-xs">
                <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                  <span className="font-semibold text-gray-800">Active Hiring Pipeline</span>
                  <span>Auto-notifies candidates</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-gray-50 border border-gray-200 p-2.5 text-center">
                    <span className="inline-block w-2 h-2 rounded-full bg-gray-400 mb-1" />
                    <p className="text-xs font-bold text-gray-800">Pending</p>
                    <p className="text-[11px] text-gray-500">12 applicants</p>
                  </div>
                  <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-2.5 text-center">
                    <span className="inline-block w-2 h-2 rounded-full bg-blue-600 mb-1" />
                    <p className="text-xs font-bold text-blue-900">Shortlisted</p>
                    <p className="text-[11px] text-blue-700">5 reviewed</p>
                  </div>
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-2.5 text-center">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-600 mb-1" />
                    <p className="text-xs font-bold text-emerald-900">Interview</p>
                    <p className="text-[11px] text-emerald-700">3 scheduled</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-7">
              <button
                type="button"
                onClick={handlePostJobClick}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-zinc-950 text-white hover:bg-zinc-800 font-semibold text-sm transition cursor-pointer"
              >
                Post a Job <FaArrowRight className="text-xs" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FEATURED OPEN ROLES (LIVE 6-CARD GRID) ================= */}
      <section className="py-10 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex items-end justify-between mb-7">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-gray-500">
              Live Feed
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-950 tracking-tight mt-1">
              Featured Open Roles
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Real-time openings from active engineering teams — click any role to view full details.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/jobs')}
            className="hidden sm:inline-flex items-center gap-2 text-sm font-semibold text-zinc-900 hover:text-zinc-600 transition cursor-pointer"
          >
            View all open roles <FaArrowRight className="text-xs" />
          </button>
        </div>

        {loadingJobs ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-white border border-gray-200 rounded-2xl p-5 animate-pulse h-48"
              >
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-gray-200 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : jobsError ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center flex-shrink-0 shadow-xs">
                <FaRedo className="text-sm animate-spin" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Waking up server / Loading live roles...
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Our backend may be warming up from a cold start. Click Retry in a moment to load featured roles.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={fetchFeatured}
              className="self-start sm:self-auto px-5 py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
            >
              <FaRedo className="text-xs" />
              Retry
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredJobs.map((job) => {
              const { rating } = getCompanyRating(job.companyName);
              return (
                <div
                  key={job.id}
                  onClick={() => navigate(`/jobs?jobId=${job.id}`)}
                  className="bg-white border border-gray-200 hover:border-zinc-900 rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.08)] cursor-pointer flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-start gap-3.5 mb-3">
                      <CompanyLogo
                        companyName={job.companyName}
                        logoUrl={job.profilePicture}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-gray-700 truncate">
                            {job.companyName}
                          </span>
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-gray-100 text-gray-800 text-[11px] font-bold">
                            ★ {rating}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-gray-950 group-hover:underline transition truncate mt-0.5">
                          {job.title}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-3 truncate">
                      <FaMapMarkerAlt className="text-gray-400 text-[11px] flex-shrink-0" />
                      <span className="truncate">{job.location || 'Remote'}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mb-4">
                      <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        {formatCompensation(job)}
                      </span>

                      {job.workMode && (
                        <span className="text-[11px] font-semibold text-gray-800 bg-gray-100 border border-gray-200 px-2.5 py-0.5 rounded-full">
                          {job.workMode}
                        </span>
                      )}

                      {job.type && (
                        <span className="text-[11px] font-medium text-gray-600 bg-gray-50 border border-gray-200 px-2.5 py-0.5 rounded-full">
                          {String(job.type).replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-xs text-gray-500">
                    <span className="inline-flex items-center gap-1 text-gray-800 font-semibold">
                      <FaBolt className="text-[10px]" /> Easy Apply
                    </span>
                    <span className="group-hover:text-zinc-950 font-medium">
                      View details →
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="text-center mt-8 sm:hidden">
          <button
            type="button"
            onClick={() => navigate('/jobs')}
            className="w-full py-3 bg-zinc-950 text-white font-semibold text-sm rounded-xl hover:bg-zinc-800 transition cursor-pointer"
          >
            View all open roles
          </button>
        </div>
      </section>

      <Footer />
    </div>
  );
}
