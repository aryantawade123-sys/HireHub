import { useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaMicrophone, FaMicrophoneSlash, FaTimes } from 'react-icons/fa';
import { AuthContext } from '../context/AuthContext';

const guestDestinations = [
  { label: 'Home', phrases: ['home', 'go home'], path: '/' },
  { label: 'Find jobs', phrases: ['jobs', 'find jobs', 'job search'], path: '/jobs' },
];

const seekerDestinations = [
  ...guestDestinations,
  { label: 'AI job matches', phrases: ['ai matches', 'job matches', 'resume matches'], path: '/ai-matches' },
  { label: 'Mock interview', phrases: ['mock interview', 'practice interview'], path: '/mock-interview' },
  { label: 'My applications', phrases: ['my jobs', 'my applications', 'applications'], path: '/myjobs' },
  { label: 'Profile', phrases: ['profile', 'my profile'], path: '/profile' },
];

const employerDestinations = [
  { label: 'Dashboard', phrases: ['dashboard', 'home'], path: '/dashboard' },
  { label: 'My jobs', phrases: ['my jobs', 'jobs'], path: '/employer/jobs' },
  { label: 'Applicants', phrases: ['applicants', 'candidates'], path: '/employer/applicants' },
  { label: 'AI assistant', phrases: ['ai assistant', 'recruiter assistant'], path: '/employer/ai-assistant' },
  { label: 'Post a job', phrases: ['post a job', 'create a job'], path: '/create-job' },
];

export default function VoiceNavigation() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const recognitionRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const role = String(user?.role || '').toUpperCase().replace(/^ROLE_/, '');
  const destinations = role === 'EMPLOYER'
    ? employerDestinations
    : role === 'JOB_SEEKER'
      ? seekerDestinations
      : guestDestinations;

  useEffect(() => () => {
    recognitionRef.current?.abort();
  }, []);

  const navigateTo = (destination) => {
    recognitionRef.current?.abort();
    setListening(false);
    setStatus(`Opening ${destination.label}.`);
    setOpen(false);
    navigate(destination.path);
  };

  const startListening = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setError('Voice navigation is not supported in this browser. Use the navigation links below.');
      return;
    }

    setError('');
    setStatus('Listening. Say one of the navigation options below.');
    const recognition = new Recognition();
    recognition.lang = navigator.language || 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.toLocaleLowerCase().trim();
      if (!transcript) {
        setError('No navigation command was recognized. Try again or choose a link.');
        return;
      }

      const destination = destinations.find((item) =>
        item.phrases.some((phrase) => transcript === phrase || transcript.includes(phrase))
      );
      if (!destination) {
        setError(`“${transcript}” did not match an available page. Choose one of the listed options.`);
        setStatus('');
        return;
      }
      navigateTo(destination);
    };
    recognition.onerror = (event) => {
      setListening(false);
      setStatus('');
      setError(event.error === 'not-allowed'
        ? 'Microphone access was denied. Use the navigation links below or allow microphone access in your browser settings.'
        : 'Voice navigation could not hear a command. Try again or choose a link.');
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    try {
      recognition.start();
    } catch (recognitionError) {
      setListening(false);
      setStatus('');
      setError('Voice navigation could not start. Please try again or choose a link.');
      console.warn('Voice navigation failed to start.', recognitionError);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-[60]">
      {open && (
        <section
          id="voice-navigation-panel"
          aria-label="Voice and quick navigation"
          className="mb-3 w-[min(21rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Voice & quick navigation</h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Voice is optional. Activate the microphone, then say a page name—or choose a link.
              </p>
            </div>
            <button
              type="button"
              onClick={() => { recognitionRef.current?.abort(); setListening(false); setOpen(false); }}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              aria-label="Close voice navigation"
            >
              <FaTimes />
            </button>
          </div>

          <button
            type="button"
            onClick={listening ? () => recognitionRef.current?.stop() : startListening}
            className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${
              listening
                ? 'bg-red-50 text-red-700 hover:bg-red-100'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
          >
            {listening ? <FaMicrophoneSlash /> : <FaMicrophone />}
            {listening ? 'Stop listening' : 'Start voice navigation'}
          </button>

          <p className="mt-2 min-h-5 text-xs text-slate-600" aria-live="polite" role="status">
            {status}
          </p>
          {error && <p className="mt-1 text-xs leading-5 text-red-700" role="alert">{error}</p>}

          <p className="mt-3 text-[11px] font-bold uppercase tracking-wide text-slate-400">Quick links</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {destinations.map((destination) => (
              <button
                key={destination.path}
                type="button"
                onClick={() => navigateTo(destination)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
              >
                {destination.label}
              </button>
            ))}
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="ml-auto flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-indigo-700 shadow-lg transition hover:border-indigo-200 hover:bg-indigo-50"
      >
        <FaMicrophone aria-hidden="true" />
        <span>Navigate</span>
      </button>
    </div>
  );
}
