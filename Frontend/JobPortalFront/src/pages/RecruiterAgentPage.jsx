import { createElement, useState } from 'react';
import {
  FaArrowRight,
  FaEnvelopeOpenText,
  FaExclamationCircle,
  FaFileAlt,
  FaRobot,
  FaSearch,
  FaShieldAlt,
  FaSpinner,
  FaUserCircle,
} from 'react-icons/fa';
import apiClient from '../api/client';

const starterPrompts = [
  {
    icon: FaSearch,
    label: 'Find React candidates',
    prompt: 'Find the strongest applicants for the Frontend Engineer role who show React experience. Explain the resume evidence.',
  },
  {
    icon: FaFileAlt,
    label: 'Summarize a resume',
    prompt: 'Summarize Rahul’s resume and highlight any explicit leadership experience.',
  },
  {
    icon: FaEnvelopeOpenText,
    label: 'Draft an invitation',
    prompt: 'Draft a polite interview invitation email to Priya for the role she applied to. Do not send it.',
  },
];

export default function RecruiterAgentPage() {
  const [messages, setMessages] = useState([]);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const sendPrompt = async (value = prompt) => {
    const cleanPrompt = value.trim();
    if (!cleanPrompt || loading) return;

    setMessages((current) => [...current, { role: 'user', content: cleanPrompt }]);
    setPrompt('');
    setError('');
    setLoading(true);

    try {
      const { data } = await apiClient.post('/ai/recruiter-agent', { prompt: cleanPrompt });
      setMessages((current) => [...current, { role: 'assistant', content: data.response }]);
    } catch (requestError) {
      setMessages((current) => current.slice(0, -1));
      setPrompt(cleanPrompt);
      setError(
        requestError.response?.data?.message ||
        'The assistant could not complete that request. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendPrompt();
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 px-4 py-8 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <section className="relative isolate overflow-hidden rounded-3xl bg-slate-950 px-6 py-8 text-white shadow-xl sm:px-9 sm:py-10">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(79,70,229,0.38),transparent_48%),radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.18),transparent_45%)]" />
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/20 bg-indigo-300/10 px-3 py-1.5 text-xs font-bold tracking-wide text-indigo-100">
                <FaRobot className="text-emerald-300" />
                HIREHUB RECRUITER ASSISTANT
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Your hiring copilot
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
                Search your applicants, review resume evidence, and prepare thoughtful candidate outreach in one place.
              </p>
            </div>
            <div className="hidden h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-3xl text-emerald-200 sm:flex">
              <FaRobot />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 text-xs font-medium text-slate-200 sm:text-sm">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2">
              <FaShieldAlt className="text-emerald-300" /> Employer-scoped applicant access
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2">
              <FaEnvelopeOpenText className="text-indigo-200" /> Drafts only — never sends email
            </span>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <section className="flex min-h-[560px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <FaRobot />
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Recruiter assistant</h2>
                <p className="mt-0.5 text-xs text-slate-500">Answers are grounded in your application data</p>
              </div>
              <span className="ml-auto flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Ready
              </span>
            </div>

            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
              {messages.length === 0 ? (
                <div className="m-auto max-w-lg py-8 text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-2xl text-indigo-600">
                    <FaRobot />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">What can I help you hire for?</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Ask about applicants for your roles, request a resume summary, or prepare an interview invitation.
                  </p>
                </div>
              ) : (
                messages.map((message, index) => (
                  <div
                    key={`${message.role}-${index}`}
                    className={`flex items-start gap-3 ${message.role === 'user' ? 'justify-end' : ''}`}
                  >
                    {message.role === 'assistant' && (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <FaRobot className="text-sm" />
                      </span>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                        message.role === 'user'
                          ? 'rounded-tr-md bg-indigo-600 text-white'
                          : 'rounded-tl-md border border-slate-100 bg-slate-50 text-slate-700'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    </div>
                    {message.role === 'user' && (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                        <FaUserCircle className="text-sm" />
                      </span>
                    )}
                  </div>
                ))
              )}
              {loading && (
                <div className="flex items-center gap-3 text-sm text-slate-500" role="status">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <FaSpinner className="animate-spin" />
                  </span>
                  Reviewing your request and authorized applicant data…
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 p-4 sm:p-5">
              {error && (
                <p role="alert" className="mb-3 flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700">
                  <FaExclamationCircle className="mt-1 shrink-0" />
                  {error}
                </p>
              )}
              <form onSubmit={handleSubmit} className="flex items-end gap-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-50">
                <label className="sr-only" htmlFor="recruiter-agent-prompt">Message the recruiter assistant</label>
                <textarea
                  id="recruiter-agent-prompt"
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      sendPrompt();
                    }
                  }}
                  maxLength={1500}
                  rows={2}
                  placeholder="Ask about candidates, resume skills, or an interview email…"
                  className="max-h-36 min-h-12 flex-1 resize-y bg-transparent px-3 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading || !prompt.trim()}
                  className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? <FaSpinner className="animate-spin" /> : <FaArrowRight />}
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
              <p className="mt-2 text-right text-[11px] text-slate-400">{prompt.length}/1500</p>
            </div>
          </section>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900">Try asking</h2>
              <div className="mt-3 space-y-2">
                {starterPrompts.map(({ icon: Icon, label, prompt: starter }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setPrompt(starter)}
                    disabled={loading}
                    className="group flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:border-indigo-200 hover:bg-indigo-50/50 disabled:opacity-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-indigo-600 transition group-hover:bg-white">
                      {createElement(Icon)}
                    </span>
                    <span className="text-sm font-semibold text-slate-700">{label}</span>
                    <FaArrowRight className="ml-auto text-xs text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                  </button>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5">
              <h2 className="text-sm font-bold text-amber-950">Responsible AI</h2>
              <ul className="mt-2 space-y-2 text-xs leading-5 text-amber-900/80">
                <li>Resume analysis is sent to Anthropic for processing.</li>
                <li>Skill search reviews at most 10 recent matching resumes per request.</li>
                <li>Use AI as a review aid, not as the sole basis for hiring decisions.</li>
                <li>Interview emails are drafts only and are never sent automatically.</li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
