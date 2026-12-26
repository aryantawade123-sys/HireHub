import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaBars, FaTimes, FaUser, FaBriefcase } from 'react-icons/fa';

export default function NavbarGuest({ onOpenJobSeeker, onOpenEmployer }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mode, setMode] = useState('login');
  const picker = useRef(null);
  const closeMenu = () => setMenuOpen(false);

  function chooseRole(action) {
    closeMenu();
    setMode(action);
    picker.current.showModal();
  }

  function openForm(open) {
    picker.current.close();
    open(mode);
  }

  return (
    <nav onKeyDown={e=>{if(e.key==="Escape"){closeMenu()}}} aria-label="Main navigation" className="w-full bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 max-md:px-2 h-16 flex items-center justify-between">

        {/* ── LEFT: Logo + Desktop Nav ── */}
        <div className="flex items-center gap-8">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 cursor-pointer group"
            aria-label="HireHub home"
          >
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm group-hover:bg-blue-700 transition">
              <FaBriefcase className="text-white text-sm" />
            </div>
            <span className="max-[380px]:hidden text-lg font-bold text-gray-900 tracking-tight">HireHub</span>
          </button>

          <div className="hidden md:flex items-center gap-1">
            <button
              className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
              onClick={() => navigate('/jobs')}
            >
              Find Jobs
            </button>
            <button
              className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
              onClick={onOpenEmployer}
            >
              Post a Job
            </button>
          </div>
        </div>

        {/* ── RIGHT: Auth Buttons (all screens) ── */}
        <div className="ml-auto flex items-center gap-1 md:gap-3">
          <button type="button" aria-haspopup="dialog" onClick={() => chooseRole('login')}
            className="cursor-pointer rounded-lg border border-gray-300 px-2 md:px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Login
          </button>
          <button type="button" aria-haspopup="dialog" onClick={() => chooseRole('signup')}
            className="cursor-pointer rounded-lg bg-blue-600 px-2 md:px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            Sign Up
          </button>
          <dialog ref={picker} aria-labelledby="role-title"
            className="m-auto w-[92vw] max-w-sm rounded-2xl bg-white p-6 shadow-xl backdrop:bg-slate-950/45">
            <h2 id="role-title" className="text-xl font-bold text-gray-900">
              {mode === 'login' ? 'Log in to HireHub' : 'Sign up for HireHub'}
            </h2>
            <p className="mt-1 mb-5 text-sm text-gray-600">Choose your account type.</p>
            {[
              ['As Job Seeker', <FaUser />, onOpenJobSeeker],
              ['As Employer', <FaBriefcase />, onOpenEmployer],
            ].map(([label, icon, open]) => (
              <button key={label} type="button" onClick={() => openForm(open)}
                className="mt-3 flex w-full cursor-pointer items-center gap-4 rounded-xl border border-gray-200 p-4 font-medium text-gray-900 hover:border-blue-500 hover:bg-blue-50">
                <span aria-hidden="true" className="text-blue-600">{icon}</span>
                {label}
              </button>
            ))}
            <button type="button" onClick={() => picker.current.close()}
              className="mt-4 w-full cursor-pointer py-2 text-sm text-gray-600 hover:text-blue-700">
              Cancel
            </button>
          </dialog>
        </div>

        <div className="md:hidden">
          <button
            type="button"
            aria-expanded={menuOpen}
            onClick={() => {  setMenuOpen(!menuOpen); }}
            className="p-2 ml-1 text-gray-600 hover:bg-gray-100 rounded-lg transition cursor-pointer"
            aria-label="Toggle menu"
          >
            {menuOpen ? <FaTimes className="text-lg" /> : <FaBars className="text-lg" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-3 flex flex-col gap-1">
          <button
            type="button"
            className="text-left px-3 py-3 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100 transition cursor-pointer"
            onClick={() => { navigate('/jobs'); closeMenu(); }}
          >
            Find Jobs
          </button>
          <button
            type="button"
            className="text-left px-3 py-3 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100 transition cursor-pointer"
            onClick={() => { onOpenEmployer(); closeMenu(); }}
          >
            For Employers
          </button>
        </div>
      )}
    </nav>
  );
}