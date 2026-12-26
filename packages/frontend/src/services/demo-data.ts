/**
 * E-Lanka Digital Democracy Platform — Community Solutions Lanka (CSLK)
 * Official Step 1 Policy Consultation, Survey & April 2027 Petition Data Store
 *
 * Per CSLK Client Data Intake Form (13 Dec 2026):
 * - Policy Consultation #1: National Digital Accessibility, Rural Connectivity, and Mobile Data Affordability (Anonymous Mode)
 * - E-Petition #1: Draft Placeholder for April 2027 (Signing paused pending Step 2 privacy review)
 * - Human Review Rule: Do not publish unreviewed auto-translated Sinhala/Tamil policy, survey, or legal copy.
 */

import {
  PolicyConsultation,
  PolicyLifecycleStage,
  EPetition,
  SurveyDefinition,
  SurveyQuestion,
  ZeroPIIPublicAggregate
} from '@e-lanka/shared';

const LOCAL_STORAGE_POLICIES = 'elanka_cslk_policies_v2';
const LOCAL_STORAGE_PETITIONS = 'elanka_cslk_petitions_v2';

const SRI_LANKAN_DISTRICT_OPTIONS = [
  'Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya',
  'Galle', 'Matara', 'Hambantota', 'Jaffna', 'Kilinochchi', 'Mannar',
  'Vavuniya', 'Mullaitivu', 'Batticaloa', 'Ampara', 'Trincomalee',
  'Kurunegala', 'Puttalam', 'Anuradhapura', 'Polonnaruwa', 'Badulla',
  'Monaragala', 'Ratnapura', 'Kegalle'
].map((district, idx) => ({
  id: `dist_${idx + 1}`,
  value: district.toUpperCase().replace(/\s+/g, '_'),
  label: { en: district, si: district, ta: district }
}));

