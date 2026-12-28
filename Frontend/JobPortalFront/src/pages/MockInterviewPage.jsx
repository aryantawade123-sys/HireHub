import {useLocation} from 'react-router-dom'
import { useRef, useState, useEffect } from 'react';
import {
  FaArrowRight,
  FaCheck,
  FaExclamationCircle,
  FaMicrophone,
  FaMicrophoneSlash,
  FaRedoAlt,
  FaRobot,
  FaSpinner,
  FaStar,
} from 'react-icons/fa';
import apiClient from '../api/client';

const MAX_QUESTIONS = 5;

export default function MockInterviewPage() {
  const target=useLocation().state;
  const [roleTitle, setRoleTitle] = useState(target?.title||'');
  const [jobDescription, setJobDescription] = useState(target?.description||'');
  const [answer, setAnswer] = useState('');
  const [history, setHistory] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [latestFeedback, setLatestFeedback] = useState(null);
  const [complete, setComplete] = useState(false);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);

  const [aiReady, setAiReady] = useState(null);
  const [offline, setOffline] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    apiClient.get('/ai/mock-interview/availability', { signal: controller.signal })
      .then(({data}) => {
        if (controller.signal.aborted) return;
        setAiReady(data.configured);
        setOffline(!data.configured);
      })
      .catch(() => { if (!controller.signal.aborted) setAiReady(false); });
    return () => controller.abort();
  }, []);
  const skills = jobDescription.match(/Candidate skills: ([^\n]+)/i)?.[1] ||
    jobDescription.match(/\b(?:React|JavaScript|TypeScript|Python|Java|SQL|Docker|AWS|Figma|Excel|Spring Boot|Kubernetes|Node\.js)\b/gi)?.join(', ');
  const focus = skills?.split(',')[0].trim().slice(0, 50) || 'a core skill for this role';
  const practiceQuestions = [
    `Which project best prepares you for the ${roleTitle} role, and what did you personally deliver?`,
    `How did you use ${focus} to solve a difficult problem? Explain the constraints.`,
    `What alternative to your approach with ${focus} did you consider? What trade-off mattered most?`,
    'Tell me about a disagreement with a teammate. How did you resolve it?',
    `In your first month as a ${roleTitle}, what would you learn first and how would you measure progress?`,
  ];
  const startInterview = async (event) => {
    event.preventDefault();
    const cleanRole = roleTitle.trim();
    if (!cleanRole) {
      setError('Enter a role title to start your practice interview.');
      return;
    }
    if (offline) {
      setError('');
      setCurrentQuestion(practiceQuestions[0]);
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { data } = await apiClient.post('/ai/mock-interview', {
        roleTitle: cleanRole,
        jobDescription: jobDescription.trim(),
        history: [],
        currentQuestion: '',
        answer: '',
      }, {timeout: 65000});
      setCurrentQuestion(data.question);
      setLatestFeedback(null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The mock interviewer is unavailable. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async (event) => {
    event.preventDefault();
    if (!answer.trim() || !currentQuestion || loading) return;
    if (offline) {
      setError('');
      const feedback = answer.trim().split(/\s+/).length < 20 ?
        "Expand your example. Describe the situation, your specific action and the outcome." :
        /\d/.test(answer) ? "Explain what changed from the baseline and which action drove the change." :
        "Include a measurable result if available, or describe observable changes.";
      const next = history.length + 1;
      setHistory([...history, {question:currentQuestion, answer, feedback}]);
      setLatestFeedback({feedback});
      setCurrentQuestion(practiceQuestions[next] || '');
      setComplete(next === MAX_QUESTIONS);
      setAnswer('');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const { data } = await apiClient.post('/ai/mock-interview', {
        roleTitle: roleTitle.trim(),
        jobDescription: jobDescription.trim(),
        history,
        currentQuestion,
        answer: answer.trim(),
      }, {timeout: 65000});
      setHistory((previous) => [
        ...previous,
        { question: currentQuestion, answer: answer.trim(), feedback: data.feedback || '' },
      ]);
      setLatestFeedback(data);
      setCurrentQuestion(data.question || '');
      setComplete(data.complete);
      setAnswer('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Your answer could not be reviewed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleSpeechInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setError('Speech input is not supported by this browser. You can still type your answer.');
      return;
    }

    setError('');
    const recognition = new Recognition();
    recognition.lang = navigator.language || 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setAnswer((previous) => `${previous}${previous ? ' ' : ''}${transcript}`.slice(0, 2000));
      }
      setListening(false);
    };
    recognition.onerror = () => {
      setListening(false);
      setError('Speech input did not work. Please try again or type your answer.');
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const resetInterview = () => {
    recognitionRef.current?.stop();
    setRoleTitle('');
    setJobDescription('');
    setAnswer('');
    setHistory([]);
    setCurrentQuestion('');
    setLatestFeedback(null);
    setComplete(false);
    setListening(false);
    setError('');
  };

  const score = latestFeedback?.communicationScore;

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 px-4 py-8 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <section className="relative isolate overflow-hidden rounded-3xl bg-slate-950 px-6 py-8 text-white shadow-xl sm:px-9 sm:py-10">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(79,70,229,0.4),transparent_48%),radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.18),transparent_45%)]" />
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold tracking-wide text-indigo-100">
            <FaRobot className="text-emerald-300" /> AI MOCK INTERVIEWER
          </span>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Practice with confidence</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
                Work through five role-focused questions and get constructive feedback on how clearly you explain your experience.
              </p>
            </div>
            {currentQuestion && !complete && (
              <span className="rounded-full bg-white/10 px-3 py-2 text-sm font-semibold text-slate-200">
                Question {history.length + 1} of {MAX_QUESTIONS}
              </span>
            )}
          </div>
        </section>

        {!currentQuestion && !complete ? (
          <form onSubmit={startInterview} className="mx-auto mt-7 max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">Set up your practice</h2>
            <p className="mt-1 text-sm text-slate-500">Choose a role and optionally add a job description for more tailored questions.</p>
            <label htmlFor="practice-role" className="mt-6 block text-sm font-semibold text-slate-700">Role title</label>
            <input
              id="practice-role"
              value={roleTitle}
              onChange={(event) => setRoleTitle(event.target.value)}
              maxLength={160}
              placeholder="e.g. Frontend Engineer"
              className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
              required
            />
            <label htmlFor="practice-description" className="mt-5 block text-sm font-semibold text-slate-700">Job description <span className="font-normal text-slate-400">· optional</span></label>
            <textarea
              id="practice-description"
              value={jobDescription}
              onChange={(event) => setJobDescription(event.target.value)}
              maxLength={2500}
              rows={4}
              placeholder="Paste a few key responsibilities or skills…"
              className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
            />
            <div className="my-4 rounded-xl bg-indigo-50 p-4 text-sm text-indigo-950">
              {aiReady === null ? 'Checking interview options…' : aiReady ?
                <label><input type="checkbox" checked={offline} onChange={e=>setOffline(e.target.checked)} /> Use guided practice instead of AI</label> :
                <p>Guided practice · Five role-specific questions with rule-based feedback. Your answers stay in this browser.</p>}
            </div>
            {!offline && <small>AI mode sends role details and answers to Anthropic.</small>}
            {error && (
              <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700">
                <FaExclamationCircle className="mt-1 shrink-0" /> {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading || aiReady === null}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? <FaSpinner className="animate-spin" /> : <FaArrowRight />}
              {loading ? 'Preparing your first question…' : 'Start mock interview'}
            </button>
          </form>
        ) : (
          <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              {currentQuestion && (
                <>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-indigo-600">
                    <FaRobot /> {offline ? "Guided practice" : "Interviewer"}
                  </div>
                  <h2 className="mt-3 text-xl font-bold leading-8 text-slate-900">{currentQuestion}</h2>
                  <form onSubmit={submitAnswer}>
                    <label htmlFor="mock-answer" className="mt-6 block text-sm font-semibold text-slate-700">Your answer</label>
                    <textarea
                      id="mock-answer"
                      value={answer}
                      onChange={(event) => setAnswer(event.target.value.slice(0, 2000))}
                      rows={7}
                      maxLength={2000}
                      placeholder="Structure your answer with context, actions you took, and the result…"
                      className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                    />
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={toggleSpeechInput}
                        className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                          listening ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                        }`}
                      >
                        {listening ? <FaMicrophoneSlash /> : <FaMicrophone />}
                        {listening ? 'Stop listening' : 'Speak answer'}
                      </button>
                      <span className="text-xs text-slate-400">{answer.length}/2000</span>
                    </div>
                    {error && (
                      <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700">
                        <FaExclamationCircle className="mt-1 shrink-0" /> {error}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={loading || !answer.trim()}
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading ? <FaSpinner className="animate-spin" /> : <FaArrowRight />}
                      {loading ? 'Reviewing your answer…' : 'Get feedback and next question'}
                    </button>
                  </form>
                </>
              )}

              {latestFeedback && (
                <div className={`${currentQuestion ? 'mt-7 border-t border-slate-100 pt-6' : ''}`}>
                  {currentQuestion && <h3 className="text-sm font-bold text-slate-900">Feedback on your last answer</h3>}
                  {latestFeedback.feedback && (
                    <p className="mt-2 text-sm leading-6 text-slate-600">{latestFeedback.feedback}</p>
                  )}
                  {score && (
                    <div className="mt-4 flex items-center gap-2" aria-label={`Communication clarity score: ${score} out of 5`}>
                      <span className="text-xs font-semibold text-slate-500">Clarity practice score</span>
                      {Array.from({ length: 5 }, (_, index) => (
                        <FaStar key={index} className={index < score ? 'text-amber-400' : 'text-slate-200'} />
                      ))}
                      <span className="text-xs font-bold text-slate-700">{score}/5</span>
                    </div>
                  )}
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {latestFeedback.strengths?.length > 0 && (
                      <div className="rounded-xl bg-emerald-50 p-4">
                        <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-800"><FaCheck /> Strengths</h4>
                        <ul className="mt-2 space-y-1 text-sm text-emerald-900">
                          {latestFeedback.strengths.map((item, index) => <li key={index}>• {item}</li>)}
                        </ul>
                      </div>
                    )}
                    {latestFeedback.improvements?.length > 0 && (
                      <div className="rounded-xl bg-indigo-50 p-4">
                        <h4 className="text-xs font-bold uppercase tracking-wide text-indigo-800">Try next time</h4>
                        <ul className="mt-2 space-y-1 text-sm text-indigo-900">
                          {latestFeedback.improvements.map((item, index) => <li key={index}>• {item}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {complete && (
                <div className="text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-600"><FaCheck /></span>
                  <h2 className="mt-4 text-xl font-bold text-slate-900">Practice session complete</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    You completed {history.length} practice answers for {roleTitle}. Review the feedback above and try another round when ready.
                  </p>
                  <button
                    type="button"
                    onClick={resetInterview}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
                  >
                    <FaRedoAlt /> Start another practice
                  </button>
                </div>
              )}
            </section>

            <aside className="space-y-5">
              {history.length > 0 && <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="font-bold">Review your answers</h2>
                {history.map((turn, i) => <details key={i} className="border-b border-slate-100 py-3 text-sm last:border-0">
                  <summary className="cursor-pointer font-medium">{i + 1}. {turn.question}</summary>
                  <p className="my-3 whitespace-pre-wrap break-words text-slate-600">{turn.answer}</p>
                  <p className="rounded-lg bg-indigo-50 p-3 text-indigo-950">{turn.feedback}</p>
                </details>)}
              </section>}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-bold text-slate-900">Session progress</h2>
                <div className="mt-4 flex gap-2">
                  {Array.from({ length: MAX_QUESTIONS }, (_, index) => (
                    <span key={index} className={`h-2 flex-1 rounded-full ${
                      index < history.length ? 'bg-emerald-500' : index === history.length && !complete ? 'bg-indigo-500' : 'bg-slate-100'
                    }`} />
                  ))}
                </div>
                <p className="mt-3 text-sm text-slate-500">{history.length} of {MAX_QUESTIONS} answers reviewed</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{roleTitle}</p>
              </section>
              <section className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5">
                <h2 className="text-sm font-bold text-amber-950">Practice, not a hiring score</h2>
                <p className="mt-2 text-xs leading-5 text-amber-900/80">
                  {offline ? "Guided practice uses simple rules to suggest improvements." : "AI feedback focuses on structure and clarity."} It is not an evaluation of your suitability for a job.
                </p>
                <p className="mt-3 text-xs leading-5 text-amber-900/80">
                  Speech input uses your browser’s speech recognition when available. You can review and edit the transcript before sending it.
                </p>
              </section>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
