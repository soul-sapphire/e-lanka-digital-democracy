import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ExternalLink,
  Award,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Globe2,
  ArrowRight,
  Lock
} from 'lucide-react';

export const LMSAcademyView: React.FC = () => {
  const { t, i18n } = useTranslation();

  // Age-Range Gate for Online Course (Never asks for NIC or ID documents)
  const [selectedAgeRange, setSelectedAgeRange] = useState<'AGE_15' | 'AGE_16_17' | 'AGE_18_PLUS' | null>(null);
  const [guardianConsentConfirmed, setGuardianConsentConfirmed] = useState(false);

  const officialCourse = {
    id: 'LMS-CSLK-DDR',
    title: 'Digital Democracy and Rights',
    subtitle: 'A free, 3-hour, self-paced trilingual online course (Sinhala, Tamil, English) with an automated e-certificate. Youth learn civic literacy, digital safety under Sri Lankan law, and how to participate safely in public policy.',
    category: 'Official CSLK Online Course',
    duration: 'Free • 3 Hours • Self-Paced • Sinhala / தமிழ் / English • Automated E-Certificate',
    level: 'Sri Lankan Youth & Citizens (Ages 15+)',
    // Kept completely separate from E-Lanka core app — linked via standard external web link only (no webhook auto-promotion)
    url: 'https://www.cslk.org',
    modules: [
      {
        number: '01',
        title: 'Module 1: Digital Democracy and Civic Literacy',
        topics: [
          'Evolution of democracy, Sri Lanka’s democratic heritage (Gamsabhawa, 1931 franchise), and civic space',
          '5-stage policy-making cycle and international civic-tech models (vTaiwan, Decidim, Change.org)',
          'Sri Lanka’s digital divide, telecom taxes, and inclusive mobile-first civic tech'
        ]
      },
      {
        number: '02',
        title: 'Module 2: Digital Safety, Privacy, and Sri Lanka’s Legal Framework',
        topics: [
          'Sri Lanka PDPA (No. 9 of 2022 / 2025 Amendment) and Online Safety Act (OSA 2024) awareness',
          'Surveillance, PII, digital footprints, data minimization, and honest platform transparency',
          'Cyber hygiene, OGBV helplines (1938/109/101), strong passphrases, offline TOTP 2FA, and phishing defense'
        ]
      },
      {
        number: '03',
        title: 'Module 3: Practical Use of the E-Lanka Platform and Policy Advocacy',
        topics: [
          'Offline-first PWA technology, AES-256-GCM encryption, blind indexing, and privacy boundaries',
          'Drafting safe, non-partisan e-petitions, live counters, zero-cost sharing, and closing the feedback loop',
          'E-consultations, AI semantic clustering with mandatory Human-in-the-Loop review, and policy drafting'
        ]
      }
    ]
  };

  const canOpenCourse =
    selectedAgeRange === 'AGE_18_PLUS' ||
    selectedAgeRange === 'AGE_16_17' ||
    (selectedAgeRange === 'AGE_15' && guardianConsentConfirmed);

  return (
    <div className="space-y-8 pb-16 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-10 text-white space-y-3 shadow-xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lanka-gold/15 border border-lanka-gold/30 text-xs font-semibold text-lanka-gold">
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span>{t('academy.badge')}</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
          {t('academy.title')}
        </h1>
        <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
          {officialCourse.subtitle} Hosted independently by <strong className="text-white">Community Solutions Lanka (CSLK)</strong>.
        </p>
        {i18n.language !== 'en' && (
          <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-700/50 text-amber-200 text-xs leading-relaxed">
            {t('pages.translationReviewNotice')}
          </div>
        )}
      </div>

      {/* Featured Single Official Course Card */}
      <div className="bg-slate-900 border border-lanka-gold/40 rounded-2xl p-6 sm:p-8 text-white space-y-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-lanka-gold/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono text-lanka-gold font-bold px-2.5 py-1 rounded bg-lanka-gold/10 border border-lanka-gold/30">
                OFFICIAL COURSE
              </span>
              <span className="text-emerald-400 font-semibold px-2.5 py-1 rounded bg-emerald-950/70 border border-emerald-800 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Free &amp; Open Access
              </span>
              <span className="text-slate-300 flex items-center gap-1">
                <Globe2 className="w-3.5 h-3.5 text-lanka-gold" /> Trilingual: සිංහල • தமிழ் • English
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {officialCourse.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {officialCourse.duration}
            </p>
          </div>
        </div>

        {/* Age-Range Safeguard Enrollment Gate (Ages 15 / 16-17 / 18+ — Zero ID Documents) */}
        <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-700/80 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>{t('academy.ageStepTitle')}</span>
            </div>
            <span className="text-[11px] text-slate-400">{t('academy.noNicRequired')}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setSelectedAgeRange('AGE_15');
                setGuardianConsentConfirmed(false);
              }}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                selectedAgeRange === 'AGE_15'
                  ? 'bg-amber-500/15 border-amber-400 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              <div className="font-bold text-sm">Age 15</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Guardian consent mandatory</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedAgeRange('AGE_16_17');
                setGuardianConsentConfirmed(false);
              }}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                selectedAgeRange === 'AGE_16_17'
                  ? 'bg-sky-500/15 border-sky-400 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              <div className="font-bold text-sm">Ages 16–17</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Guardian consent recommended</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedAgeRange('AGE_18_PLUS');
                setGuardianConsentConfirmed(false);
              }}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                selectedAgeRange === 'AGE_18_PLUS'
                  ? 'bg-emerald-500/15 border-emerald-400 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              <div className="font-bold text-sm">Age 18 &amp; Over</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Direct enrollment</div>
            </button>
          </div>

          {selectedAgeRange === 'AGE_15' && (
            <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-950/40 border border-amber-600/50 text-xs text-amber-100 cursor-pointer">
              <input
                type="checkbox"
                checked={guardianConsentConfirmed}
                onChange={(e) => setGuardianConsentConfirmed(e.target.checked)}
                className="mt-0.5 rounded border-amber-500 text-amber-500 focus:ring-amber-400"
              />
              <span>
                <strong>Mandatory Guardian Consent (Age 15):</strong> I confirm that my parent or legal guardian has reviewed this free educational course and given consent for me to participate.
              </span>
            </label>
          )}

          {selectedAgeRange === 'AGE_16_17' && (
            <div className="p-3 rounded-xl bg-sky-950/40 border border-sky-700/50 text-xs text-sky-200 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <span>
                <strong>Guardian Consent Recommended (Ages 16–17):</strong> We encourage letting a parent or guardian know you are taking this free CSLK civic literacy course.
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-slate-400">
              Course link opens externally on the separate CSLK WordPress LifterLMS portal (official course URL finalizing for January 2027).
            </span>
            {canOpenCourse ? (
              <a
                href={officialCourse.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-lanka-gold hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-lg shrink-0"
              >
                <span>{t('academy.openCourseBtn')}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-400 font-bold text-xs uppercase tracking-wider cursor-not-allowed shrink-0"
              >
                <Lock className="w-4 h-4" />
                <span>{selectedAgeRange === 'AGE_15' ? t('academy.confirmGuardianPrompt') : t('academy.selectAgePrompt')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Course Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center gap-3">
            <Clock className="w-5 h-5 text-lanka-gold shrink-0" />
            <div>
              <div className="font-bold text-white">3 Hours • Self-Paced</div>
              <div className="text-slate-400 text-[11px]">3 structured trilingual modules</div>
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center gap-3">
            <Award className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <div className="font-bold text-white">Automated E-Certificate</div>
              <div className="text-slate-400 text-[11px]">Issued upon course completion</div>
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <div className="font-bold text-white">PDPA 2022 &amp; OSA Awareness</div>
              <div className="text-slate-400 text-[11px]">Digital safety &amp; civic literacy</div>
            </div>
          </div>
        </div>

        {/* Youth Champions Highlight Box — Manual Vetting & Selection */}
        <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-950/60 via-slate-900 to-amber-950/60 border border-amber-600/50 shadow-lg space-y-3">
          <div className="flex items-center gap-2 text-lanka-gold font-bold text-sm">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            <span>Special Opportunity: CSLK Youth Champions Selection (Top 10)</span>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">
            <strong>Community Solutions Lanka (CSLK)</strong> will <strong>manually review and select a diverse cohort of 10 Youth Champions</strong> ensuring balanced regional, gender, rural/estate, minority, and disability representation across Sri Lanka. Selected Youth Champions complete a <strong>Hybrid Leadership Training Program</strong> (combining online workshops and an in-person training bootcamp) and uphold strict community privacy protocols. <em>(No automatic account promotion — all selections are vetted directly by CSLK.)</em>
          </p>
          <div className="pt-1">
            <Link
              to="/collector"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-lanka-gold/20 hover:bg-lanka-gold/30 border border-lanka-gold/50 text-lanka-gold hover:text-white font-bold text-xs uppercase tracking-wider transition-all"
            >
              <span>{t('academy.launchFieldBtn')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* The 3 Core Modules */}
        <div className="space-y-3">
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
            {t('academy.curriculumHeading')}
          </span>

          <div className="space-y-3">
            {officialCourse.modules.map((m) => (
              <div
                key={m.number}
                className="p-4 sm:p-5 rounded-xl bg-slate-800/50 border border-slate-700/60 hover:border-slate-600 transition space-y-2.5"
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-lanka-maroon border border-lanka-gold/40 text-lanka-gold font-black text-xs flex items-center justify-center shrink-0">
                    {m.number}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    {m.title}
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pl-10 text-xs text-slate-300">
                  {m.topics.map((topic, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{topic}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Note */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Users className="w-4 h-4 text-emerald-400" />
            <span>Open to Sri Lankan youth, students, and community advocates across all 25 districts.</span>
          </div>
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-lanka-gold hover:text-amber-300 font-bold text-xs uppercase tracking-wider transition"
          >
            <span>{t('academy.exploreConsultationBtn')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
