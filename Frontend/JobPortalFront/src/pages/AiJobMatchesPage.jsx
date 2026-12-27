import { useRef, useState } from 'react';
import {
  FaArrowRight,
  FaBriefcase,
  FaBookOpen,
  FaCheck,
  FaCloudUploadAlt,
  FaExclamationCircle,
  FaFilePdf,
  FaMapMarkerAlt,
  FaRegLightbulb,
  FaSearch,
  FaSpinner,
  FaTimes,
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import CompanyLogo from '../components/CompanyLogo';
import Footer from '../components/Footer';
import apiClient from '../api/client';

const MAX_RESUME_SIZE = 5 * 1024 * 1024;

export default function AiJobMatchesPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [resume, setResume] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [learningPlans, setLearningPlans] = useState({});
  const [skillPaths, setSkillPaths] = useState({});
  const [loadingPathId, setLoadingPathId] = useState(null);
  const [loadingPlanId, setLoadingPlanId] = useState(null);
  const [planErrors, setPlanErrors] = useState({});
  const [pathErrors, setPathErrors] = useState({});

  const chooseResume = (file) => {
    setError('');
    setResult(null);
    setLearningPlans({});
    setSkillPaths({});
    setPathErrors({});
    setPlanErrors({});
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setResume(null);
      setError('Choose a PDF resume to continue.');
      return;
    }
    if (file.size > MAX_RESUME_SIZE) {
      setResume(null);
      setError('Your PDF must be 5MB or smaller.');
      return;
    }
    setResume(file);
  };

  const createLearningPlan = async (match) => {
    const skillGaps = match.skillGaps || [];
    if (!skillGaps.length || loadingPlanId !== null) return;
    setLoadingPlanId(match.job.id);
    setPlanErrors((current) => ({ ...current, [match.job.id]: '' }));
    try {
      const { data } = await apiClient.post('/ai/skill-gap-plan', {
        roleTitle: match.job.title,
        missingSkills: skillGaps.slice(0, 10),
      });
      setLearningPlans((current) => ({ ...current, [match.job.id]: data.recommendations }));
    } catch (requestError) {
      setPlanErrors((current) => ({
        ...current,
        [match.job.id]: requestError.response?.data?.message || 'A learning plan could not be generated. Please try again.',
      }));
    } finally {
      setLoadingPlanId(null);
    }
  };

  const mapSkillPaths = async (match) => {
    if (!match.skillGaps?.length || loadingPathId !== null) return;
    setLoadingPathId(match.job.id);
    setPathErrors((current) => ({ ...current, [match.job.id]: '' }));
    try {
      const { data } = await apiClient.post('/ai/skill-paths', {
        knownSkills: (match.matchedSkills || []).slice(0, 25),
        targetSkills: match.skillGaps.slice(0, 10),
      });
      setSkillPaths((current) => ({ ...current, [match.job.id]: data.paths }));
    } catch (requestError) {
      setPathErrors((current) => ({
        ...current,
        [match.job.id]: requestError.response?.data?.message || 'Skill paths could not be mapped. Please try again.',
      }));
    } finally {
      setLoadingPathId(null);
    }
  };

  const handleRecommend = async (event) => {
    event.preventDefault();
    if (!resume) {
      setError('Add your PDF resume to find your best-fit roles.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);
    setLearningPlans({});
    setSkillPaths({});
    setPlanErrors({});
    setPathErrors({});
    const formData = new FormData();
    formData.append('resume', resume);

    try {
      const response = await apiClient.post('/ai/job-matches', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(response.data);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        'We could not analyze your resume just now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes) =>
    bytes < 1024 * 1024
      ? `${Math.max(1, Math.round(bytes / 1024))} KB`
      : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <main>
        <section className="relative isolate overflow-hidden bg-slate-950 px-4 py-14 text-white sm:px-6 sm:py-20">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,rgba(79,70,229,0.38),transparent_48%),radial-gradient(ellipse_at_bottom_right,rgba(16,185,129,0.2),transparent_42%)]" />
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1fr_0.8fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-indigo-100">
                <FaRegLightbulb className="text-amber-300" />
                RESUME MATCHING
              </span>
              <h1 className="mt-6 max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                Your next role, matched to <span className="text-emerald-300">your story.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
                Share your resume and get a thoughtful shortlist of active roles, with a clear view of what makes each one a fit.
              </p>
              <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3 text-sm text-slate-300">
                <span className="inline-flex items-center gap-2"><FaCheck className="text-emerald-300" /> Specific skill matches</span>
                <span className="inline-flex items-center gap-2"><FaCheck className="text-emerald-300" /> Roles from the live catalog</span>
                <span className="inline-flex items-center gap-2"><FaCheck className="text-emerald-300" /> No saved resume upload</span>
              </div>
            </div>

            <form
              onSubmit={handleRecommend}
              className="rounded-3xl border border-white/15 bg-white p-5 text-slate-900 shadow-2xl shadow-slate-950/30 sm:p-7"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-indigo-700">Start with your resume</p>
                  <h2 className="mt-1 text-xl font-bold tracking-tight">Find your best-fit roles</h2>
                </div>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <FaSearch />
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="sr-only"
                onChange={(event) => chooseResume(event.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  chooseResume(event.dataTransfer.files?.[0]);
                }}
                className={`mt-6 flex min-h-40 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
                  dragging
                    ? 'border-indigo-500 bg-indigo-50'
                    : 'border-slate-200 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/50'
                }`}
                aria-label="Choose or drop a PDF resume"
              >
                {resume ? (
                  <>
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-500">
                      <FaFilePdf className="text-xl" />
                    </span>
                    <span className="mt-3 max-w-full truncate text-sm font-bold text-slate-800">{resume.name}</span>
                    <span className="mt-1 text-xs text-slate-500">{formatFileSize(resume.size)} · PDF resume</span>
                  </>
                ) : (
                  <>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-sm">
                      <FaCloudUploadAlt className="text-2xl" />
                    </span>
                    <span className="mt-3 text-sm font-bold text-slate-800">Drop your resume here</span>
                    <span className="mt-1 text-xs text-slate-500">or browse files · PDF up to 5MB</span>
                  </>
                )}
              </button>

              {resume && (
                <button
                  type="button"
                  onClick={() => { setResume(null); setResult(null); }}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-red-600"
                >
                  <FaTimes /> Remove file
                </button>
              )}

              {error && (
                <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700">
                  <FaExclamationCircle className="mt-0.5 shrink-0" />
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || !resume}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-55"
              >
                {loading ? <><FaSpinner className="animate-spin" /> Finding your matches...</> : <>Find my matches <FaArrowRight /></>}
              </button>
              <p className="mt-3 text-center text-[11px] leading-5 text-slate-500">
                HireHub uses skill matching when AI is unavailable. If configured, Anthropic receives your PDF. This upload is not saved to your profile. Avoid uploading sensitive personal information.
              </p>
            </form>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          {loading && (
            <div className="grid gap-5 sm:grid-cols-2">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white p-6">
                  <div className="h-12 w-12 rounded-xl bg-slate-200" />
                  <div className="mt-5 h-4 w-2/3 rounded bg-slate-200" />
                  <div className="mt-3 h-3 w-1/2 rounded bg-slate-100" />
                  <div className="mt-8 h-3 rounded bg-slate-100" />
                  <div className="mt-3 h-3 w-4/5 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          )}

          {result && !loading && (
            <div>
              <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Your personalized shortlist</p>
                  <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    {result.recommendations.length ? `${result.recommendations.length} roles worth a closer look` : 'Your matches are ready'}
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{result.summary}</p>
                </div>
                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600">
                  <FaBriefcase className="text-indigo-500" /> {result.jobsAnalyzed} active roles analyzed
                </span>
              </div>

              {result.recommendations.length ? (
                <div className="grid gap-5 md:grid-cols-2">
                  {result.recommendations.map((match) => {
                    const job = match.job;
                    return (
                      <article key={job.id} className="group rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_10px_30px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_18px_42px_rgba(79,70,229,0.10)] sm:p-6">
                        <div className="flex items-start gap-4">
                          <CompanyLogo companyName={job.companyName} src={job.profilePicture} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-slate-500">{job.companyName}</p>
                            <h3 className="mt-1 text-lg font-bold leading-snug text-slate-900 group-hover:text-indigo-700">{job.title}</h3>
                            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1"><FaMapMarkerAlt className="text-indigo-400" />{job.location || 'Location flexible'}</span>
                              {job.workMode && <span>{String(job.workMode).replaceAll('_', ' ')}</span>}
                              {job.type && <span>{String(job.type).replaceAll('_', ' ')}</span>}
                            </p>
                          </div>
                          <div className="shrink-0 text-center">
                            <span className={`inline-flex h-12 w-12 items-center justify-center rounded-full border-4 text-sm font-extrabold ${
                              match.matchScore >= 80
                                ? 'border-emerald-100 bg-emerald-50 text-emerald-700'
                                : match.matchScore >= 60
                                  ? 'border-amber-100 bg-amber-50 text-amber-700'
                                  : 'border-slate-100 bg-slate-50 text-slate-600'
                            }`}>
                              {match.matchScore}
                            </span>
                            <span className="mt-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-400">fit</span>
                          </div>
                        </div>

                        <div className="mt-5 rounded-2xl bg-indigo-50/70 p-4">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">Why it fits</p>
                          <p className="mt-1.5 text-sm leading-6 text-slate-700">{match.matchReason}</p>
                        </div>

                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                          <div>
                            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-emerald-700"><FaCheck /> Skills you bring</p>
                            <div className="flex flex-wrap gap-1.5">
                              {match.matchedSkills?.length ? match.matchedSkills.map((skill) => (
                                <span key={skill} className="rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">{skill}</span>
                              )) : <span className="text-xs text-slate-400">No specific skills identified</span>}
                            </div>
                          </div>
                          <div>
                            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-700"><FaRegLightbulb /> Potential growth areas</p>
                            <div className="flex flex-wrap gap-1.5">
                              {match.skillGaps?.length ? match.skillGaps.map((skill) => (
                                <span key={skill} className="rounded-full border border-amber-100 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">{skill}</span>
                              )) : <span className="text-xs text-slate-400">No major gaps identified</span>}
                            </div>
                            {match.skillGaps?.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => mapSkillPaths(match)}
                                  disabled={loadingPathId !== null}
                                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-indigo-800 transition hover:bg-indigo-50 disabled:opacity-50"
                                >
                                  {loadingPathId === job.id ? <FaSpinner className="animate-spin" /> : <FaArrowRight />}
                                  {skillPaths[job.id] ? 'Refresh skill paths' : 'Map skill paths'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => createLearningPlan(match)}
                                  disabled={loadingPlanId !== null}
                                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-50 disabled:opacity-50"
                                >
                                  {loadingPlanId === job.id ? <FaSpinner className="animate-spin" /> : <FaBookOpen />}
                                  {learningPlans[job.id] ? 'Refresh learning plan' : 'Build a learning plan'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {planErrors[job.id] && (
                          <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                            {planErrors[job.id]}
                          </p>
                        )}

                        {pathErrors[job.id] && (
                          <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                            {pathErrors[job.id]}
                          </p>
                        )}

                        {skillPaths[job.id]?.length > 0 && (
                          <div className="mt-4 space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
                            <div>
                              <p className="text-xs font-bold uppercase tracking-wider text-indigo-800">Skill paths</p>
                              <p className="mt-1 text-xs text-slate-600">Curated prerequisite connections from skills matched in your resume.</p>
                            </div>
                            {skillPaths[job.id].map((path) => (
                              <div key={path.targetSkill} className="rounded-xl border border-indigo-100 bg-white p-3.5">
                                <p className="text-sm font-bold text-slate-900">Build toward {path.targetSkill}</p>
                                {path.connectedToResumeSkill ? (
                                  <ol aria-label={`Skill path to ${path.targetSkill}`} className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-800">
                                    {path.path.map((skill, index) => (
                                      <li key={`${skill}-${index}`} className="inline-flex items-center gap-2">
                                        <span className="rounded-full bg-indigo-50 px-2.5 py-1">{skill}</span>
                                        {index < path.path.length - 1 && <FaArrowRight aria-hidden="true" className="text-slate-400" />}
                                      </li>
                                    ))}
                                  </ol>
                                ) : (
                                  <p className="mt-2 text-xs font-semibold text-amber-800">Direct target: no prerequisite route is mapped yet.</p>
                                )}
                                <p className="mt-2 text-xs leading-5 text-slate-500">{path.note}</p>
                              </div>
                            ))}
                            <p className="text-[11px] leading-5 text-slate-500">
                              This starter graph covers selected technology skills only. It is curated, not an exhaustive or AI-inferred qualification map.
                            </p>
                          </div>
                        )}

                        {learningPlans[job.id]?.length > 0 && (
                          <div className="mt-4 space-y-3 rounded-2xl border border-amber-100 bg-amber-50/50 p-4">
                            <div>
                              <p className="text-xs font-bold uppercase tracking-wider text-amber-800">Your skill-building plan</p>
                              <p className="mt-1 text-xs text-slate-600">Learning outlines and project ideas; no courses or credentials are endorsed.</p>
                            </div>
                            {learningPlans[job.id].map((recommendation) => (
                              <div key={recommendation.skill} className="rounded-xl border border-amber-100 bg-white p-3.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <h4 className="text-sm font-bold text-slate-900">{recommendation.skill}</h4>
                                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{recommendation.estimatedEffort}</span>
                                </div>
                                <p className="mt-2 text-xs font-semibold text-indigo-700">{recommendation.learningFocus}</p>
                                <p className="mt-1.5 text-xs leading-5 text-slate-600"><strong>Study:</strong> {recommendation.courseOutline}</p>
                                <p className="mt-1.5 text-xs leading-5 text-slate-600"><strong>Build:</strong> {recommendation.projectIdea}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                          <span className="text-xs text-slate-500">
                            {job.requiredSkills?.length ? `${job.requiredSkills.length} listed skills` : 'Skills details in job post'}
                          </span>
                          <button
                            type="button"
                            onClick={() => navigate(`/jobs?jobId=${job.id}`)}
                            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-50"
                          >
                            View job <FaArrowRight />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center">
                  <FaRegLightbulb className="mx-auto text-3xl text-amber-500" />
                  <h3 className="mt-4 text-lg font-bold">No close matches just yet</h3>
                  <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
                    There are {result.jobsAnalyzed} active roles in the catalog. Browse them all or try again with a more detailed resume.
                  </p>
                  <button type="button" onClick={() => navigate('/jobs')} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700">
                    Browse all jobs <FaArrowRight />
                  </button>
                </div>
              )}
            </div>
          )}

          {!result && !loading && (
            <div className="grid gap-4 md:grid-cols-3">
              {[
                ['01', 'We read your experience', 'Use a PDF with selectable text so we can identify your skills.'],
                ['02', 'We compare active roles', 'We compare your resume with active HireHub listings, including practice roles.'],
                ['03', 'You get useful next steps', 'See match context, skills to highlight, and areas you could grow.'],
              ].map(([number, title, description]) => (
                <div key={number} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <span className="text-xs font-extrabold tracking-widest text-indigo-500">{number}</span>
                  <h3 className="mt-3 text-base font-bold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
                </div>
              ))}
              <div className="md:col-span-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm leading-6 text-indigo-900">
                <FaExclamationCircle className="mr-2 inline text-indigo-600" />
                Matches are recommendations, not hiring decisions. Review each job listing and its requirements before applying.
              </div>
              <div className="md:col-span-3 text-center">
                <button type="button" onClick={() => navigate('/jobs')} className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 transition hover:text-indigo-900">
                  Explore all active jobs <FaArrowRight />
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