export const INITIAL_DEMO_POLICIES: PolicyConsultation[] = [
  {
    id: 'b0000000-0000-0000-0000-000000000001',
    code: 'EL-POL-2027-001',
    headline: {
      en: 'Fair, Fast & Affordable Internet for Every Sri Lankan Youth!',
      si: 'Fair, Fast & Affordable Internet for Every Sri Lankan Youth! (සිංහල පරිවර්තනය සමාලෝචනය වෙමින් පවතී)',
      ta: 'Fair, Fast & Affordable Internet for Every Sri Lankan Youth! (தமிழ் மொழிபெயர்ப்பு மதிப்பாய்வில் உள்ளது)'
    },
    title: {
      en: 'Public Consultation on National Digital Accessibility, Rural Connectivity, and Mobile Data Affordability',
      si: 'Public Consultation on National Digital Accessibility, Rural Connectivity, and Mobile Data Affordability',
      ta: 'Public Consultation on National Digital Accessibility, Rural Connectivity, and Mobile Data Affordability'
    },
    summary: {
      en: 'High mobile data costs and weak rural connectivity prevent thousands of Sri Lankan youth from accessing online education, work, and civic participation. This anonymous public consultation collects real citizen experiences across all districts to build an evidence-based policy report for national authorities.',
      si: 'High mobile data costs and weak rural connectivity prevent thousands of Sri Lankan youth from accessing online education, work, and civic participation. This anonymous public consultation collects real citizen experiences across all districts to build an evidence-based policy report for national authorities.',
      ta: 'High mobile data costs and weak rural connectivity prevent thousands of Sri Lankan youth from accessing online education, work, and civic participation. This anonymous public consultation collects real citizen experiences across all districts to build an evidence-based policy report for national authorities.'
    },
    fullDescription: {
      en: 'Access to affordable and reliable internet is essential for education, employment, and democratic participation in Sri Lanka. However, young people—especially in rural areas, estate communities, young women, and persons with disabilities—continue to face poor 3G/4G coverage, high mobile data charges, and limited digital access. Community Solutions Lanka (CSLK) is conducting this anonymous trilingual consultation to document real connectivity challenges, gather practical community solutions, and submit structured, evidence-based policy recommendations to relevant national institutions, including TRCSL, the Parliament of Sri Lanka, and the Presidential Secretariat. No personal names or identity documents are required to participate.',
      si: 'Access to affordable and reliable internet is essential for education, employment, and democratic participation in Sri Lanka. However, young people—especially in rural areas, estate communities, young women, and persons with disabilities—continue to face poor 3G/4G coverage, high mobile data charges, and limited digital access. Community Solutions Lanka (CSLK) is conducting this anonymous trilingual consultation to document real connectivity challenges, gather practical community solutions, and submit structured, evidence-based policy recommendations to relevant national institutions, including TRCSL, the Parliament of Sri Lanka, and the Presidential Secretariat. No personal names or identity documents are required to participate.',
      ta: 'Access to affordable and reliable internet is essential for education, employment, and democratic participation in Sri Lanka. However, young people—especially in rural areas, estate communities, young women, and persons with disabilities—continue to face poor 3G/4G coverage, high mobile data charges, and limited digital access. Community Solutions Lanka (CSLK) is conducting this anonymous trilingual consultation to document real connectivity challenges, gather practical community solutions, and submit structured, evidence-based policy recommendations to relevant national institutions, including TRCSL, the Parliament of Sri Lanka, and the Presidential Secretariat. No personal names or identity documents are required to participate.'
    },
    category: 'DIGITAL_RIGHTS',
    stage: PolicyLifecycleStage.STAGE_3_ACTIVE_CONSULTATION,
    targetMinistry: 'Telecommunications Regulatory Commission of Sri Lanka (TRCSL) & Ministry of Digital Economy',
    authorAgency: 'Community Solutions Lanka (CSLK)',
    submissionCount: 0,
    publishedAt: '2027-01-01T00:00:00Z',
    deadlineAt: '2027-01-31T23:59:59Z',
    approvedAt: '2026-12-13T00:00:00Z',
    moderatorPanelNotes: 'Pending final CSLK Expert Advisory Panel review and legal check prior to January 2027 public launch. Anonymous mode active — no personal names, NICs, or OTP verification required.',
    createdAt: '2026-12-13T00:00:00Z',
    updatedAt: '2026-12-26T00:00:00Z',
    isPubliclyVisible: true,
    lmsCourseRef: {
      courseId: 'LMS-CSLK-DDR',
      courseTitle: {
        en: 'Digital Democracy and Rights',
        si: 'Digital Democracy and Rights',
        ta: 'Digital Democracy and Rights'
      },
      url: 'https://www.cslk.org'
    }
  }
];

export const INITIAL_DEMO_PETITIONS: EPetition[] = [
  {
    id: 'e0000000-0000-0000-0000-000000000001',
    code: 'PET-2027-001',
    headline: {
      en: 'Make Internet Affordable and Accessible for All Sri Lankan Youth!',
      si: 'Make Internet Affordable and Accessible for All Sri Lankan Youth! (සිංහල පරිවර්තනය සමාලෝචනය වෙමින් පවතී)',
      ta: 'Make Internet Affordable and Accessible for All Sri Lankan Youth! (தமிழ் மொழிபெயர்ப்பு மதிப்பாய்வில் உள்ளது)'
    },
    title: {
      en: 'Citizen Petition for National Digital Accessibility Standards and Affordable Youth Internet Packages',
      si: 'Citizen Petition for National Digital Accessibility Standards and Affordable Youth Internet Packages',
      ta: 'Citizen Petition for National Digital Accessibility Standards and Affordable Youth Internet Packages'
    },
    objectiveStatement: {
      en: 'We call on the relevant national authorities to introduce affordable student and youth mobile data packages, expand reliable 4G broadband coverage to underserved rural and estate areas, and establish transparent public consultation mechanisms for digital policy decisions within 12 months.',
      si: 'We call on the relevant national authorities to introduce affordable student and youth mobile data packages, expand reliable 4G broadband coverage to underserved rural and estate areas, and establish transparent public consultation mechanisms for digital policy decisions within 12 months.',
      ta: 'We call on the relevant national authorities to introduce affordable student and youth mobile data packages, expand reliable 4G broadband coverage to underserved rural and estate areas, and establish transparent public consultation mechanisms for digital policy decisions within 12 months.'
    },
    targetAuthority: 'Parliament of Sri Lanka, Presidential Secretariat, and Telecommunications Regulatory Commission of Sri Lanka (TRCSL)',
    category: 'DIGITAL_RIGHTS',
    requiredSignatures: 10000,
    currentSignatures: 0,
    status: 'DRAFT',
    deadline: '2027-05-31T23:59:59Z',
    createdAt: '2026-12-13T00:00:00Z',
    updatedAt: '2026-12-26T00:00:00Z'
  }
];

