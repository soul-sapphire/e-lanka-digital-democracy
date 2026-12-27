import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Shield,
  Vote,
  UserCheck,
  Lock,
  BookOpen,
  Menu,
  X,
  Landmark,
  LogIn,
  LogOut,
  User
} from 'lucide-react';
import { getStoredUser, clearStoredAuth } from '../services/api';
import { CitizenSignInModal } from './CitizenSignInModal';

export const Navbar: React.FC = () => {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [user, setUser] = useState<any>(getStoredUser());
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showSignInModal, setShowSignInModal] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync user state on navigation, login/logout custom event, or storage change
  useEffect(() => {
    const syncAuth = () => setUser(getStoredUser());
    syncAuth();
    window.addEventListener('elanka-auth-changed', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('elanka-auth-changed', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, [location.pathname]);

  const changeLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('elanka_lang', lang);
  };

  const handleLogout = () => {
    clearStoredAuth();
    setUser(null);
    navigate('/');
  };

  const isAdmin = user && ['PANEL_MODERATOR', 'POLICY_ADMIN', 'SYSTEM_AUDITOR'].includes(user.role);

  const navLinks = [
    { to: '/', label: t('nav.home'), icon: Landmark },
    { to: '/petitions', label: t('nav.petitions'), icon: Vote },
    ...(user && !isAdmin ? [{ to: '/profile', label: t('nav.dashboard'), icon: UserCheck }] : []),
    { to: '/academy', label: t('nav.lms'), icon: BookOpen }
  ];

  return (
    <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-white shadow-md">
      {/* Official Partner Visibility Bar — DAL Communication Guidelines: DDI Top Left, DAL Top Right */}
      <div className="bg-slate-950 border-b border-slate-800/90 py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <a
            href="https://web.civicus.org/DDI"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center shrink-0 hover:opacity-90 transition-opacity"
            title="Digital Democracy Initiative (DDI)"
          >
            <img
              src="/logos/ddi-horizontal-white.svg"
              alt="Digital Democracy Initiative"
              className="h-5 sm:h-6 w-auto object-contain"
            />
          </a>

          <div className="hidden lg:flex items-center gap-2 text-[11px] text-slate-300">
            <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{t('app.pdpaBadge')}</span>
            <span className="text-slate-600">•</span>
            <span className="inline-flex items-center gap-1">
              {isOnline ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="text-emerald-300">{t('nav.online')}</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                  <span className="text-amber-300 font-bold">{t('nav.offline')}</span>
                </>
              )}
            </span>
          </div>

          <a
            href="https://web.civicus.org/DAL"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center shrink-0 hover:opacity-90 transition-opacity"
            title="CIVICUS Digital Action Lab (DAL)"
          >
            <img
              src="/logos/dal-logo-darkbg.png"
              alt="CIVICUS Digital Action Lab"
              className="h-7 sm:h-8 w-auto object-contain"
            />
          </a>
        </div>
      </div>

      {/* Main navigation header */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 overflow-x-clip">
        <div className="flex items-center justify-between h-16 gap-2 lg:gap-4 flex-nowrap min-w-0">
          {/* Logo — CSLK Official Version A Badge + E-Lanka Title */}
          <Link to="/" className="flex items-center gap-2 sm:gap-3 group min-w-0 shrink">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg bg-[#0d280c] border border-emerald-500/40 overflow-hidden flex items-center justify-center shadow-inner shrink-0">
              <img
                src="/logos/cslk-logo-green.jpg"
                alt="Community Solutions Lanka (CSLK)"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm sm:text-lg tracking-tight text-white whitespace-nowrap">E-LANKA</span>
                <span className="hidden xs:inline-block sm:inline-block text-[9px] sm:text-[10px] uppercase tracking-widest font-semibold px-1.5 py-0.5 rounded bg-lanka-gold text-slate-950 whitespace-nowrap">
                  DEMOCRACY
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-sinhala leading-none mt-0.5 truncate max-w-[145px] sm:max-w-none">
                කමෙන්ටුවකින් ඔබ්බට ගිය පුරවැසි බලය
              </p>
            </div>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2 whitespace-nowrap shrink-0">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-md text-xs lg:text-sm font-medium whitespace-nowrap transition-colors ${isActive
                    ? 'bg-slate-800 text-lanka-gold border border-slate-700'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Controls: Language Switcher & Authentication */}
          <div className="hidden sm:flex items-center gap-2 lg:gap-3 shrink-0 whitespace-nowrap">
            {/* Trilingual Pill Switcher */}
            <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => changeLanguage('en')}
                className={`px-2.5 py-1 rounded font-medium transition-all ${i18n.language === 'en'
                  ? 'bg-lanka-gold text-slate-950 font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white'
                  }`}
                title="Switch to English"
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => changeLanguage('si')}
                className={`px-2.5 py-1 rounded font-medium font-sinhala transition-all ${i18n.language === 'si'
                  ? 'bg-lanka-gold text-slate-950 font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white'
                  }`}
                title="සිංහල භාෂාවට මාරු වන්න"
              >
                සිංහල
              </button>
              <button
                type="button"
                onClick={() => changeLanguage('ta')}
                className={`px-2.5 py-1 rounded font-medium font-tamil transition-all ${i18n.language === 'ta'
                  ? 'bg-lanka-gold text-slate-950 font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white'
                  }`}
                title="தமிழுக்கு மாறவும்"
              >
                தமிழ்
              </button>
            </div>

            {/* Authentication Control: Secure Sign-In or Active Session */}
            {user ? (
              <div className="flex items-center gap-2">
                {isAdmin ? (
                  <Link
                    to="/admin"
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-800 bg-red-950/80 text-red-300 hover:bg-red-900 transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span>{user.role}</span>
                  </Link>
                ) : (
                  <Link
                    to="/profile"
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="max-w-[130px] truncate">{user.anonymizedAlias || 'Citizen'}</span>
                    {(user.isVerifiedCitizen || user.otpVerified) && (
                      <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-1.5 py-0.5 rounded font-bold">
                        ✓ Verified
                      </span>
                    )}
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                  title={t('nav.logout') || 'Log Out'}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowSignInModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-lanka-gold hover:bg-amber-400 text-slate-950 transition-colors shadow-sm"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t('nav.login') || 'Citizen Sign In'}</span>
              </button>
            )}
          </div>

          {/* Mobile hamburger button & quick sign-in */}
          <div className="flex md:hidden items-center gap-1.5 shrink-0">
            {!user && (
              <button
                onClick={() => setShowSignInModal(true)}
                className="sm:hidden flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-lanka-gold hover:bg-amber-400 text-slate-950 transition-colors shadow-sm whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>{t('nav.login') || 'Sign In'}</span>
              </button>
            )}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 focus:outline-none shrink-0"
              aria-label="Toggle menu"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile dropdown menu */}
      {isMenuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-900 px-4 pt-3 pb-4 space-y-2">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setIsMenuOpen(false)}
                className={`flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium ${isActive ? 'bg-slate-800 text-lanka-gold' : 'text-slate-300 hover:bg-slate-800/50'
                  }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4" />
                  <span>{link.label}</span>
                </div>
                {(link as any).badge && (
                  <span className="text-[9px] bg-red-900/60 text-red-300 px-1 rounded font-mono">
                    {(link as any).badge}
                  </span>
                )}
              </Link>
            );
          })}

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-1 text-xs">
              <button
                onClick={() => changeLanguage('en')}
                className={`px-2 py-1 rounded ${i18n.language === 'en' ? 'bg-lanka-gold text-slate-950 font-bold' : 'text-slate-300'}`}
              >
                EN
              </button>
              <button
                onClick={() => changeLanguage('si')}
                className={`px-2 py-1 rounded font-sinhala ${i18n.language === 'si' ? 'bg-lanka-gold text-slate-950 font-bold' : 'text-slate-300'}`}
              >
                සිං
              </button>
              <button
                onClick={() => changeLanguage('ta')}
                className={`px-2 py-1 rounded font-tamil ${i18n.language === 'ta' ? 'bg-lanka-gold text-slate-950 font-bold' : 'text-slate-300'}`}
              >
                த
              </button>
            </div>

            {user ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-300 font-medium">{user.anonymizedAlias || user.role}</span>
                <button
                  onClick={() => {
                    handleLogout();
                    setIsMenuOpen(false);
                  }}
                  className="text-xs text-red-400 hover:underline"
                >
                  Log Out
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  setShowSignInModal(true);
                }}
                className="text-xs font-semibold text-lanka-gold hover:underline"
              >
                Citizen Sign In
              </button>
            )}
          </div>
        </div>
      )}

      {/* Citizen Sign In Modal */}
      <CitizenSignInModal
        isOpen={showSignInModal}
        onClose={() => setShowSignInModal(false)}
        onSuccess={(loggedUser) => setUser(loggedUser)}
      />
    </header>
  );
};
