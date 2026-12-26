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
              Beyond Comments: Turn Your Voice into National Policy. Operated by Community Solutions Lanka (CSLK) for anonymous public consultations and civic literacy across Sri Lanka.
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
              Legal & Statutory
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Compliant with Sri Lanka Personal Data Protection Act (PDPA), No. 9 of 2022. Guarantees data minimization, right to erasure (Section 16), and statutory auditability (Sections 12 & 21).
            </p>
            <div className="pt-1 flex flex-col space-y-1.5 font-medium">
              <Link
                to="/privacy"
                className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Privacy Policy & PDPA Notice</span>
              </Link>
              <Link
                to="/code-of-conduct"
                className="text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Civic Code of Conduct</span>
              </Link>
            </div>
          </div>

          {/* Column 3: Security & Incident Reporting */}
          <div className="space-y-2">
            <h4 className="text-white font-semibold text-sm flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Security & Integrity
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Built with Sri Lanka PDPA No. 9 of 2022 data minimization, 12-month maximum retention, and 72-hour Sri Lanka CERT (cert@cert.gov.lk) breach disclosure protocols.
            </p>
            <div className="pt-1 flex flex-col space-y-1.5 font-medium">
              <Link
                to="/security"
                className="text-amber-400 hover:text-amber-300 flex items-center gap-1.5 transition-colors"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Report Vulnerability / Incident</span>
              </Link>
              <Link
                to="/academy"
                className="text-lanka-gold hover:text-amber-300 flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Democracy Academy (LMS)</span>
              </Link>
              <Link
                to="/collector"
                className="text-amber-400 hover:text-amber-300 flex items-center gap-1.5 transition-colors font-medium"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Youth Champions Field Mode</span>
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
              About & Contact
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Convened by Community Solutions Lanka (CSLK) in collaboration with civic and digital partners.
            </p>
            <div className="pt-1 flex flex-col space-y-1.5 font-medium">
              <Link
                to="/about"
                className="text-sky-400 hover:text-sky-300 flex items-center gap-1.5 transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>About CSLK & Contact Us</span>
              </Link>
              <a
                href="https://www.cslk.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Official Site: cslk.org</span>
              </a>
            </div>
            <p className="text-[11px] text-emerald-400 flex items-center gap-1 pt-1">
              <Lock className="w-3 h-3" />
              Non-retaliation citizen protections active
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
                Community Solutions Lanka (CSLK) • Registered under the Voluntary Social Service Organizations Act No. 31 of 1980
              </p>
            </div>
          </div>
        </div>

        {/* Essential Legal & Security Quick Links Bar */}
        <div className="py-4 border-t border-slate-800/80 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-400">
          <Link to="/privacy" className="hover:text-lanka-gold transition-colors">
            Privacy Policy (PDPA)
          </Link>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <Link to="/code-of-conduct" className="hover:text-lanka-gold transition-colors">
            Civic Code of Conduct
          </Link>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <Link to="/security" className="hover:text-lanka-gold transition-colors">
            Security & Incident Protocol
          </Link>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <Link to="/about" className="hover:text-lanka-gold transition-colors">
            About CSLK & Contact
          </Link>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <Link to="/academy" className="hover:text-lanka-gold transition-colors">
            Democracy Academy
          </Link>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <Link to="/admin/login" className="hover:text-amber-400 transition-colors text-slate-500">
            Moderator Portal
          </Link>
        </div>

        {/* Bottom copyright & build note */}
        <div className="pt-4 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-2">
          <div>
            © 2026–2027 Community Solutions Lanka (CSLK) • E-Lanka Digital Democracy Platform.
          </div>
          <div className="flex items-center gap-1 text-slate-500">
            <span>Our Community – Our Solutions • Sri Lanka</span>
            <Heart className="w-3 h-3 text-emerald-500 fill-emerald-500 inline" />
          </div>
        </div>
      </div>
    </footer>
  );
};