export const DEMO_SURVEY_DEFINITION: SurveyDefinition = {
  id: 's0000000-0000-0000-0000-000000000001',
  policyId: 'b0000000-0000-0000-0000-000000000001',
  title: {
    en: 'Public Consultation: National Digital Accessibility, Rural Connectivity & Mobile Data Affordability',
    si: 'Public Consultation: National Digital Accessibility, Rural Connectivity & Mobile Data Affordability',
    ta: 'Public Consultation: National Digital Accessibility, Rural Connectivity & Mobile Data Affordability'
  },
  instructions: {
    en: 'This consultation is 100% anonymous. No personal names, NIC numbers, phone numbers, or OTP verification are required. Data is retained for a maximum of 12 months after consultation closure under Sri Lanka PDPA No. 9 of 2022.',
    si: 'This consultation is 100% anonymous. No personal names, NIC numbers, phone numbers, or OTP verification are required. Data is retained for a maximum of 12 months after consultation closure under Sri Lanka PDPA No. 9 of 2022.',
    ta: 'This consultation is 100% anonymous. No personal names, NIC numbers, phone numbers, or OTP verification are required. Data is retained for a maximum of 12 months after consultation closure under Sri Lanka PDPA No. 9 of 2022.'
  },
  estimatedMinutes: 3,
  questions: [],
  isActive: true
};

export const DEMO_SURVEY_QUESTIONS: SurveyQuestion[] = [
  {
    id: 'q001',
    surveyId: 's0000000-0000-0000-0000-000000000001',
    orderIndex: 1,
    type: 'SINGLE_CHOICE',
    prompt: {
      en: 'What is your age group?',
      si: 'What is your age group?',
      ta: 'What is your age group?'
    },
    isRequired: true,
    options: [
      { id: 'age_18_24', value: '18-24', label: { en: '18–24', si: '18–24', ta: '18–24' } },
      { id: 'age_25_30', value: '25-30', label: { en: '25–30', si: '25–30', ta: '25–30' } },
      { id: 'age_31_35', value: '31-35', label: { en: '31–35', si: '31–35', ta: '31–35' } },
      { id: 'age_over_35', value: 'OVER_35', label: { en: 'Over 35', si: 'Over 35', ta: 'Over 35' } }
    ]
  },
  {
    id: 'q002',
    surveyId: 's0000000-0000-0000-0000-000000000001',
    orderIndex: 2,
    type: 'SINGLE_CHOICE',
    prompt: {
      en: 'Which district do you live in?',
      si: 'Which district do you live in?',
      ta: 'Which district do you live in?'
    },
    isRequired: true,
    options: SRI_LANKAN_DISTRICT_OPTIONS
  },
  {
    id: 'q002b',
    surveyId: 's0000000-0000-0000-0000-000000000001',
    orderIndex: 3,
    type: 'SINGLE_CHOICE',
    prompt: {
      en: 'Which area type do you live in?',
      si: 'Which area type do you live in?',
      ta: 'Which area type do you live in?'
    },
    isRequired: true,
    options: [
      { id: 'area_urban', value: 'URBAN', label: { en: 'Urban', si: 'Urban', ta: 'Urban' } },
      { id: 'area_rural', value: 'RURAL', label: { en: 'Rural', si: 'Rural', ta: 'Rural' } },
      { id: 'area_estate', value: 'ESTATE', label: { en: 'Estate', si: 'Estate', ta: 'Estate' } }
    ]
  },
  {
    id: 'q003',
    surveyId: 's0000000-0000-0000-0000-000000000001',
    orderIndex: 4,
    type: 'RATING_SCALE',
    prompt: {
      en: 'How reliable is mobile internet connectivity in your area for education or work?',
      si: 'How reliable is mobile internet connectivity in your area for education or work?',
      ta: 'How reliable is mobile internet connectivity in your area for education or work?'
    },
    isRequired: true,
    minRating: 1,
    maxRating: 5,
    minRatingLabel: { en: '1 - Very poor', si: '1 - Very poor', ta: '1 - Very poor' },
    maxRatingLabel: { en: '5 - Very reliable', si: '5 - Very reliable', ta: '5 - Very reliable' }
  },
  {
    id: 'q004',
    surveyId: 's0000000-0000-0000-0000-000000000001',
    orderIndex: 5,
    type: 'SINGLE_CHOICE',
    prompt: {
      en: 'What is your biggest barrier to accessing the internet?',
      si: 'What is your biggest barrier to accessing the internet?',
      ta: 'What is your biggest barrier to accessing the internet?'
    },
    isRequired: true,
    options: [
      { id: 'bar_cost', value: 'HIGH_DATA_COST', label: { en: 'High data cost', si: 'High data cost', ta: 'High data cost' } },
      { id: 'bar_signal', value: 'WEAK_NETWORK_SIGNAL', label: { en: 'Weak network signal', si: 'Weak network signal', ta: 'Weak network signal' } },
      { id: 'bar_device', value: 'DEVICE_COST', label: { en: 'Device cost', si: 'Device cost', ta: 'Device cost' } },
      { id: 'bar_lang', value: 'LANGUAGE_BARRIERS', label: { en: 'Language barriers', si: 'Language barriers', ta: 'Language barriers' } },
      { id: 'bar_safety', value: 'ONLINE_SAFETY_CONCERNS', label: { en: 'Online safety concerns', si: 'Online safety concerns', ta: 'Online safety concerns' } }
    ]
  },
  {
    id: 'q005',
    surveyId: 's0000000-0000-0000-0000-000000000001',
    orderIndex: 6,
    type: 'OPEN_TEXT',
    prompt: {
      en: 'What one practical change should authorities make to improve affordable internet access in your community?',
      si: 'What one practical change should authorities make to improve affordable internet access in your community?',
      ta: 'What one practical change should authorities make to improve affordable internet access in your community?'
    },
    isRequired: false,
    maxCharacters: 1000
  }
];

