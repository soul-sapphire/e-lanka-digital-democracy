import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Shield,
  Lock,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Mail,
  ShieldCheck,
  Trash2,
  Globe2
} from 'lucide-react';

export const PrivacyPolicyView: React.FC = () => {
  const { t, i18n } = useTranslation();

  return (
    <div className="space-y-8 pb-16 max-w-4xl mx-auto text-slate-300 text-xs sm:text-sm">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-10 text-white space-y-4 shadow-xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-800 text-xs font-semibold text-emerald-300">
          <Shield className="w-3.5 h-3.5 shrink-0" />
          <span>{t('pages.privacyBadge')}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          {t('pages.privacyTitle')}
        </h1>
        {i18n.language !== 'en' && (
          <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-700/50 text-amber-200 text-xs leading-relaxed">
            {t('pages.translationReviewNotice')}
          </div>
        )}
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
          The E-Lanka Digital Democracy Platform is operated by <strong className="text-white">Community Solutions Lanka (CSLK)</strong> (registered under the Voluntary Social Service Organizations Act No. 31 of 1980, Reg. No: <span className="text-emerald-300 font-semibold">හෝමා/ආයතන/07/03/ස.ලි/2026/1</span>). This notice explains what minimal data is collected, how long it is retained, and your rights under Sri Lanka&apos;s Personal Data Protection Act (PDPA), No. 9 of 2022 (as amended in 2025, Gazette No. 2498/16).
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2 text-[11px] text-slate-400 font-mono">
          <span>Step 1 Launch: January 2027 (Anonymous Consultation &amp; Online Course)</span>
          <span>•</span>
          <span>Step 2 (E-Petitions): April 2027 (Pending Privacy Review)</span>
          <span>•</span>
          <span className="text-emerald-400">Max Retention: 12 Months</span>
        </div>
      </div>

      {/* Quick Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
            <Lock className="w-4 h-4" />
            Anonymous Step 1
          </div>
          <p className="text-slate-400 text-xs leading-relaxed">
            Our January 2027 public consultation requires no personal names, National Identity Cards (NIC), phone numbers, or OTP verification.
          </p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center gap-2 text-lanka-gold font-bold text-xs uppercase tracking-wider">
            <Clock className="w-4 h-4" />
            12-Month Maximum Retention
          </div>
          <p className="text-slate-400 text-xs leading-relaxed">
            Individual submission records are deleted or irreversibly anonymized no later than 12 months after a consultation or petition closes.
          </p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4" />
            72-Hour Breach Notice
          </div>
          <p className="text-slate-400 text-xs leading-relaxed">
            Confirmed personal data breaches are reported within 72 hours to Sri Lanka CERT (cert@cert.gov.lk) and the Data Protection Authority.
          </p>
        </div>
      </div>

      {/* Section 1: Data Minimization & 12-Month Retention */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <span className="text-lanka-gold font-mono">01.</span>
          <span>Data Minimization (PDPA Section 7) &amp; 12-Month Retention Limit (Sections 8–9)</span>
        </h2>
        <p className="text-slate-300 leading-relaxed text-xs sm:text-sm">
          E-Lanka collects only the minimum information required for each stage of civic participation. All individual records are permanently deleted or converted into aggregate anonymous statistics within a <strong className="text-white">maximum of 12 months</strong> after the relevant consultation or petition closes.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border border-slate-800 rounded-xl overflow-hidden">
            <thead className="bg-slate-800/80 text-slate-200">
              <tr>
                <th className="p-3">Activity</th>
                <th className="p-3">What We Collect</th>
                <th className="p-3">What We Do NOT Collect</th>
                <th className="p-3">Maximum Retention</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              <tr>
                <td className="p-3 font-semibold text-white">Step 1 Public Consultation (Jan 2027)</td>
                <td className="p-3">Age group bracket, district, area type (Urban/Rural/Estate), connectivity ratings, optional open-text suggestions</td>
                <td className="p-3 text-red-300">Personal names, NIC numbers, phone numbers, email OTPs, GPS coordinates</td>
                <td className="p-3 font-mono text-emerald-300">Max 12 months post-close (then deleted / aggregated)</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-white">Online Course (Separate CSLK LMS)</td>
                <td className="p-3">Self-declared age range gate on E-Lanka (course enrollment managed separately on www.cslk.org)</td>
                <td className="p-3 text-red-300">Identity documents (NICs) for age verification</td>
                <td className="p-3 font-mono text-emerald-300">Not stored by E-Lanka</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-white">Step 2 E-Petitions (Planned April 2027)</td>
                <td className="p-3">Under specialist privacy review prior to launch — designed for minimal personal data and zero NIC collection</td>
                <td className="p-3 text-red-300">No NIC numbers; signing paused until specialist review completes</td>
                <td className="p-3 font-mono text-emerald-300">Max 12 months post-close</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 2: Statutory Data Subject Rights */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <span className="text-lanka-gold font-mono">02.</span>
          <span>Your Statutory Rights Under PDPA No. 9 of 2022</span>
        </h2>

        <p className="text-xs text-slate-400 leading-relaxed">
          Under the 2025 PDPA Amendment Act and Extraordinary Gazette No. 2498/16, Part I (core processing principles) and Part III (organizational security, DPO, and breach reporting) take effect on January 1, 2027, while Part II (formal citizen rights, Sections 13–19) awaits a future ministerial gazette. <strong className="text-slate-200">CSLK voluntarily honors all Part II citizen rights below from Day 1.</strong>
        </p>

        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1">
            <h4 className="font-bold text-white text-xs sm:text-sm flex items-center justify-between">
              <span>Section 13 — Right of Access</span>
              <span className="text-[10px] text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">HONORED BY CSLK</span>
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Where any personal data is held, you may request access to your records via our Data Protection Officer email (<code className="text-emerald-300">help@cslk.org</code>) or <Link to="/profile" className="text-lanka-gold underline">My Citizen Dashboard</Link>.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1">
            <h4 className="font-bold text-white text-xs sm:text-sm flex items-center justify-between">
              <span>Section 14 — Right to Withdraw Consent</span>
              <span className="text-[10px] text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">HONORED BY CSLK</span>
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Participation is completely voluntary. You may withdraw consent at any time without penalty.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1">
            <h4 className="font-bold text-white text-xs sm:text-sm flex items-center justify-between">
              <span>Section 16 — Right to Erasure (&ldquo;Right to be Forgotten&rdquo;)</span>
              <span className="text-[10px] text-red-400 bg-red-950 px-2 py-0.5 rounded border border-red-800">AVAILABLE</span>
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              You may request deletion of any account or personal data held by CSLK via our dashboard or by emailing our Data Protection contact, leaving only non-identifiable aggregate totals.
            </p>
          </div>
        </div>
      </div>

      {/* Section 3: 72-Hour Data Breach Notification Procedure */}
      <div className="bg-slate-900 border border-amber-700/40 rounded-2xl p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <span className="text-amber-400 font-mono">03.</span>
          <span>72-Hour Data Breach Notification Procedure (PDPA Section 23)</span>
        </h2>
        <p className="text-slate-300 leading-relaxed text-xs sm:text-sm">
          In the event of a confirmed security incident or personal data breach, Community Solutions Lanka (CSLK) follows a strict <strong className="text-white">72-hour statutory notification protocol</strong>:
        </p>
        <ul className="space-y-2 text-xs text-slate-300 list-disc list-inside">
          <li><strong>Immediate Containment:</strong> Affected systems and credentials are isolated and investigated upon detection.</li>
          <li><strong>Statutory Reporting within 72 Hours:</strong> CSLK notifies both <strong className="text-white">Sri Lanka CERT|CC (<code className="text-amber-300">cert@cert.gov.lk</code>)</strong> and the <strong className="text-white">Data Protection Authority of Sri Lanka (DPA)</strong> in accordance with PDPA Section 23.</li>
          <li><strong>Citizen Notification:</strong> Where a breach poses a significant risk to participants, affected individuals are notified promptly with clear mitigation guidance.</li>
          <li><strong>Public Reporting Channel:</strong> Suspected platform vulnerabilities or incidents can be reported directly via our <Link to="/security" className="text-amber-400 underline">Security Incident Reporting page</Link> or <code className="text-amber-300">help@cslk.org</code>. <em>(For personal online harassment, OGBV, or social media scams, citizens should contact Sri Lanka CERT Hotline <strong>101</strong>, Women&apos;s Helpline <strong>1938</strong>, or Police Child &amp; Women Bureau <strong>109</strong> rather than emailing cert@cert.gov.lk.)</em></li>
        </ul>
      </div>

      {/* Section 4: Age-Specific Safeguards (Ages 15-17) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <span className="text-lanka-gold font-mono">04.</span>
          <span>Youth &amp; Minor Safeguards (Ages 15–17)</span>
        </h2>
        <p className="text-slate-300 leading-relaxed text-xs sm:text-sm">
          E-Lanka <strong className="text-white">never asks for an identity document (such as an NIC) to verify age</strong>. We ask only for a self-declared age range and enforce age-appropriate safeguards:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <h4 className="font-bold text-white text-xs sm:text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Online Course (Ages 15–17)</span>
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Participants aged <strong>15</strong> require mandatory parent/guardian consent before enrolling. Participants aged <strong>16–17</strong> are strongly encouraged to obtain guardian consent.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <h4 className="font-bold text-white text-xs sm:text-sm flex items-center gap-2">
              <Lock className="w-4 h-4 text-lanka-gold" />
              <span>Voicing Policy Opinions</span>
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Participants aged <strong>15–17</strong> share opinions exclusively through anonymous <strong>Facilitated Youth Groups</strong> (no personal names collected). Direct online platform opinion forms are restricted to ages <strong>18 and over</strong>.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <h4 className="font-bold text-white text-xs sm:text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-sky-400" />
              <span>Petition Accounts &amp; Public Profiles</span>
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Petition accounts and public profiles/photos are strictly <strong>not available to users under 18</strong>. For adults (18+), any public profile or multimedia feature requires explicit opt-in consent.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <h4 className="font-bold text-white text-xs sm:text-sm flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-red-400" />
              <span>Guardian Deletion Requests</span>
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Parents or legal guardians may request immediate erasure of any minor&apos;s data by contacting <code className="text-emerald-300 bg-slate-950 px-1 py-0.5 rounded">help@cslk.org</code>.
            </p>
          </div>
        </div>
      </div>

      {/* Section 5: Infrastructure, AI & Sub-Processor Transparency */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Globe2 className="w-5 h-5 text-sky-400" />
          <span>05. Infrastructure, AI Restrictions &amp; Cross-Border Transparency</span>
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          E-Lanka processes consultation text locally and does <strong className="text-white">not</strong> transmit citizen comments to Google Gemini or any external AI service without mandatory human moderator redaction review and explicit zero-data-retention safeguards. Any external AI provider and its hosting country will be disclosed here prior to activation.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border border-slate-800 rounded-xl overflow-hidden">
            <thead className="bg-slate-800/80 text-slate-200">
              <tr>
                <th className="p-2.5">Service Provider</th>
                <th className="p-2.5">Role</th>
                <th className="p-2.5">Hosting Region / Country</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              <tr>
                <td className="p-2.5 font-semibold text-white">Supabase (PostgreSQL)</td>
                <td className="p-2.5">Database hosting &amp; automated backups</td>
                <td className="p-2.5">Singapore (ap-southeast-1)</td>
              </tr>
              <tr>
                <td className="p-2.5 font-semibold text-white">Web Frontend Hosting (Cloudflare / Vercel)</td>
                <td className="p-2.5">Static PWA content delivery</td>
                <td className="p-2.5">Global Edge CDN</td>
              </tr>
              <tr>
                <td className="p-2.5 font-semibold text-white">Local NLP / Human Moderation</td>
                <td className="p-2.5">PII redaction &amp; thematic consultation synthesis</td>
                <td className="p-2.5">CSLK Managed Servers (Zero external citizen LLM transfer)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 6: Contact & DPO */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-white space-y-3">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Mail className="w-4 h-4 text-lanka-gold" />
          <span>06. Data Protection Contact &amp; Institutional Address</span>
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          For personal data inquiries, erasure requests, or PDPA compliance questions, please contact:
        </p>
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs space-y-1.5">
          <div>Data Controller: <strong>Community Solutions Lanka (CSLK)</strong> (Reg. No: <strong>හෝමා/ආයතන/07/03/ස.ලි/2026/1</strong>)</div>
          <div>Address: <strong>No. 164/3, Panaluwa, Watareka, Padukka, Colombo District, Sri Lanka</strong></div>
          <div>Data Protection Officer (CSLK) &amp; Security Email: <strong className="text-emerald-400">help@cslk.org</strong> (General: <strong>info@cslk.org</strong>)</div>
          <div>Public Helpline / WhatsApp: <strong className="text-lanka-gold">+94 76 645 9441</strong></div>
          <div>Institutional Breach Reporting Authorities: <strong>Sri Lanka CERT (cert@cert.gov.lk) &amp; Data Protection Authority of Sri Lanka (DPA)</strong></div>
        </div>
      </div>
    </div>
  );
};
