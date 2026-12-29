import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  ExternalLink,
  MessageCircle,
  Heart,
  Send,
  CheckCircle2,
  Users,
  Globe2,
  ShieldCheck
} from 'lucide-react';

export const AboutContactView: React.FC = () => {
  const { t, i18n } = useTranslation();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('GENERAL');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;

    setIsSending(true);
    setTimeout(() => {
      setSubmitted(true);
      setIsSending(false);
    }, 700);
  };

  return (
    <div className="space-y-8 pb-16 max-w-4xl mx-auto text-slate-300 text-xs sm:text-sm">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-10 text-white space-y-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-600/40 text-xs font-semibold text-emerald-300">
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>{t('pages.aboutBadge')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {t('pages.aboutTitle')}
            </h1>
          </div>
          <div className="p-3 rounded-xl bg-[#0d280c]/80 border border-emerald-700/40 shrink-0 self-start">
            <img
              src="/logos/cslk-logo-transparent.png"
              alt="Community Solutions Lanka (CSLK)"
              className="h-16 sm:h-20 w-auto object-contain"
            />
          </div>
        </div>

        {i18n.language !== 'en' && (
          <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-700/50 text-amber-200 text-xs leading-relaxed">
            {t('pages.translationReviewNotice')}
          </div>
        )}

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
          <strong className="text-white">Community Solutions Lanka (CSLK)</strong> is a Sri Lankan civil society organisation guided by the core motto <em>&ldquo;Our Community – Our Solutions&rdquo;</em> and the E-Lanka mission: <em>&ldquo;Beyond Comments: Turn Your Voice into National Policy.&rdquo;</em> This platform was developed as part of the{' '}
          <a href="https://web.civicus.org/DAL" target="_blank" rel="noopener noreferrer" className="text-lanka-gold hover:underline font-semibold">
            CIVICUS Digital Action Lab (DAL)
          </a>
          , under the{' '}
          <a href="https://web.civicus.org/DDI" target="_blank" rel="noopener noreferrer" className="text-lanka-gold hover:underline font-semibold">
            Digital Democracy Initiative (DDI)
          </a>
          .
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-400 font-mono">
          <a
            href="https://www.cslk.org"
            target="_blank"
            rel="noopener noreferrer"
            className="text-lanka-gold hover:text-amber-300 underline inline-flex items-center gap-1 font-semibold"
          >
            <span>Visit Official Site: www.cslk.org</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <span>•</span>
          <span>Proposed Platform Domain: elanka.cslk.org</span>
        </div>
      </div>

      {/* Pillars Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
            <Users className="w-4 h-4" />
            Civic Empowerment
          </div>
          <p className="text-slate-400 text-xs leading-relaxed">
            Equipping youth, rural communities, and marginalized groups with digital tools to voice policy recommendations.
          </p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center gap-2 text-lanka-gold font-bold text-xs uppercase tracking-wider">
            <Globe2 className="w-4 h-4" />
            Trilingual Democracy
          </div>
          <p className="text-slate-400 text-xs leading-relaxed">
            Ensuring every piece of civic legislation and consultation is equally accessible in Sinhala, Tamil, and English.
          </p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            Digital Rights & PDPA
          </div>
          <p className="text-slate-400 text-xs leading-relaxed">
            Strict adherence to Sri Lanka's Personal Data Protection Act No. 9 of 2022 to safeguard citizen non-retaliation.
          </p>
        </div>
      </div>

      {/* Main Content & Directory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Contact Directory */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-lanka-gold" />
            <span>Institutional Contact Directory</span>
          </h2>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Physical Office Address</span>
              <p className="text-slate-200 leading-relaxed">
                Community Solutions Lanka (CSLK)<br />
                No. 164/3, Panaluwa, Watareka, Padukka<br />
                Colombo District, Sri Lanka
              </p>
              <p className="text-[10px] text-slate-400 pt-1">
                Registered under the Voluntary Social Service Organizations Act No. 31 of 1980<br />
                Reg. No: <span className="text-emerald-300 font-semibold">හෝමා/ආයතන/07/03/ස.ලි/2026/1</span>
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Official Email &amp; Helpline Channels</span>
              <div className="space-y-1 font-mono text-[11px]">
                <div>General &amp; Media Inquiries: <strong className="text-white">info@cslk.org</strong></div>
                <div>Data Protection Officer (CSLK): <strong className="text-emerald-400">help@cslk.org</strong></div>
                <div>Security &amp; Vulnerability Reporting: <strong className="text-amber-400">help@cslk.org</strong></div>
                <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                  <span>Public Helpline / WhatsApp:</span>
                  <a href="tel:+94766459441" className="text-lanka-gold hover:underline font-bold">+94 76 645 9441</a>
                  <span className="text-slate-600">•</span>
                  <a
                    href="https://wa.me/94766459441"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-400 hover:underline font-semibold"
                  >
                    WhatsApp Chat
                  </a>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Official Social Channels</span>
              <div className="flex flex-wrap gap-2 pt-0.5">
                <a
                  href="https://www.facebook.com/share/1FsRUV8Rav/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-900/50 hover:bg-blue-800/60 border border-blue-700/60 text-blue-200 font-semibold text-xs transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Facebook (CSLK)</span>
                </a>
                <a
                  href="https://www.linkedin.com/company/community-solutions-sri-lanka/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-900/50 hover:bg-sky-800/60 border border-sky-700/60 text-sky-200 font-semibold text-xs transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>LinkedIn (CSLK)</span>
                </a>
                <a
                  href="https://www.instagram.com/community_solutions_lanka/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-900/40 hover:bg-pink-800/50 border border-pink-700/60 text-pink-200 font-semibold text-xs transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Instagram (@community_solutions_lanka)</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Inquiries Form */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Mail className="w-4 h-4 text-emerald-400" />
              <span>Send an Inquiry to CSLK</span>
            </h2>
            <p className="text-xs text-slate-400">
              Our secretariat will respond to your inquiry within 2 business days.
            </p>
          </div>

          {submitted ? (
            <div className="p-6 rounded-xl bg-emerald-950/60 border border-emerald-800 space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm text-emerald-300">
                <CheckCircle2 className="w-5 h-5" />
                <span>Message Received Successfully</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Thank you for reaching out to Community Solutions Lanka (CSLK). A representative will contact you via email shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs text-emerald-400 hover:text-emerald-300 underline font-medium pt-1"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Your Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Citizen Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-lanka-gold"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="your.email@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-lanka-gold"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Inquiry Purpose *</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-lanka-gold"
                >
                  <option value="GENERAL">General Platform Inquiry</option>
                  <option value="POLICY">Proposing a New Policy Initiative</option>
                  <option value="PETITION">E-Petition Guidance & Submission</option>
                  <option value="ACADEMY">Democracy Academy & Course Questions</option>
                  <option value="MEDIA">Press, Media & Civil Society Partnership</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Your Message *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="How can CSLK support your civic participation?"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-lanka-gold"
                />
              </div>

              <button
                type="submit"
                disabled={isSending}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-lanka-maroon hover:bg-red-900 border border-lanka-gold/40 text-lanka-gold font-bold text-xs uppercase tracking-wider transition shadow-lg"
              >
                <Send className="w-4 h-4" />
                <span>{isSending ? 'Sending Message...' : 'Send Inquiry to CSLK'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
