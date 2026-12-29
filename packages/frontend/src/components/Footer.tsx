import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Shield, Lock, ExternalLink, Cpu, Heart, AlertTriangle, FileText, Users, HelpCircle } from 'lucide-react';

export const Footer: React.FC = () => {
  const { t } = useTranslation();

  return (
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 text-xs mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Column 1: Platform Overview */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/logos/cslk-logo-green.jpg"
                alt="CSLK"
                className="w-8 h-8 rounded object-cover border border-emerald-600/40"
              />
              <span className="font-bold text-white text-sm">E-LANKA DEMOCRACY</span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed">
              {t('footer.overview')}
            </p>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-[11px] text-emerald-400 font-mono">
              <Cpu className="w-3.5 h-3.5" />
              <span>Civic Platform • PDPA No. 9 of 2022</span>
            </div>
          </div>

          {/* Column 2: Legal & Statutory Protection */}
          <div className="space-y-2">
            <h4 className="text-white font-semibold text-sm flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-emerald-400" />
              {t('footer.legalTitle')}
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              {t('footer.legalDesc')}
            </p>
            <div className="pt-1 flex flex-col space-y-1.5 font-medium">
              <Link
                to="/privacy"
                className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{t('footer.privacyLink')}</span>
              </Link>
              <Link
                to="/code-of-conduct"
                className="text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{t('footer.conductLink')}</span>
              </Link>
            </div>
          </div>

          {/* Column 3: Security & Incident Reporting */}
          <div className="space-y-2">
            <h4 className="text-white font-semibold text-sm flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              {t('footer.securityTitle')}
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              {t('footer.securityDesc')}
            </p>
            <p className="text-[10px] text-slate-500 font-mono">
              CERT | CC: cert@cert.gov.lk
            </p>
            <div className="pt-1 flex flex-col space-y-1.5 font-medium">
              <Link
                to="/security"
                className="text-amber-400 hover:text-amber-300 flex items-center gap-1.5 transition-colors"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{t('footer.reportIncidentLink')}</span>
              </Link>
              <Link
                to="/academy"
                className="text-lanka-gold hover:text-amber-300 flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{t('footer.academyLink')}</span>
              </Link>
              <Link
                to="/collector"
                className="text-amber-400 hover:text-amber-300 flex items-center gap-1.5 transition-colors font-medium"
              >
                <Users className="w-3.5 h-3.5" />
                <span>{t('footer.fieldModeLink')}</span>
              </Link>
              <div className="text-[11px] text-slate-400 pt-0.5">
                Official Course: <strong className="text-slate-300">"Digital Democracy and Rights"</strong> (Open Access • 3 Hours • Sinhala / தமிழ் / English • Automated E-Certificate)
              </div>
            </div>
          </div>

          {/* Column 4: About & Organization */}
          <div className="space-y-2">
            <h4 className="text-white font-semibold text-sm flex items-center gap-1.5">
              <Users className="w-4 h-4 text-sky-400" />
              {t('footer.aboutTitle')}
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              {t('footer.aboutDesc')}
            </p>
            <div className="pt-1 flex flex-col space-y-1.5 font-medium">
              <Link
                to="/about"
                className="text-sky-400 hover:text-sky-300 flex items-center gap-1.5 transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{t('footer.aboutLink')}</span>
              </Link>
              <a
                href="https://www.cslk.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{t('footer.officialSiteLink')}</span>
              </a>
              <a
                href="https://wa.me/94766459441"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 transition-colors font-mono text-[11px]"
              >
                <span>Helpline / WhatsApp: +94 76 645 9441</span>
              </a>
            </div>
            <p className="text-[11px] text-emerald-400 flex items-center gap-1 pt-1">
              <Lock className="w-3 h-3" />
              {t('footer.nonRetaliation')}
            </p>
          </div>
        </div>

        {/* Official Partner Visibility Bar — DAL Communication Guidelines: Bottom CIVICUS first, then Organisation Logo */}
        <div className="py-6 border-t border-slate-800/80 space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-6">
              <a
                href="https://www.civicus.org"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white px-4 py-2 rounded-xl shadow-sm hover:opacity-95 transition-opacity flex items-center"
                title="CIVICUS"
              >
                <img
                  src="/logos/civicus-logo.png"
                  alt="CIVICUS"
                  className="h-11 sm:h-12 w-auto object-contain"
                />
              </a>

              <a
                href="https://www.cslk.org"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-[#0d280c]/70 border border-emerald-700/40 hover:opacity-95 transition-opacity flex items-center"
                title="Community Solutions Lanka (CSLK) — Our Community, Our Solutions"
              >
                <img
                  src="/logos/cslk-logo-transparent.png"
                  alt="Community Solutions Lanka (CSLK)"
                  className="h-11 sm:h-12 w-auto object-contain"
                />
              </a>
            </div>

            <div className="text-center sm:text-right max-w-md space-y-1">
              <p className="text-xs text-slate-300 leading-relaxed">
                This platform was developed as part of the{' '}
                <a
                  href="https://web.civicus.org/DAL"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-lanka-gold hover:underline font-semibold"
                >
                  CIVICUS Digital Action Lab (DAL)
                </a>
                , under the{' '}
                <a
                  href="https://web.civicus.org/DDI"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-lanka-gold hover:underline font-semibold"
                >
                  Digital Democracy Initiative (DDI)
                </a>
                .
              </p>
              <p className="text-[11px] text-slate-500">
                Community Solutions Lanka (CSLK) • Registered under the Voluntary Social Service Organizations Act No. 31 of 1980 (Reg. No: හෝමා/ආයතන/07/03/ස.ලි/2026/1)
              </p>
            </div>
          </div>
        </div>

        {/* Essential Legal & Security Quick Links Bar */}
        <div className="py-4 border-t border-slate-800/80 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-400">
          <Link to="/privacy" className="hover:text-lanka-gold transition-colors">
            {t('footer.quickPrivacy')}
          </Link>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <Link to="/code-of-conduct" className="hover:text-lanka-gold transition-colors">
            {t('footer.quickConduct')}
          </Link>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <Link to="/security" className="hover:text-lanka-gold transition-colors">
            {t('footer.quickSecurity')}
          </Link>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <Link to="/about" className="hover:text-lanka-gold transition-colors">
            {t('footer.quickAbout')}
          </Link>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <Link to="/academy" className="hover:text-lanka-gold transition-colors">
            {t('footer.quickAcademy')}
          </Link>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <Link to="/admin/login" className="hover:text-lanka-gold transition-colors">
            {t('footer.quickModerator')}
          </Link>
        </div>

        {/* Bottom copyright & build note */}
        <div className="pt-4 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-2">
          <div>
            © 2026–2027 Community Solutions Lanka (CSLK) • E-Lanka Digital Democracy Platform.
          </div>
          <div className="flex items-center gap-1 text-slate-500">
            <span>{t('footer.motto')}</span>
            <Heart className="w-3 h-3 text-emerald-500 fill-emerald-500 inline" />
          </div>
        </div>
      </div>
    </footer>
  );
};

