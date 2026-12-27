import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { AuthContext } from '../context/AuthContext';
import API_URL, { authRequest } from '../api/config';

const demos = [
  { label: 'Demo as Job Seeker', username: 'demo_seeker', role: 'JOB_SEEKER', path: '/jobs' },
  { label: 'Demo as Recruiter', username: 'demo_employer_1', role: 'EMPLOYER', path: '/dashboard' },
];

export default function DemoButtons({ busy, setBusy, onClose }) {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  async function start(demo) {
    if (busy) return;
    setBusy(true);
    try {
      const response = await authRequest(API_URL + '/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: demo.username, password: 'Demo@12345' }),
      });
      if (!response.ok) throw new Error('Demo login is currently unavailable.');
      const session = await response.json();
      if (session.role !== demo.role) throw new Error('Unexpected demo role.');
      const me = await fetch(API_URL + '/user/me', {
        headers: { Authorization: 'Bearer ' + session.token },
      });
      if (!me.ok) throw new Error('Could not load demo profile.');
      const profile = await me.json();
      if (profile.username !== demo.username) throw new Error('Unexpected demo profile.');
      login(profile, session.token, session.refreshToken);
      localStorage.removeItem('redirectAfterLogin');
      onClose();
      navigate(demo.path);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-2 border-t border-gray-200 pt-4">
      {demos.map(demo => (
        <button key={demo.role} type="button" disabled={busy} onClick={() => start(demo)}
          className="min-h-11 cursor-pointer rounded-xl border border-blue-200 bg-blue-50 px-3 text-sm font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-50">
          {demo.label}
        </button>
      ))}
      <p className="text-xs text-gray-600">Shared demo · Resets nightly. Use a personal account to upload files, apply or post jobs.</p>
    </div>
  );
}
