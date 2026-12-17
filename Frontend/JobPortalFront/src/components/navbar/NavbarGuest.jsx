import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaBars, FaTimes, FaChevronDown, FaBriefcase } from 'react-icons/fa';

export default function NavbarGuest({ onOpenJobSeeker, onOpenEmployer }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const closeTimeoutRef = useRef(null);
  const navAuthRef = useRef(null);

  const closeMenu = () => setMenuOpen(false);

  const clearCloseTimeout = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const handleDropdownEnter = (name) => {
    clearCloseTimeout();
    setOpenDropdown(name);
  };

  const handleDropdownLeave = () => {
    clearCloseTimeout();
    closeTimeoutRef.current = setTimeout(() => {
      setOpenDropdown(null);
    }, 150);
  };

  const handleDropdownToggle = (name) => {
    clearCloseTimeout();
    setOpenDropdown((prev) => (prev === name ? null : name));
  };

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (navAuthRef.current && !navAuthRef.current.contains(event.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      clearCloseTimeout();
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);

  return (
    <nav aria-label="Main navigation" className="w-full bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">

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
            <span className="text-lg font-bold text-gray-900 tracking-tight">HireHub</span>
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

        {/* ── RIGHT: Auth Buttons (Desktop) ── */}
        <div ref={navAuthRef} className="hidden md:flex items-center gap-3">
          {[
            {
              id: 'login',
              label: 'Sign In',
              buttonClass:
                'px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-gray-400 text-sm font-medium text-gray-700 transition flex items-center gap-1.5 cursor-pointer',
              chevronClass: 'text-[9px] text-gray-400',
            },
            {
              id: 'signup',
              label: 'Get Started',
              buttonClass:
                'px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-semibold transition flex items-center gap-1.5 cursor-pointer shadow-sm',
              chevronClass: 'text-[9px] text-blue-200',
            },
          ].map((item) => {
            const isOpen = openDropdown === item.id;
            return (
              <div
                key={item.id}
                className="relative"
                onMouseEnter={() => handleDropdownEnter(item.id)}
                onMouseLeave={handleDropdownLeave}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="menu"
                  onClick={() => handleDropdownToggle(item.id)}
                  className={item.buttonClass}
                >
                  {item.label}
                  <FaChevronDown className={item.chevronClass} />
                </button>
                {isOpen && (
                  <div className="absolute right-0 top-full pt-2 min-w-[200px] z-50">
                    <div className="bg-white border border-gray-200 shadow-xl rounded-xl overflow-hidden">
                      <div className="p-2">
                        <button
                          type="button"
                          onClick={() => {
                            onOpenJobSeeker();
                            setOpenDropdown(null);
                          }}
                          className="w-full px-3 py-2.5 hover:bg-blue-50 hover:text-blue-600 text-left text-sm font-medium text-gray-700 rounded-lg transition cursor-pointer"
                        >
                          👤 As Job Seeker
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onOpenEmployer();
                            setOpenDropdown(null);
                          }}
                          className="w-full px-3 py-2.5 hover:bg-blue-50 hover:text-blue-600 text-left text-sm font-medium text-gray-700 rounded-lg transition cursor-pointer"
                        >
                          🏢 As Employer
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ── MOBILE: Buttons + Hamburger ── */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={onOpenJobSeeker}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition cursor-pointer"
          >
            Login
          </button>
          <button
            type="button"
            onClick={onOpenJobSeeker}
            className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition cursor-pointer"
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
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