export const DEMO_PUBLIC_AGGREGATE: ZeroPIIPublicAggregate = {
  policyId: 'b0000000-0000-0000-0000-000000000001',
  code: 'EL-POL-2027-001',
  totalSubmissions: 0,
  sentimentDistribution: {
    positive: 0,
    neutral: 0,
    negative: 0
  },
  thematicClusters: [],
  questionSummaries: [],
  generatedAt: '2026-12-26T00:00:00Z',
  syncHash: 'pending_first_consultation_submissions'
};

// Client Storage Helpers
export function getClientDemoPolicies(includeUnpublished: boolean = false): PolicyConsultation[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_POLICIES);
    let list: PolicyConsultation[] = raw ? JSON.parse(raw) : [...INITIAL_DEMO_POLICIES];
    INITIAL_DEMO_POLICIES.forEach(initP => {
      if (!list.some(p => p.id === initP.id)) {
        list.push(initP);
      }
    });
    if (includeUnpublished) return list;
    return list.filter(p => p.isPubliclyVisible && p.stage !== PolicyLifecycleStage.STAGE_1_PENDING_REVIEW);
  } catch {
    if (includeUnpublished) return INITIAL_DEMO_POLICIES;
    return INITIAL_DEMO_POLICIES.filter(p => p.isPubliclyVisible && p.stage !== PolicyLifecycleStage.STAGE_1_PENDING_REVIEW);
  }
}

export function saveClientDemoPolicies(policies: PolicyConsultation[]): void {
  localStorage.setItem(LOCAL_STORAGE_POLICIES, JSON.stringify(policies));
}

export function getClientDemoPetitions(): EPetition[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_PETITIONS);
    return raw ? JSON.parse(raw) : INITIAL_DEMO_PETITIONS;
  } catch {
    return INITIAL_DEMO_PETITIONS;
  }
}

export function saveClientDemoPetitions(petitions: EPetition[]): void {
  localStorage.setItem(LOCAL_STORAGE_PETITIONS, JSON.stringify(petitions));
}
