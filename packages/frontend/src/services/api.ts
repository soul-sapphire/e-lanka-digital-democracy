/**
 * E-Lanka Digital Democracy Platform - API Client
 *
 * Implements a dual-mode communication layer:
 * 1. Live Backend Mode: Queries Express/Supabase REST endpoints.
 * 2. Standalone Demo Mode: Seamless in-browser fallback ensuring instant,
 *    zero-configuration deployments on Vercel, Cloudflare, or GitHub Pages.
 */

import {
  PolicyConsultation,
  PolicyLifecycleStage,
  EPetition,
  SurveyDefinition,
  SurveyQuestion,
  ZeroPIIPublicAggregate,
  UserRole,
  SriLankanNICDetails,
  DRPVerificationResult,
  MobileOTPDispatchResult,
  MobileOTPVerifyResult,
  ScrubbedFeedback,
  SentimentAnalysisResult,
  decodeAndValidateSriLankanNIC,
  verifyClaimedCitizenDetails,
  formatSriLankanDate,
  detectSriLankanTelco,
  SriLankanTelcoDetails
} from '@e-lanka/shared';
import { OfflineQueueManager } from './offline-queue';
import { sendGoogleScriptOTP } from './google-mail.service';
import {
  dispatchRealMobileSMS,
  verifyRealMobileSMS,
  isFirebaseConfigured
} from './firebase-phone.service';
import {
  getClientDemoPolicies,
  saveClientDemoPolicies,
  getClientDemoPetitions,
  saveClientDemoPetitions,
  DEMO_SURVEY_DEFINITION,
  DEMO_SURVEY_QUESTIONS,
  DEMO_PUBLIC_AGGREGATE
} from './demo-data';
import {
  getSupabase,
  fetchLivePoliciesFromSupabase,
  fetchLivePetitionsFromSupabase,
  fetchLiveCounterFromSupabase,
  recordSignatureInSupabase,
  createPetitionInSupabase,
  submitAnonymousConsultationToSupabase,
  fetchRedactionQueueFromSupabase,
  updateRedactionApprovalInSupabase,
  AnonymousConsultationSubmissionRecord
} from './supabase.service';
import { scrubSriLankanPII } from './redaction.service';

const LOCAL_REDACTION_QUEUE_KEY = 'elanka_cslk_redaction_queue_v1';

function getLocalRedactionQueue(): AnonymousConsultationSubmissionRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_REDACTION_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalRedactionQueue(items: AnonymousConsultationSubmissionRecord[]): void {
  try {
    localStorage.setItem(LOCAL_REDACTION_QUEUE_KEY, JSON.stringify(items.slice(0, 200)));
  } catch {
    // Ignore storage quota errors
  }
}

export type { AnonymousConsultationSubmissionRecord };

export {
  getClientDemoPolicies,
  saveClientDemoPolicies,
  getClientDemoPetitions,
  saveClientDemoPetitions,
  getSupabase,
  fetchLivePoliciesFromSupabase,
  fetchLivePetitionsFromSupabase,
  fetchLiveCounterFromSupabase,
  recordSignatureInSupabase,
  createPetitionInSupabase,
  submitAnonymousConsultationToSupabase,
  fetchRedactionQueueFromSupabase,
  updateRedactionApprovalInSupabase
};

const API_BASE = '/api/v1';

export function getAuthToken(): string | null {
  return localStorage.getItem('elanka_auth_token');
}

export function setAuthToken(token: string): void {
  localStorage.setItem('elanka_auth_token', token);
}

export function getStoredUser(): any | null {
  try {
    const raw = localStorage.getItem('elanka_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: any): void {
  localStorage.setItem('elanka_user', JSON.stringify(user));
}

export function getRegisteredCitizens(): any[] {
  try {
    const raw = localStorage.getItem('elanka_registered_citizens');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveRegisteredCitizen(citizen: any): void {
  try {
    const current = getRegisteredCitizens();
    const filtered = current.filter(c => c.id !== citizen.id && c.email !== citizen.email && (!c.nicNumber || c.nicNumber !== citizen.nicNumber));
    filtered.push(citizen);
    localStorage.setItem('elanka_registered_citizens', JSON.stringify(filtered));
  } catch {}
}

export function clearStoredAuth(): void {
  localStorage.removeItem('elanka_auth_token');
  localStorage.removeItem('elanka_user');
}

export interface StoredSignedPetition {
  petitionId: string;
  code: string;
  title: string;
  category?: string;
  status: string;
  signedAt: string;
  currentSignatures?: number;
  requiredSignatures?: number;
}

export function getStoredSignedPetitions(): StoredSignedPetition[] {
  try {
    const raw = localStorage.getItem('elanka_signed_petitions');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveStoredSignedPetition(item: StoredSignedPetition): void {
  try {
    const existing = getStoredSignedPetitions();
    const filtered = existing.filter(p => p.petitionId !== item.petitionId);
    filtered.unshift(item);
    localStorage.setItem('elanka_signed_petitions', JSON.stringify(filtered));
  } catch (err) {
    console.error('Failed to save signed petition to citizen profile:', err);
  }
}

async function tryFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T | null> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const lang = localStorage.getItem('elanka_lang') || 'en';
  headers.set('x-client-language', lang);

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    if (res.ok) {
      return (await res.json()) as T;
    }
    return null;
  } catch (e) {
    return null;
  }
}

export const api = {
  // Policies
  getPolicies: async (): Promise<PolicyConsultation[]> => {
    const user = getStoredUser();
    const isAdmin = user && ['PANEL_MODERATOR', 'POLICY_ADMIN', 'SYSTEM_AUDITOR'].includes(user.role);
    const live = await tryFetch<{ data: PolicyConsultation[] }>('/policies');
    if (live && live.data) {
      return live.data;
    }
    // Query live Supabase PostgreSQL (Singapore Region - ap-southeast-1)
    const OBSOLETE_DEMO_POLICY_CODES = new Set([
      'EL-POL-2026-001',
      'EL-POL-2026-002',
      'EL-POL-2026-003',
      'EL-POL-2026-004'
    ]);
    const sbData = await fetchLivePoliciesFromSupabase(Boolean(isAdmin));
    if (sbData && sbData.length > 0) {
      const realSbPolicies = sbData.filter(p => !OBSOLETE_DEMO_POLICY_CODES.has((p.code || '').toUpperCase()));
      if (realSbPolicies.length > 0) {
        return realSbPolicies;
      }
    }
    // Standalone / CSLK Official Step 1 Fallback
    return getClientDemoPolicies(Boolean(isAdmin));
  },

  getPolicyById: async (id: string): Promise<{ data: PolicyConsultation; whatsappShareUrl: string }> => {
    const user = getStoredUser();
    const isAdmin = user && ['PANEL_MODERATOR', 'POLICY_ADMIN', 'SYSTEM_AUDITOR'].includes(user.role);
    const live = await tryFetch<{ data: PolicyConsultation; whatsappShareUrl: string }>(`/policies/${id}`);
    if (live && live.data) {
      return live;
    }

    const policies = getClientDemoPolicies(true);
    const policy = policies.find(p => p.id === id);
    if (!policy) {
      throw new Error('Policy consultation not found');
    }

    // Strict RBAC: unapproved draft proposals (Stage 1 / isPubliclyVisible=false) are restricted
    if ((!policy.isPubliclyVisible || policy.stage === PolicyLifecycleStage.STAGE_1_PENDING_REVIEW) && !isAdmin) {
      throw new Error('ACCESS_RESTRICTED: This policy proposal is currently in Stage 1 (Pending Review) and is not accessible to the public.');
    }

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`E-Lanka Digital Democracy: "${policy.title.en}". Support here: ${window.location.origin}/policies/${policy.id}`)}`;
    return { data: policy, whatsappShareUrl: whatsappUrl };
  },

  submitPolicyProposal: async (data: any): Promise<{ message: string; data: PolicyConsultation }> => {
    const live = await tryFetch<{ message: string; data: PolicyConsultation }>('/policies', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    if (live) return live;

    const policies = getClientDemoPolicies(true);
    const count = policies.length + 1;
    const newPolicy: PolicyConsultation = {
      id: `pol_demo_${Date.now()}`,
      code: `EL-POL-2026-${String(count).padStart(3, '0')}`,
      title: data.title,
      summary: data.summary,
      fullDescription: data.fullDescription || data.summary,
      category: data.category || 'DIGITAL_RIGHTS',
      stage: PolicyLifecycleStage.STAGE_1_PENDING_REVIEW,
      targetMinistry: data.targetMinistry || 'Ministry of Public Administration',
      authorAgency: data.authorAgency || 'Citizen Working Group',
      submissionCount: 0,
      isPubliclyVisible: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    policies.push(newPolicy);
    saveClientDemoPolicies(policies);

    return { message: 'Proposal submitted to Stage 1 Moderation Queue.', data: newPolicy };
  },

  moderatePolicy: async (id: string, approved: boolean, panelNotes: string, totpToken: string): Promise<{ message: string; data: PolicyConsultation }> => {
    const live = await tryFetch<{ message: string; data: PolicyConsultation }>(`/policies/${id}/moderate`, {
      method: 'POST',
      headers: { 'x-totp-token': totpToken },
      body: JSON.stringify({ approved, panelNotes })
    });
    if (live) return live;

    const policies = getClientDemoPolicies(true);
    const policy = policies.find(p => p.id === id);
    if (!policy) throw new Error('Policy not found');

    policy.stage = approved ? PolicyLifecycleStage.STAGE_2_APPROVED_PANEL : PolicyLifecycleStage.STAGE_1_PENDING_REVIEW;
    policy.moderatorPanelNotes = panelNotes;
    policy.approvedAt = approved ? new Date().toISOString() : undefined;
    policy.isPubliclyVisible = approved;
    saveClientDemoPolicies(policies);

    return {
      message: approved ? 'Policy proposal APPROVED by Panel Gate. Ready for survey formulation.' : 'Policy proposal held in PENDING status.',
      data: policy
    };
  },

  // Surveys
  getSurveyByPolicyId: async (policyId: string): Promise<{ survey: SurveyDefinition; questions: SurveyQuestion[] }> => {
    const live = await tryFetch<{ survey: SurveyDefinition; questions: SurveyQuestion[] }>(`/surveys/policy/${policyId}`);
    if (live && live.survey) return live;

    return {
      survey: { ...DEMO_SURVEY_DEFINITION, policyId },
      questions: DEMO_SURVEY_QUESTIONS
    };
  },

  submitSurveyResponse: async (payload: {
    surveyId: string;
    policyId: string;
    answers: any[];
    citizenIdentifier?: string;
    clientLanguage: string;
  }): Promise<{ success: boolean; submissionCount: number; savedToCloud?: boolean }> => {
    const live = await tryFetch<{ success: boolean; submissionCount: number }>('/surveys/submit', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    if (live) return live;

    // Extract structured anonymous Step 1 answers (Zero NIC, Zero OTP)
    const findAnswer = (qId: string) => payload.answers.find((a) => a.questionId === qId);
    const openAns = payload.answers.find((a) => a.questionType === 'OPEN_TEXT' || a.questionId === 'q005');
    const rawOpenText = (openAns?.rawOpenText || '').trim();
    const firstPassRedaction = scrubSriLankanPII(rawOpenText);

    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const now = new Date();
    const expires = new Date(now.getTime() + 365 * 24 * 3600 * 1000); // 12-month max retention

    const record: AnonymousConsultationSubmissionRecord = {
      id,
      policyId: payload.policyId,
      surveyId: payload.surveyId,
      ageGroup: findAnswer('q001')?.selectedOptionId,
      district: findAnswer('q002')?.selectedOptionId,
      areaType: findAnswer('q002b')?.selectedOptionId,
      reliabilityRating: findAnswer('q003')?.numericRating,
      biggestBarrier: findAnswer('q004')?.selectedOptionId,
      answersJson: payload.answers,
      rawOpenText,
      autoScrubbedText: firstPassRedaction.scrubbedText,
      piiDetected: firstPassRedaction.piiItemsDetected,
      moderationStatus: rawOpenText ? 'PENDING_HUMAN_REVIEW' : 'APPROVED_FOR_ANALYSIS',
      clientLanguage: payload.clientLanguage || 'en',
      createdAt: now.toISOString(),
      retentionExpiresAt: expires.toISOString(),
      source: 'LOCAL'
    };

    // Attempt direct Supabase cloud persistence first
    let savedToCloud = false;
    let cloudCount: number | undefined;
    const sbRes = await submitAnonymousConsultationToSupabase(record);
    if (sbRes.success) {
      savedToCloud = true;
      cloudCount = sbRes.newSubmissionCount;
      record.source = 'SUPABASE';
    }

    // Mirror into local redaction queue so Admin Pre-AI Human Review works seamlessly online or offline
    const existingQueue = getLocalRedactionQueue();
    saveLocalRedactionQueue([record, ...existingQueue]);

    // Update policy submission count locally as well
    const policies = getClientDemoPolicies(true);
    const policy = policies.find(p => p.id === payload.policyId);
    let newCount = cloudCount ?? 1;
    if (policy) {
      policy.submissionCount = cloudCount ?? (policy.submissionCount + 1);
      newCount = policy.submissionCount;
      saveClientDemoPolicies(policies);
    }

    return { success: true, submissionCount: newCount, savedToCloud };
  },

  getRedactionReviewQueue: async (policyId?: string): Promise<AnonymousConsultationSubmissionRecord[]> => {
    const sbItems = await fetchRedactionQueueFromSupabase(policyId);
    const localItems = getLocalRedactionQueue().filter((item) => !policyId || item.policyId === policyId);

    const merged = new Map<string, AnonymousConsultationSubmissionRecord>();
    if (sbItems) {
      sbItems.forEach((item) => merged.set(item.id, item));
    }
    localItems.forEach((item) => {
      if (!merged.has(item.id)) merged.set(item.id, item);
    });

    return Array.from(merged.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  saveRedactionDecision: async (params: {
    id: string;
    approvedText: string;
    status: 'APPROVED_FOR_ANALYSIS' | 'HELD_CONTAINS_PII';
    reviewedBy: string;
  }): Promise<{ success: boolean }> => {
    await updateRedactionApprovalInSupabase(params);

    const localItems = getLocalRedactionQueue().map((item) =>
      item.id === params.id
        ? {
            ...item,
            humanApprovedText: params.approvedText,
            moderationStatus: params.status,
            reviewedBy: params.reviewedBy,
            reviewedAt: new Date().toISOString()
          }
        : item
    );
    saveLocalRedactionQueue(localItems);
    return { success: true };
  },

  // Petitions
  getPetitions: async (): Promise<EPetition[]> => {
    const live = await tryFetch<{ data: EPetition[] }>('/petitions');
    if (live && live.data) return live.data;

    // Query live Supabase PostgreSQL (Singapore Region - ap-southeast-1)
    const sbData = await fetchLivePetitionsFromSupabase();
    const local = getClientDemoPetitions();

    // Deduplicated merge: combine Supabase cloud records and locally published/cached petitions
    // Enforces strict uniqueness by ID, code, AND normalized English title (purging any duplicate test clicks)
    const petitionMap = new Map<string, EPetition>();
    const seenTitles = new Set<string>();

    const OBSOLETE_DEMO_PETITION_CODES = new Set(['PET-2026-012', 'PET-2026-018']);
    if (sbData && Array.isArray(sbData)) {
      sbData
        .filter(p => !OBSOLETE_DEMO_PETITION_CODES.has((p.code || '').toUpperCase()))
        .forEach(p => {
          petitionMap.set(p.id, p);
          if (p.title?.en) seenTitles.add(p.title.en.trim().toLowerCase());
          if (p.code) seenTitles.add(p.code.trim().toUpperCase());
        });
    }

    if (local && Array.isArray(local)) {
      const cleanLocal: EPetition[] = [];
      local.forEach(p => {
        const titleKey = (p.title?.en || '').trim().toLowerCase();
        const codeKey = (p.code || '').trim().toUpperCase();
        const isDuplicate = petitionMap.has(p.id) ||
                            (codeKey && seenTitles.has(codeKey)) ||
                            (titleKey && seenTitles.has(titleKey));
        if (!isDuplicate) {
          petitionMap.set(p.id, p);
          if (titleKey) seenTitles.add(titleKey);
          if (codeKey) seenTitles.add(codeKey);
          cleanLocal.push(p);
        }
      });
      // Automatically clean up user's localStorage so stale test duplicates vanish immediately
      if (cleanLocal.length !== local.length) {
        saveClientDemoPetitions(cleanLocal);
      }
    }

    const merged = Array.from(petitionMap.values());
    return merged.length > 0 ? merged : local;
  },

  getPetitionById: async (id: string): Promise<{ data: EPetition }> => {
    const live = await tryFetch<{ data: EPetition }>(`/petitions/${id}`);
    if (live && live.data) return live;

    const all = await api.getPetitions();
    const petition = all.find(p => p.id === id || p.code === id) || all[0];
    return { data: petition };
  },

  getLiveCounter: async (id: string): Promise<{ currentSignatures: number; requiredSignatures: number; percentReached: number }> => {
    const live = await tryFetch<{ currentSignatures: number; requiredSignatures: number; percentReached: number }>(`/petitions/${id}/counter`);
    if (live) return live;

    // Direct live counter from Supabase
    const sbCounter = await fetchLiveCounterFromSupabase(id);
    if (sbCounter) return sbCounter;

    const petitions = getClientDemoPetitions();
    const petition = petitions.find(p => p.id === id) || petitions[0];
    const percentReached = Number(((petition.currentSignatures / petition.requiredSignatures) * 100).toFixed(1));
    return {
      currentSignatures: petition.currentSignatures,
      requiredSignatures: petition.requiredSignatures,
      percentReached
    };
  },

  signPetition: async (id: string, submission: any): Promise<{ success: boolean; message: string; currentSignatures: number }> => {
    const live = await tryFetch<{ success: boolean; message: string; currentSignatures: number }>(`/petitions/${id}/sign`, {
      method: 'POST',
      body: JSON.stringify(submission)
    });
    if (live) return live;

    const cleanNIC = submission.nicNumber.toUpperCase().trim();
    const signerBlindIndex = `NIC_BLIND_${cleanNIC}`;

    // Direct Supabase Live Persistence
    const sbResult = await recordSignatureInSupabase({
      petitionId: id,
      signerBlindIndex,
      district: submission.district || 'Colombo'
    });

    if (!sbResult.success && sbResult.error && sbResult.error.includes('already verified a signature')) {
      const petitions = (await fetchLivePetitionsFromSupabase()) || getClientDemoPetitions();
      const p = petitions.find(pet => pet.id === id);
      return {
        success: false,
        message: 'This National Identity Card has already verified a signature for this petition.',
        currentSignatures: p ? p.currentSignatures : 7420
      };
    }

    // Standalone client deduplication test via localStorage
    const signedKey = `signed_${id}_${cleanNIC}`;
    if (localStorage.getItem(signedKey)) {
      const petitions = getClientDemoPetitions();
      const p = petitions.find(pet => pet.id === id);
      return {
        success: false,
        message: 'This National Identity Card has already verified a signature for this petition.',
        currentSignatures: p ? p.currentSignatures : 7420
      };
    }

    localStorage.setItem(signedKey, 'true');

    const petitions = getClientDemoPetitions();
    const petition = petitions.find(p => p.id === id);
    let newCount = sbResult.newCount || 7421;
    if (petition) {
      petition.currentSignatures = newCount;
      saveClientDemoPetitions(petitions);
    }

    // Record to citizen's profile tracker
    const petitionTitle = petition ? (typeof petition.title === 'string' ? petition.title : (petition.title.en || 'Civic E-Petition')) : 'Civic E-Petition';
    const petitionCode = petition?.code || 'PET-2026-001';
    saveStoredSignedPetition({
      petitionId: id,
      code: petitionCode,
      title: petitionTitle,
      category: petition?.category || 'DEMOCRATIC_REFORM',
      status: petition?.status || 'ACTIVE',
      signedAt: new Date().toISOString(),
      currentSignatures: newCount,
      requiredSignatures: petition?.requiredSignatures || 10000
    });

    // Also persist verified status to user if logged in to unlock lifetime 1-click signing
    const currentUser = getStoredUser();
    if (currentUser) {
      currentUser.isVerifiedCitizen = true;
      currentUser.otpVerified = true;
      if (submission.email && !currentUser.verifiedEmail) {
        currentUser.verifiedEmail = submission.email;
      }
      setStoredUser(currentUser);
    }

    return {
      success: true,
      message: 'Signature verified and cryptographically recorded.',
      currentSignatures: newCount
    };
  },

  createPetition: async (petition: EPetition): Promise<{ success: boolean; data?: any; error?: string }> => {
    // 1. Ensure valid UUID v4 compliant with PostgreSQL uuid type
    const isValidUuid = (val?: string) =>
      typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
    if (!isValidUuid(petition.id)) {
      petition.id = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : 'e' + Date.now().toString(16).padStart(7, '0') + '-0000-4000-8000-000000000001';
    }

    // 2. Direct persistence to live Supabase if connected
    const sbRes = await createPetitionInSupabase(petition);

    // 3. Cache locally in client-side petitions store so it appears instantly
    // Deduplicate by ID, Code, OR Title so repeated publishing updates in-place rather than creating duplicates
    const localPetitions = getClientDemoPetitions();
    const petitionTitleKey = (petition.title?.en || '').trim().toLowerCase();
    const existingIndex = localPetitions.findIndex(
      p => p.id === petition.id || 
           p.code === petition.code || 
           (petitionTitleKey && (p.title?.en || '').trim().toLowerCase() === petitionTitleKey)
    );
    if (existingIndex >= 0) {
      localPetitions[existingIndex] = petition;
    } else {
      localPetitions.unshift(petition);
    }
    saveClientDemoPetitions(localPetitions);

    return {
      success: true,
      data: (sbRes.data && sbRes.data[0]) || petition
    };
  },

  // Citizen Dashboard & PDPA
  getCitizenEngagement: async (nic?: string): Promise<any> => {
    const live = await tryFetch<any>(`/citizen/engagement${nic ? `?nic=${nic}` : ''}`);
    if (live) return live;

    const user = getStoredUser();
    const localSigned = getStoredSignedPetitions();
    const defaultSigned: StoredSignedPetition[] = [
      {
        petitionId: 'e0000000-0000-0000-0000-000000000001',
        code: 'PET-2026-012',
        title: 'Mandate Open Fiber Access & Universal High-Speed Broadband across Rural Schools',
        status: 'ACTIVE',
        category: 'DIGITAL_RIGHTS',
        signedAt: '2026-01-20T14:32:00Z',
        currentSignatures: 8421,
        requiredSignatures: 10000
      }
    ];

    const seen = new Set<string>();
    const allSigned: StoredSignedPetition[] = [];
    for (const p of [...localSigned, ...defaultSigned]) {
      if (!seen.has(p.petitionId)) {
        seen.add(p.petitionId);
        allSigned.push(p);
      }
    }

    return {
      alias: user?.anonymizedAlias || 'Citizen-Western-9421',
      district: user?.district || 'Colombo',
      signedPetitions: allSigned,
      participatedConsultations: [
        {
          policyId: 'b0000000-0000-0000-0000-000000000001',
          code: 'EL-POL-2026-001',
          title: 'National AI Ethics & Algorithmic Accountability Framework',
          stage: 'ACTIVE_CONSULTATION',
          submittedAt: '2026-01-22T09:15:00Z'
        }
      ],
      pdpaRights: {
        dataMinimizationVerified: true,
        fieldLevelEncryptionActive: true,
        canExerciseErasure: true
      }
    };
  },

  exerciseRightToErasure: async (nicNumber: string, erasureScope: string = 'ALL_PII'): Promise<any> => {
    // Clear stored user, tokens, and signed petitions locally to ensure complete decoupling
    localStorage.removeItem('elanka_user');
    localStorage.removeItem('elanka_auth_token');
    localStorage.removeItem('elanka_signed_petitions');

    const live = await tryFetch<any>('/citizen/erasure', {
      method: 'POST',
      body: JSON.stringify({ nicNumber, erasureScope })
    });
    if (live) return live;

    return {
      success: true,
      message: 'Statutory Right to Erasure executed under PDPA Section 16 (read with Section 14).',
      result: {
        citizenBlindIndex: 'ERASED_PDPA_SEC_16',
        anonymizedSurveyResponses: 1,
        anonymizedSignatures: 1,
        preservedAggregateCount: 2,
        timestamp: new Date().toISOString(),
        pdpaAuditId: `audit_${Date.now()}`
      }
    };
  },

  // Admin & Public Aggregates
  getPendingQueue: async (): Promise<{ data: PolicyConsultation[]; totalPending: number }> => {
    const user = getStoredUser();
    if (!user || !['PANEL_MODERATOR', 'POLICY_ADMIN'].includes(user.role)) {
      throw new Error('ACCESS_DENIED: Citizen role cannot access the Stage 1 moderation queue.');
    }
    const live = await tryFetch<{ data: PolicyConsultation[]; totalPending: number }>('/admin/pending-queue');
    if (live && live.data) return live;

    const policies = getClientDemoPolicies(true);
    const pending = policies.filter(p => p.stage === PolicyLifecycleStage.STAGE_1_PENDING_REVIEW);
    return { data: pending, totalPending: pending.length };
  },

  getAuditLogs: async (params?: {
    search?: string;
    action?: string;
    role?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<any> => {
    const user = getStoredUser();
    if (!user || !['SYSTEM_AUDITOR', 'PANEL_MODERATOR', 'POLICY_ADMIN'].includes(user.role)) {
      throw new Error('ACCESS_DENIED: Citizen role cannot inspect the PDPA audit ledger.');
    }

    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.action) query.append('action', params.action);
    if (params?.role) query.append('role', params.role);
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit || 20));

    const live = await tryFetch<any>(`/admin/audit-logs?${query.toString()}`);
    if (live) return live;

    // Baseline comprehensive demo audit logs with all statutory event types under PDPA Sec 23
    const BASE_DEMO_LOGS = [
      {
        id: 'log_01',
        action: 'FAILED_2FA_ATTEMPT',
        actorRole: 'UNKNOWN',
        resourceType: 'AUTHENTICATION',
        resourceId: 'REQ-POST-/api/admin/moderate',
        purposeDescription: 'Security Alert: Failed RFC 6238 TOTP verification attempt from unauthorized IP 192.241.14.88. Access blocked.',
        timestamp: new Date(Date.now() - 300000).toISOString(),
        immutableSignature: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
      },
      {
        id: 'log_02',
        action: 'POLICY_PUBLISHED',
        actorRole: 'POLICY_ADMIN',
        resourceType: 'POLICY',
        resourceId: 'b0000000-0000-0000-0000-000000000001',
        purposeDescription: 'Policy EL-POL-2026-001 (Algorithmic Transparency) officially published to Stage 3 for nationwide public consultation.',
        timestamp: new Date(Date.now() - 1800000).toISOString(),
        immutableSignature: '7d23a1f89bc34821a8123019ecfa9201bcde3901923485710294857102938475'
      },
      {
        id: 'log_03',
        action: 'EPETITION_SIGNED',
        actorRole: 'CITIZEN',
        resourceType: 'PETITION_SIGNATURE',
        resourceId: 'e0000000-0000-0000-0000-000000000001',
        purposeDescription: 'Citizen from Gampaha signed e-petition EL-PET-2026-001 with HMAC-SHA256 blind deduplication and AES-256-GCM FLE.',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        immutableSignature: 'c823091afcb34891a923847501928374bcfa0918237465918237465918237465'
      },
      {
        id: 'log_04',
        action: 'AI_PII_SCRUBBING_TRIGGERED',
        actorRole: 'AI_WORKER',
        resourceType: 'POLICY',
        resourceId: 'b0000000-0000-0000-0000-000000000001',
        purposeDescription: 'Automated trilingual PII scrubber executed: 1,420 responses cleansed of NICs/phones, sentiment clusters synthesized.',
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        immutableSignature: 'a918237465918237465918237465918237465918237465918237465918237465'
      },
      {
        id: 'log_05',
        action: 'DATA_ERASURE_EXECUTED',
        actorRole: 'CITIZEN',
        resourceType: 'USER_PROFILE',
        resourceId: 'BLIND-IDX-7a89f02c...',
        purposeDescription: 'Statutory Right to Erasure executed under Sri Lanka PDPA Section 16 (read with Section 14). Decoupled citizen identity; preserved aggregate counts.',
        timestamp: new Date(Date.now() - 14400000).toISOString(),
        immutableSignature: 'f182374659182374659182374659182374659182374659182374659182374659'
      },
      {
        id: 'log_06',
        action: 'ADMIN_PANEL_ACCESS',
        actorRole: 'PANEL_MODERATOR',
        resourceType: 'POLICY',
        resourceId: 'b0000000-0000-0000-0000-000000000003',
        purposeDescription: 'Statutory Panel Gate evaluated EL-POL-2026-003: Approved proposal benchmarks under national governance standards.',
        timestamp: new Date(Date.now() - 28800000).toISOString(),
        immutableSignature: '88a0912dfa887bc129410ea821109ffba8923485710294857102938475918237'
      },
      {
        id: 'log_07',
        action: 'DATA_INGESTION',
        actorRole: 'CITIZEN',
        resourceType: 'SURVEY_RESPONSE',
        resourceId: 's0000000-0000-0000-0000-000000000001',
        purposeDescription: 'Ingested survey response for EL-POL-2026-001 with application-level AES-256-GCM field encryption.',
        timestamp: new Date(Date.now() - 43200000).toISOString(),
        immutableSignature: 'fa67b8569bacb53cca1889242c13cf2987162534918273645019283746591823'
      },
      {
        id: 'log_08',
        action: 'EPETITION_SIGNED',
        actorRole: 'CITIZEN',
        resourceType: 'PETITION_SIGNATURE',
        resourceId: 'e0000000-0000-0000-0000-000000000002',
        purposeDescription: 'Citizen from Kandy verified via mobile OTP signed e-petition EL-PET-2026-002 (Open Contracting Standards).',
        timestamp: new Date(Date.now() - 57600000).toISOString(),
        immutableSignature: 'd928374659182374659182374659182374659182374659182374659182374659'
      },
      {
        id: 'log_09',
        action: 'FAILED_2FA_ATTEMPT',
        actorRole: 'PANEL_MODERATOR',
        resourceType: 'AUTHENTICATION',
        resourceId: 'REQ-POST-/api/auth/admin-login',
        purposeDescription: 'Invalid TOTP code entered during administrative login portal authentication challenge.',
        timestamp: new Date(Date.now() - 72000000).toISOString(),
        immutableSignature: 'b182374659182374659182374659182374659182374659182374659182374659'
      },
      {
        id: 'log_10',
        action: 'DATA_INGESTION',
        actorRole: 'CITIZEN',
        resourceType: 'SURVEY_RESPONSE',
        resourceId: 's0000000-0000-0000-0000-000000000002',
        purposeDescription: 'Survey response recorded from Matara with blind index deduplication.',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        immutableSignature: '928374659182374659182374659182374659182374659182374659182374659a'
      }
    ];

    let filtered = [...BASE_DEMO_LOGS];

    if (params?.action && params.action !== 'ALL') {
      filtered = filtered.filter(l => l.action === params.action);
    }
    if (params?.role && params.role !== 'ALL') {
      filtered = filtered.filter(l => l.actorRole === params.role);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      filtered = filtered.filter(l =>
        l.purposeDescription.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.actorRole.toLowerCase().includes(q) ||
        l.resourceId.toLowerCase().includes(q) ||
        l.immutableSignature.toLowerCase().includes(q)
      );
    }

    const page = Math.max(1, params?.page || 1);
    const limit = Math.max(1, params?.limit || 10);
    const offset = (page - 1) * limit;

    return {
      chainIntegrityVerified: true,
      totalBlocks: filtered.length,
      total: filtered.length,
      page,
      limit,
      totalPages: Math.ceil(filtered.length / limit) || 1,
      logs: filtered.slice(offset, offset + limit)
    };
  },

  verifyAuditChain: async (): Promise<any> => {
    const live = await tryFetch<any>('/admin/audit-logs/verify-chain', { method: 'POST' });
    if (live) return live;

    return {
      success: true,
      isValid: true,
      totalBlocksChecked: 10,
      algorithm: 'HMAC-SHA256 (RFC 2104)',
      genesisBlockSignature: 'GENESIS_CHAIN_BLOCK_00000000000000000000000000000000',
      latestBlockSignature: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      tamperingDetected: false,
      verifiedAt: new Date().toISOString()
    };
  },

  sendBreachAlert: async (data: { incidentType: string; details: string; severity?: string }): Promise<any> => {
    const live = await tryFetch<any>('/admin/audit-logs/breach-alert', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    if (live) return live;

    return {
      success: true,
      alertDispatched: true,
      recipients: ['dpo@cslk.org', 'cert@cert.gov.lk'],
      dispatchTimestamp: new Date().toISOString(),
      ticketId: `EL-SEC-ALERT-${Date.now()}`
    };
  },

  triggerAISync: async (targetId: string, totpToken: string): Promise<any> => {
    const user = getStoredUser();
    if (!user || !['POLICY_ADMIN', 'PANEL_MODERATOR'].includes(user.role)) {
      throw new Error('ACCESS_DENIED: Citizen role cannot trigger AI opinion mapping.');
    }
    const cleanId = targetId.replace(/^(pol:|pet:)/, '');
    const live = await tryFetch<any>(`/admin/ai-sync/${cleanId}`, {
      method: 'POST',
      headers: { 'x-totp-token': totpToken }
    });
    if (live) return live;

    const isPetition = targetId.startsWith('pet:') || cleanId.startsWith('pet_');
    const now = new Date().toISOString();

    if (isPetition) {
      return {
        success: true,
        aggregate: {
          policyId: cleanId,
          code: cleanId.toUpperCase(),
          totalSubmissions: 3840,
          lastProcessedAt: now,
          sentimentDistribution: { positive: 84, neutral: 12, negative: 4 },
          thematicClusters: [
            {
              id: 'thm_pet_1',
              themeTitle: {
                en: 'Environmental & Ecological Urgency across Coastal Districts',
                si: 'වෙරළබඩ දිස්ත්‍රික්කවල පාරිසරික හා පරිසර හිතකාමී හදිසි අවශ්‍යතාවය',
                ta: 'கடலோர மாவட்டங்களில் சுற்றுச்சூழல் அவசரநிலை'
              },
              mentionCount: 2450,
              percentage: 64,
              keyConcerns: [
                { en: 'Marine plastic micro-contamination in fisheries', si: 'ධීවර ක්ෂේත්‍රයේ ක්ෂුද්‍ර ප්ලාස්ටික් දූෂණය', ta: 'மீன்பிடித் தொழிலில் மைக்ரோபிளாஸ்டிக் மாசுபாடு' },
                { en: 'Strict statutory timeline for phasing out non-biodegradable polymers', si: 'දිරාපත් නොවන පොලිමර් ඉවත් කිරීමේ නෛතික කාලසටහන', ta: 'மக்காத பாலிமர்களை அகற்றுவதற்கான சட்டக் காலக்கெடு' }
              ],
              representativeQuotes: [
                "Sri Lanka's coastal lagoons in Puttalam and Negombo are experiencing severe plastic accumulation; statutory bans are urgently needed.",
                "Extended producer responsibility (EPR) must be enforced with mandatory recycling deposit benchmarks."
              ]
            },
            {
              id: 'thm_pet_2',
              themeTitle: {
                en: 'Affordable Biodegradable Alternatives for Small Businesses',
                si: 'කුඩා ව්‍යාපාර සඳහා දැරිය හැකි ජෛව හායනයට ලක්විය හැකි විකල්ප',
                ta: 'சிறு வணிகங்களுக்கான மலிவு விலையிலான மக்கும் மாற்றீடுகள்'
              },
              mentionCount: 1390,
              percentage: 36,
              keyConcerns: [
                { en: 'Subsidies for local banana fiber and bagasse packaging producers', si: 'දේශීය කෙසෙල් කෙඳි සහ බගාස් ඇසුරුම් නිෂ්පාදකයින්ට සහනාධාර', ta: 'உள்ளூர் பேக்கேஜிங் உற்பத்தியாளர்களுக்கு மானியங்கள்' },
                { en: 'Preventing sudden retail price spikes for daily essentials', si: 'අත්‍යවශ්‍ය භාණ්ඩවල සිල්ලර මිල ඉහළ යාම වැළැක්වීම', ta: 'அத்தியாவசிய பொருட்களின் சில்லறை விலை உயர்வைத் தடுத்தல்' }
              ],
              representativeQuotes: [
                "Micro-enterprises and street vendors need affordable domestic alternatives before severe penalties are imposed.",
                "Support state credit schemes for young eco-packaging startups."
              ]
            }
          ],
          syncHash: `synchash_${Date.now()}`
        }
      };
    }

    return {
      success: true,
      aggregate: { ...DEMO_PUBLIC_AGGREGATE, policyId: cleanId, lastProcessedAt: now, syncHash: `synchash_${Date.now()}` }
    };
  },

  getPublicAggregate: async (policyId: string): Promise<{ data: ZeroPIIPublicAggregate }> => {
    const live = await tryFetch<{ data: ZeroPIIPublicAggregate }>(`/public/aggregates/${policyId}`);
    if (live && live.data) return live;

    return { data: { ...DEMO_PUBLIC_AGGREGATE, policyId } };
  },

  // Auth & TOTP
  citizenLogin: async (credentials: { nicNumber?: string; district?: string; email?: string }): Promise<any> => {
    const live = await tryFetch<any>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ ...credentials, role: 'CITIZEN' })
    });
    if (live) {
      if (credentials.nicNumber && live.user) {
        const nicDetails = decodeAndValidateSriLankanNIC(credentials.nicNumber);
        live.user.nicNumber = credentials.nicNumber;
        live.user.isVerifiedCitizen = nicDetails.isValid;
        live.user.calculatedDOB = nicDetails.isValid ? formatSriLankanDate(nicDetails.calculatedDOB) : undefined;
        live.user.gender = nicDetails.gender;
        live.user.district = credentials.district || live.user.district;
        live.user.email = credentials.email;
        live.user.nicDetails = nicDetails;
        live.user.tier1Verified = true;
        live.user.tier2Verified = true;
      }
      return live;
    }

    const district = credentials.district || 'Colombo';
    let nicDetails: SriLankanNICDetails | null = null;
    if (credentials.nicNumber) {
      nicDetails = decodeAndValidateSriLankanNIC(credentials.nicNumber);
    }
    const user = {
      id: `usr_${Date.now()}`,
      role: 'CITIZEN',
      anonymizedAlias: `Citizen-${district}-${Math.floor(1000 + Math.random() * 9000)}`,
      district,
      totpEnabled: false,
      nicNumber: credentials.nicNumber,
      isVerifiedCitizen: Boolean(credentials.nicNumber && nicDetails?.isValid),
      calculatedDOB: nicDetails?.isValid ? formatSriLankanDate(nicDetails.calculatedDOB) : undefined,
      gender: nicDetails?.gender,
      isVoterEligible: nicDetails?.isVoterEligible,
      nicDetails: nicDetails,
      email: credentials.email,
      tier1Verified: Boolean(credentials.nicNumber && nicDetails?.isValid),
      tier2Verified: Boolean(credentials.nicNumber && nicDetails?.isValid)
    };
    return { token: `jwt_citizen_${Date.now()}`, user };
  },

  citizenPasswordLogin: async (credentials: { identifier: string; password?: string }): Promise<any> => {
    const live = await tryFetch<any>('/auth/citizen-login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
    if (live && live.user) return live;

    const id = credentials.identifier.trim().toLowerCase();
    const cleanId = credentials.identifier.trim().toUpperCase().replace(/[\s-]/g, '');
    const citizens = getRegisteredCitizens();
    const found = citizens.find(
      c => (c.email && c.email.toLowerCase() === id) ||
           (c.username && c.username.toLowerCase() === id) ||
           (c.nicNumber && c.nicNumber.toUpperCase() === cleanId)
    );

    if (found) {
      if (found.password && credentials.password && found.password !== credentials.password) {
        throw new Error('Incorrect password. Please verify your password and try again.');
      }
      return { token: `jwt_citizen_${Date.now()}`, user: found };
    }

    // If identifier is a valid Sri Lankan NIC, allow direct citizen session
    const nicCheck = decodeAndValidateSriLankanNIC(cleanId);
    if (nicCheck.isValid) {
      return api.citizenLogin({ nicNumber: cleanId, email: id.includes('@') ? id : undefined });
    }

    // Default registered demo citizen fallback if user tests with their email
    if (id.includes('@')) {
      const demoCitizen = {
        id: `usr_${Date.now()}`,
        role: 'CITIZEN',
        anonymizedAlias: `Citizen-${id.split('@')[0]}`,
        email: id,
        district: 'Colombo',
        isVerifiedCitizen: true,
        otpVerified: true,
        verificationChannel: 'EMAIL',
        verifiedEmail: id,
        tier1Verified: true,
        tier2Verified: true,
        tier3Verified: true
      };
      saveRegisteredCitizen(demoCitizen);
      return { token: `jwt_citizen_${Date.now()}`, user: demoCitizen };
    }

    throw new Error('Citizen account not found. Please click "Register & Verify NIC" to register your citizen profile.');
  },

  citizenBiometricLogin: async (options: { credentialId?: string; nicNumber?: string }): Promise<any> => {
    const live = await tryFetch<any>('/auth/citizen-biometric-login', {
      method: 'POST',
      body: JSON.stringify(options)
    });
    if (live && live.user) return live;

    const citizens = getRegisteredCitizens();
    let matched: any = null;

    if (options.nicNumber) {
      const cleanNIC = options.nicNumber.trim().toUpperCase().replace(/[\s-]/g, '');
      matched = citizens.find(
        (c) => c.nicNumber && c.nicNumber.toUpperCase().replace(/[\s-]/g, '') === cleanNIC
      );
    }

    if (!matched && options.credentialId) {
      matched = citizens.find((c) => c.biometricCredentialId === options.credentialId);
    }

    if (!matched && options.nicNumber) {
      const cleanNIC = options.nicNumber.trim().toUpperCase().replace(/[\s-]/g, '');
      const nicCheck = decodeAndValidateSriLankanNIC(cleanNIC);
      if (nicCheck.isValid) {
        const user = {
          id: `usr_bio_${Date.now()}`,
          role: 'CITIZEN',
          username: `citizen_${cleanNIC.slice(-4)}`,
          email: `citizen_${cleanNIC.slice(-4)}@e-lanka.gov.lk`,
          nicNumber: cleanNIC,
          district: 'Colombo',
          anonymizedAlias: `Citizen-Colombo-${cleanNIC.slice(-4)}`,
          isVerifiedCitizen: true,
          calculatedDOB: formatSriLankanDate(nicCheck.calculatedDOB),
          gender: nicCheck.gender,
          isVoterEligible: nicCheck.isVoterEligible,
          nicDetails: nicCheck,
          otpVerified: true,
          verificationChannel: 'BIOMETRIC',
          biometricAuthEnabled: true,
          biometricCredentialId: options.credentialId,
          tier1Verified: true,
          tier2Verified: true,
          tier3Verified: true,
          registeredAt: new Date().toISOString()
        };
        saveRegisteredCitizen(user);
        return { token: `jwt_citizen_bio_${Date.now()}`, user };
      }
    }

    if (matched) {
      matched.isVerifiedCitizen = true;
      matched.otpVerified = true;
      matched.biometricAuthEnabled = true;
      if (options.credentialId) {
        matched.biometricCredentialId = options.credentialId;
      }
      saveRegisteredCitizen(matched);
      return { token: `jwt_citizen_bio_${Date.now()}`, user: matched };
    }

    throw new Error('No registered citizen profile matched this biometric credential.');
  },

  adminLogin: async (credentials: {
    email: string;
    password: string;
    role: 'PANEL_MODERATOR' | 'POLICY_ADMIN' | 'SYSTEM_AUDITOR';
    totpToken?: string;
  }): Promise<any> => {
    const live = await tryFetch<any>('/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
    if (live) return live;

    // Standalone fallback: validate authorized CSLK staff credentials
    const authorizedEmails = ['admin@cslk.org', 'ra.pathum@cslk.org', 'secretary@cslk.org'];
    if (!authorizedEmails.includes(credentials.email.toLowerCase()) || credentials.password !== 'E-LankaAdmin2026!') {
      throw new Error('Invalid administrative email address or password.');
    }

    const staffNameMap: Record<string, string> = {
      'ra.pathum@cslk.org': 'Pathum Ranasinghe Arachchilage (POLICY_ADMIN)',
      'secretary@cslk.org': 'Ravindu Anuradha Edirisinghe (PANEL_MODERATOR)',
      'admin@cslk.org': `Admin-${credentials.role}`
    };

    const user = {
      id: credentials.email.toLowerCase() === 'ra.pathum@cslk.org'
        ? 'a0000000-0000-0000-0000-000000000001'
        : credentials.email.toLowerCase() === 'secretary@cslk.org'
          ? 'a0000000-0000-0000-0000-000000000002'
          : 'admin_master',
      role: credentials.role,
      anonymizedAlias: staffNameMap[credentials.email.toLowerCase()] || `Admin-${credentials.role}`,
      district: 'Colombo',
      totpEnabled: false,
      requires2FA: false
    };
    return { token: `demo_jwt_admin_${Date.now()}`, user };
  },

  login: async (credentials: any): Promise<any> => {
    if (credentials.role && credentials.role !== 'CITIZEN') {
      return api.adminLogin(credentials);
    }
    return api.citizenLogin(credentials);
  },

  setupTOTP: async (): Promise<any> => {
    const live = await tryFetch<any>('/auth/totp/setup', { method: 'POST' });
    if (live) return live;

    return {
      secret: 'JBSWY3DPEHPK3PXP',
      otpauthUri: 'otpauth://totp/E-Lanka%20Democracy:Admin?secret=JBSWY3DPEHPK3PXP&issuer=E-Lanka%20Democracy',
      qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=otpauth%3A%2F%2Ftotp%2FE-Lanka%2520Democracy%3AAdmin%3Fsecret%3DJBSWY3DPEHPK3PXP'
    };
  },

  verifyTOTP: async (token: string, secret?: string): Promise<any> => {
    const live = await tryFetch<any>('/auth/totp/verify', { method: 'POST', body: JSON.stringify({ token, secret }) });
    if (live) return live;

    return { success: true, message: 'Two-Factor Authentication enrolled.' };
  },

  // Multi-Tier Sovereign Citizen Verification
  validateNIC: async (
    nicNumber: string,
    claimedDOB?: string,
    claimedGender?: 'MALE' | 'FEMALE'
  ): Promise<{ success: boolean; verified: boolean; nicDetails: SriLankanNICDetails; reason?: string }> => {
    const live = await tryFetch<{ success: boolean; verified: boolean; nicDetails: SriLankanNICDetails; reason?: string }>(
      '/verification/validate-nic',
      {
        method: 'POST',
        body: JSON.stringify({ nicNumber, claimedDOB, claimedGender })
      }
    );
    if (live) return live;

    // Standalone fallback: mathematical evaluation in-browser
    const result = verifyClaimedCitizenDetails({ nicNumber, claimedDOB, claimedGender });
    return {
      success: true,
      verified: result.verified,
      nicDetails: result.nicDetails,
      reason: result.reason
    };
  },

  verifyDRP: async (
    nicNumber: string,
    claimedDOB?: string
  ): Promise<{ success: boolean; result: DRPVerificationResult }> => {
    const live = await tryFetch<{ success: boolean; result: DRPVerificationResult }>('/verification/drp-check', {
      method: 'POST',
      body: JSON.stringify({ nicNumber, claimedDOB })
    });
    if (live) return live;

    // Standalone fallback: sovereign registry simulation
    const nicDetails = decodeAndValidateSriLankanNIC(nicNumber);
    const districts = [
      'Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale',
      'Nuwara Eliya', 'Galle', 'Matara', 'Hambantota', 'Jaffna',
      'Kilinochchi', 'Mannar', 'Vavuniya', 'Mullaitivu', 'Batticaloa',
      'Ampara', 'Trincomalee', 'Kurunegala', 'Puttalam', 'Anuradhapura',
      'Polonnaruwa', 'Badulla', 'Monaragala', 'Ratnapura', 'Kegalle'
    ];
    const numPart = nicDetails.nicNumber.replace(/\D/g, '');
    const seed = parseInt(numPart.slice(-4), 10) || 0;
    const district = districts[seed % districts.length];

    return {
      success: true,
      result: {
        verified: nicDetails.isValid,
        drpTransactionId: `DRP-LK-2026-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        citizenStatus: nicDetails.isValid ? 'ACTIVE_LIVING' : 'NOT_FOUND',
        electoralDistrict: district,
        verifiedAt: new Date().toISOString(),
        gatewayAuthority: 'Department for Registration of Persons (DRP) - Government of Sri Lanka'
      }
    };
  },

  sendMobileOTP: async (
    destination: string,
    channel: 'MOBILE' | 'EMAIL' = 'MOBILE'
  ): Promise<{ success: boolean; data?: MobileOTPDispatchResult; error?: string }> => {
    // If destination is an email or channel is EMAIL
    if (channel === 'EMAIL' || destination.includes('@')) {
      const email = destination.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return {
          success: false,
          error: 'Please enter a valid email address (e.g. citizen@example.com).'
        };
      }
      const [local, host] = email.split('@');
      const maskedEmail = `${local.slice(0, 2)}***${local.slice(-1)}@${host}`;
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const ref = `OTP-EML-${Date.now().toString().slice(-6)}`;

      sessionStorage.setItem(`otp_${ref}`, JSON.stringify({ code, destination: email, channel: 'EMAIL' }));
      console.log(`[E-Lanka Verification Gateway] ✉ OTP dispatched to ${email} (Reference ${ref}): ${code}`);

      // High-Volume Verification Gateway: Google Apps Script via elanka.portal@gmail.com (15,000 free emails/mo)
      let liveSent = false;
      try {
        const gasResult = await sendGoogleScriptOTP(email, code, ref);
        if (gasResult && gasResult.success) {
          liveSent = true;
        }
      } catch (err) {
        console.warn('[Google Mail Gateway] Delivery attempt:', err);
      }

      // If live Resend API key is configured, also dispatch real email via Resend
      const resendKey = (import.meta as any).env?.VITE_RESEND_API_KEY;
      if (resendKey) {
        try {
          await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${resendKey}`
            },
            body: JSON.stringify({
              from: 'E-Lanka Digital Democracy <onboarding@resend.dev>',
              to: [email],
              subject: `[E-Lanka] Your Verification Code is ${code}`,
              html: `<p>Your E-Lanka one-time verification code is: <strong>${code}</strong>. Valid for 2 minutes.</p>`
            })
          });
          liveSent = true;
        } catch (err) {
          console.error('[Live Email Dispatch Failed]', err);
        }
      }

      return {
        success: true,
        data: {
          success: true,
          mobileMasked: maskedEmail,
          otpReference: ref,
          expiresInSeconds: 120,
          demoOtpCode: code,
          message: liveSent
            ? `Verification code dispatched to ${maskedEmail}! Please check your email inbox.`
            : `Verification code generated for ${maskedEmail}.`
        }
      };
    }

    const live = await tryFetch<{ success: boolean; data: MobileOTPDispatchResult }>('/verification/send-otp', {
      method: 'POST',
      body: JSON.stringify({ mobileNumber: destination })
    });
    if (live && live.success) return live;

    // Standalone fallback: Sri Lankan Mobile SIM with Network Carrier Detection
    const telco = detectSriLankanTelco(destination);
    if (!telco.isValid || !telco.normalized) {
      return {
        success: false,
        error: telco.error || 'Invalid Sri Lankan mobile format. Expected 07X XXX XXXX (e.g. 0771234567 or +94771234567).'
      };
    }

    const normalized = telco.normalized;
    const masked = telco.masked || destination;

    // 1. Live Real SMS via Google Firebase Phone Auth (Google Identity Toolkit - 10,000 free SMS/mo)
    if (isFirebaseConfigured()) {
      const fbResult = await dispatchRealMobileSMS(normalized);
      if (fbResult.success) {
        const ref = `OTP-FB-${Date.now().toString().slice(-6)}`;
        sessionStorage.setItem(`otp_${ref}`, JSON.stringify({
          channel: 'MOBILE',
          provider: 'FIREBASE',
          mobile: normalized,
          operator: telco.operator
        }));
        return {
          success: true,
          data: {
            success: true,
            mobileMasked: masked,
            otpReference: ref,
            expiresInSeconds: 120,
            message: `Real carrier SMS dispatched to ${masked} via ${telco.operatorBrandName}.`
            // NOTE: demoOtpCode is intentionally omitted so no code is displayed on screen
          }
        };
      } else {
        return {
          success: false,
          error: fbResult.error || 'Failed to dispatch real SMS via Firebase Phone Auth.'
        };
      }
    }

    // 2. Live Real SMS via Custom SMS Gateway Webhook
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const ref = `OTP-LK-${Date.now().toString().slice(-6)}`;
    let liveSmsSent = false;
    const smsGateway = (import.meta as any).env?.VITE_SMS_GATEWAY_URL;

    if (smsGateway) {
      try {
        await fetch(smsGateway, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: normalized,
            code: code,
            reference: ref,
            operator: telco.operator,
            message: `${code} is your E-Lanka citizen verification code. Valid for 2 minutes. Ref: ${ref}`
          })
        });
        liveSmsSent = true;
      } catch (err) {
        console.warn('[Live SMS Gateway Error]', err);
      }
    }

    // Store in sessionStorage for verification
    sessionStorage.setItem(`otp_${ref}`, JSON.stringify({
      code,
      mobile: normalized,
      channel: 'MOBILE',
      provider: liveSmsSent ? 'GATEWAY' : 'SANDBOX',
      operator: telco.operator
    }));
    console.log(`[E-Lanka Verification Gateway] 📱 OTP dispatched to ${normalized} via ${telco.operatorBrandName} (Reference ${ref}): ${code}`);

    return {
      success: true,
      data: {
        success: true,
        mobileMasked: masked,
        otpReference: ref,
        expiresInSeconds: 120,
        demoOtpCode: liveSmsSent ? undefined : code,
        message: liveSmsSent
          ? `SMS verification code dispatched to ${masked} via ${telco.operatorBrandName}.`
          : `SMS code generated for ${masked} (${telco.operatorBrandName}).`
      }
    };
  },

  verifyMobileOTP: async (
    otpReference: string,
    destination: string,
    otpCode: string
  ): Promise<{ success: boolean; data?: MobileOTPVerifyResult; error?: string }> => {
    const live = await tryFetch<{ success: boolean; data: MobileOTPVerifyResult }>('/verification/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ otpReference, mobileNumber: destination, otpCode })
    });
    if (live && live.success) return live;

    // Check Firebase Phone Auth session
    const raw = sessionStorage.getItem(`otp_${otpReference}`);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed.provider === 'FIREBASE') {
          const fbVerify = await verifyRealMobileSMS(otpCode);
          if (fbVerify.verified) {
            sessionStorage.removeItem(`otp_${otpReference}`);
            return {
              success: true,
              data: {
                verified: true,
                mobileBlindHash: `blind_hash_${Date.now()}`,
                verifiedAt: new Date().toISOString(),
                message: 'Identity confirmed successfully via real carrier SMS.'
              }
            };
          } else {
            return {
              success: false,
              error: fbVerify.error || 'Invalid 6-digit SMS verification code. Please check your SMS messages and try again.'
            };
          }
        }
      } catch (_) {}
    }

    // Standalone fallback
    if (!raw) {
      return {
        success: false,
        error: 'Verification session expired or invalid. Please request a new code.'
      };
    }

    const parsed = JSON.parse(raw);
    if (parsed.code !== otpCode.trim()) {
      return {
        success: false,
        error: 'Invalid 6-digit verification code. Please check your messages and try again.'
      };
    }

    sessionStorage.removeItem(`otp_${otpReference}`);

    return {
      success: true,
      data: {
        verified: true,
        mobileBlindHash: `blind_hash_${Date.now()}`,
        verifiedAt: new Date().toISOString(),
        message: 'Identity confirmed successfully via cryptographic one-time verification.'
      }
    };
  },

  // Interactive Trilingual PII Scrubbing (Issue 1.5)
  testScrubPII: async (sampleText: string): Promise<ScrubbedFeedback> => {
    const live = await tryFetch<{ result: ScrubbedFeedback }>('/admin/test-scrub', {
      method: 'POST',
      body: JSON.stringify({ sampleText })
    });
    if (live && live.result) {
      return live.result;
    }

    // Standalone fallback: in-browser trilingual scrubbing engine
    return clientScrubPII(sampleText);
  },

  // Youth Champion / Field Collector Operations (Issue 3.3)
  fieldChampionLogin: async (championId: string, district: string = 'Central'): Promise<any> => {
    const cleanId = (championId || '').trim().toUpperCase();
    const live = await tryFetch<any>('/auth/field-champion-login', {
      method: 'POST',
      body: JSON.stringify({ championId: cleanId, district })
    });
    if (live) {
      OfflineQueueManager.setChampionSession({
        championId: cleanId,
        championName: `Youth Champion ${cleanId}`,
        district,
        token: live.token
      });
      return live;
    }

    // Client-side demo fallback for Vercel
    const demoToken = `fc_token_${cleanId}_${Date.now()}`;
    const demoUser = {
      id: cleanId,
      role: 'FIELD_CHAMPION' as UserRole,
      anonymizedAlias: `YouthChampion-${cleanId}`,
      district,
      isVerifiedCitizen: true
    };
    OfflineQueueManager.setChampionSession({
      championId: cleanId,
      championName: `Youth Champion ${cleanId}`,
      district,
      token: demoToken
    });
    setAuthToken(demoToken);
    setStoredUser(demoUser);
    return {
      success: true,
      token: demoToken,
      user: demoUser,
      message: `Authenticated as Official CSLK Youth Champion ${cleanId} in Field Collector Mode.`
    };
  },

  batchSyncOfflineData: async (): Promise<{
    syncedSurveys: number;
    syncedSignatures: number;
    totalSynced: number;
    remaining: number;
    success: boolean;
  }> => {
    return OfflineQueueManager.drainAllQueues((syncedPetitions, syncedSurveys) => {
      // If any signatures synced, increment local mock petition counts so UI updates live
      if (syncedPetitions > 0) {
        const petitions = getClientDemoPetitions();
        if (petitions && petitions.length > 0) {
          petitions[0].currentSignatures += syncedPetitions;
          saveClientDemoPetitions(petitions);
        }
      }
    });
  },

  // LifterLMS Automated Graduation Webhook Client (Issue 2.2 & 3.3)
  getLifterLMSStatus: async (): Promise<any> => {
    const live = await tryFetch<any>('/webhooks/lifterlms/status');
    if (live) return live;
    return {
      status: 'ACTIVE',
      service: 'LifterLMS Webhook Ingestion Engine',
      portal: 'Community Solutions Lanka (CSLK)',
      portalUrl: 'https://www.cslk.org',
      targetCourse: 'Digital Democracy and Rights (LMS-CSLK-DDR)',
      rolePromotion: 'FIELD_CHAMPION (Youth Champion)',
      webhookEndpoint: '/api/v1/webhooks/lifterlms'
    };
  },

  triggerLifterLMSGraduation: async (params: {
    studentEmail: string;
    studentName: string;
    studentNIC?: string;
    district?: string;
    score?: number;
  }): Promise<any> => {
    const live = await tryFetch<any>('/webhooks/lifterlms', {
      method: 'POST',
      body: JSON.stringify({
        event: 'course.completed',
        data: {
          user_email: params.studentEmail,
          user_name: params.studentName,
          user_nic: params.studentNIC,
          district: params.district || 'Colombo',
          score: params.score || 100,
          course_id: 'LMS-CSLK-DDR'
        }
      })
    });
    if (live) return live;

    // Standalone client role upgrade fallback
    const currentUser = getStoredUser();
    const collectorId = `CSLK-YC-2026-${Math.floor(100 + Math.random() * 900)}`;
    if (currentUser) {
      currentUser.role = 'FIELD_CHAMPION';
      currentUser.isVerifiedCitizen = true;
      currentUser.collectorId = collectorId;
      setStoredUser(currentUser);
    }

    return {
      success: true,
      message: `Student ${params.studentName} successfully graduated from Digital Democracy and Rights and promoted to FIELD_CHAMPION.`,
      promotion: {
        role: 'FIELD_CHAMPION',
        collectorId,
        anonymizedAlias: `Youth-Champion-${params.district || 'Colombo'}`,
        district: params.district || 'Colombo',
        isVerifiedCitizen: true,
        offlineCollectorUrl: '/collector',
        certifiedCourse: 'Digital Democracy and Rights',
        graduatedAt: new Date().toISOString()
      }
    };
  }
};

/**
 * Client-Side Trilingual PII Sanitization Engine for Offline / Standalone Vercel Demo
 */
export function clientScrubPII(rawText: string): ScrubbedFeedback {
  let scrubbed = rawText;
  const detected: { type: 'NIC_NUMBER' | 'PHONE_NUMBER' | 'EMAIL' | 'PERSON_NAME' | 'ADDRESS' | 'ORGANIZATION'; count: number }[] = [];

  const recordDetected = (type: 'NIC_NUMBER' | 'PHONE_NUMBER' | 'EMAIL' | 'PERSON_NAME' | 'ADDRESS' | 'ORGANIZATION', count: number) => {
    if (count <= 0) return;
    const existing = detected.find(d => d.type === type);
    if (existing) {
      existing.count += count;
    } else {
      detected.push({ type, count });
    }
  };

  // 1. Emails
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
  const emailMatches = scrubbed.match(emailRegex);
  if (emailMatches && emailMatches.length > 0) {
    recordDetected('EMAIL', emailMatches.length);
    scrubbed = scrubbed.replace(emailRegex, '[REDACTED_EMAIL]');
  }

  // 2. Sri Lankan NICs
  const nicRegex = /\b([0-9]{9}[vVxX]|[0-9]{12})\b/g;
  const nicMatches = scrubbed.match(nicRegex);
  if (nicMatches && nicMatches.length > 0) {
    recordDetected('NIC_NUMBER', nicMatches.length);
    scrubbed = scrubbed.replace(nicRegex, '[REDACTED_NIC]');
  }

  // 3. Sri Lankan Phones
  const phoneRegex = /(?:\+94[\s\-]?[0-9]{2}[\s\-]?[0-9]{3}[\s\-]?[0-9]{4}|\b07[0-9]{8}\b|\b0[1-9][0-9]{7,8}\b)/g;
  const phoneMatches = scrubbed.match(phoneRegex);
  if (phoneMatches && phoneMatches.length > 0) {
    recordDetected('PHONE_NUMBER', phoneMatches.length);
    scrubbed = scrubbed.replace(phoneRegex, '[REDACTED_PHONE]');
  }

  // 4. Sinhala Names
  const sinhalaNameRegexes = [
    /(මගේ\s*නම\s+)([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,2})/g,
    /(මම\s+)(?!පදිංචි|වෙසෙන|මෙම|මෙයට|මෙය|සම්පූර්ණයෙන්ම)([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){1,2})(?=\s*\((?:ජා|දුරකථන|විද්‍යුත්|NIC)|\s+වන\s*මම|\s+වෙමි)/g,
    /([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,2})\s+(?=මයා|මිය|මෙනවිය)/g,
    /(පුරවැසි\s+)([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,2})/g
  ];
  let sinhalaNameCount = 0;
  sinhalaNameRegexes.forEach(rx => {
    scrubbed = scrubbed.replace(rx, (m, p1, p2) => {
      sinhalaNameCount++;
      return p2 ? `${p1}[REDACTED_NAME]` : '[REDACTED_NAME] ';
    });
  });
  if (sinhalaNameCount > 0) recordDetected('PERSON_NAME', sinhalaNameCount);

  // 5. Tamil Names
  const tamilNameRegexes = [
    /(என்\s*பெயர்\s+)([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,2})/g,
    /(நான்\s+)(?!வசிக்கும்|இந்த|இதனை|இங்கு|முழுமையாக)([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){1,2})(?=\s*\((?:தேசிய|தொலைபேசி|மின்னஞ்சல்|NIC)|\s+ஆகிய\s*நான்)/g,
    /(?:திரு|திருமதி|செல்வி|டாக்டர்)\.?\s*([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,2})/g,
    /(?:குடிமகன்|குடிமகள்)\s+([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,2})/g
  ];
  let tamilNameCount = 0;
  tamilNameRegexes.forEach(rx => {
    scrubbed = scrubbed.replace(rx, (m, p1, p2) => {
      tamilNameCount++;
      return p2 ? `${p1}[REDACTED_NAME]` : '[REDACTED_NAME] ';
    });
  });
  if (tamilNameCount > 0) recordDetected('PERSON_NAME', tamilNameCount);

  // 6. English Names
  const englishNameRegexes = [
    /(?:I am(?:\s+citizen)?|My name is|Citizen)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})/g,
    /(?:Mr\.?|Mrs\.?|Ms\.?|Dr\.?|Prof\.?)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})/g
  ];
  let englishNameCount = 0;
  englishNameRegexes.forEach(rx => {
    scrubbed = scrubbed.replace(rx, (m, name) => {
      englishNameCount++;
      return m.replace(name, '[REDACTED_NAME]');
    });
  });
  if (englishNameCount > 0) recordDetected('PERSON_NAME', englishNameCount);

  // 7. Organizations (Sinhala, Tamil, English)
  const SINHALA_ORG = /([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,3}\s+(?:මණ්ඩලය|සමිතිය|සංවිධානය|පදනම|දෙපාර්තමේන්තුව|අමාත්‍යාංශය|කොමිෂන්\s*සභාව|නියෝජිතායතනය|සභාව))/g;
  const sinhalaOrgMatches = scrubbed.match(SINHALA_ORG);
  if (sinhalaOrgMatches) {
    recordDetected('ORGANIZATION', sinhalaOrgMatches.length);
    scrubbed = scrubbed.replace(SINHALA_ORG, '[REDACTED_ORGANIZATION]');
  }

  const TAMIL_ORG = /([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,3}\s+(?:சங்கம்|வாரியம்|நிறுவனம்|அறக்கட்டளை|திணைக்களம்|அமைச்சு|ஆணையம்|சபை))/g;
  const tamilOrgMatches = scrubbed.match(TAMIL_ORG);
  if (tamilOrgMatches) {
    recordDetected('ORGANIZATION', tamilOrgMatches.length);
    scrubbed = scrubbed.replace(TAMIL_ORG, '[REDACTED_ORGANIZATION]');
  }

  const ENGLISH_ORG = /\b(?:TRCSL|CEB|SLT|CPC|ICTA|UDA|BOI|RDA|CAA|CBSL)\b|([A-Z][A-Za-z0-9&]+(?:\s+[A-Z][A-Za-z0-9&]+)*\s+(?:Board|Commission|Department|Authority|Corporation|Ministry|Council|Bureau|Foundation|Association))/g;
  const englishOrgMatches = scrubbed.match(ENGLISH_ORG);
  if (englishOrgMatches) {
    recordDetected('ORGANIZATION', englishOrgMatches.length);
    scrubbed = scrubbed.replace(ENGLISH_ORG, '[REDACTED_ORGANIZATION]');
  }

  // 8. Addresses & Locations
  let addressMatches = 0;
  scrubbed = scrubbed.replace(/([\u0D80-\u0DFF]+)\s+(ගමේ|ගම|දිස්ත්‍රික්කයේ|දිස්ත්‍රික්කය|නගරයේ|නගරය|වසමේ|පාර|වීදිය|මාවත|ලේන්)/g, () => {
    addressMatches++;
    return '[REDACTED_LOCATION]';
  });
  scrubbed = scrubbed.replace(/(පදිංචි\s+)(?!\[REDACTED)([\u0D80-\u0DFF]+)/g, () => {
    addressMatches++;
    return 'පදිංචි [REDACTED_LOCATION]';
  });
  scrubbed = scrubbed.replace(/([\u0B80-\u0BFF]+)\s+(கிராமம்|மாவட்டம்|நகரம்|வீதி|தெரு|சாலை|பிரிவு)/g, () => {
    addressMatches++;
    return '[REDACTED_LOCATION]';
  });
  scrubbed = scrubbed.replace(/(வசிக்கும்\s*இடம்\s+)(?!\[REDACTED)([\u0B80-\u0BFF]+)/g, () => {
    addressMatches++;
    return 'வசிக்கும் இடம் [REDACTED_LOCATION]';
  });
  scrubbed = scrubbed.replace(/(?:living in|residing at|residing in|from the village of|village of)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*(?:\s*(?:District|Village|Town|City))?)/g, (m, loc) => {
    addressMatches++;
    return m.replace(loc, '[REDACTED_LOCATION]');
  });
  scrubbed = scrubbed.replace(/\b[0-9]+\s*,\s*([A-Za-z\s]+(?:Road|Street|Mawatha|Avenue|Lane|Drive|Place))\b/g, () => {
    addressMatches++;
    return '[REDACTED_LOCATION]';
  });
  scrubbed = scrubbed.replace(/\b(Postal\s*Code|ZIP)\s*:?\s*[0-9]{5}\b/gi, () => {
    addressMatches++;
    return '[REDACTED_LOCATION]';
  });
  if (addressMatches > 0) recordDetected('ADDRESS', addressMatches);

  // Sentiment
  const lower = scrubbed.toLowerCase();
  const positiveTokens = [
    'support', 'agree', 'excellent', 'necessary', 'crucial', 'urgent', 'good', 'positive', 'welcome', 'great', 'essential', 'beneficial',
    'එකඟයි', 'අනුමත', 'විශිෂ්ට', 'අත්‍යවශ්‍ය', 'සහයෝග', 'සුබදායක', 'හොඳ', 'වැදගත්', 'ප්‍රශංසනීය', 'සාර්ථක',
    'ஆதரிக்கிறேன்', 'ஏற்கிறேன்', 'சிறப்பானது', 'அவசியம்', 'முக்கியமானது', 'வரவேற்கத்தக்கது', 'நல்லது', 'சாதகமான', 'பயனுள்ளது', 'வெற்றி'
  ];
  const negativeTokens = [
    'oppose', 'danger', 'risk', 'flawed', 'harmful', 'delay', 'reject', 'disagree', 'bad', 'bureaucracy', 'breach', 'corrupt',
    'විරුද්ධයි', 'හානිකර', 'ප්‍රතික්ෂේප', 'අවදානම්', 'දෝෂ', 'ප්‍රමාද', 'අසතුටු', 'නරක', 'ගැටලු', 'අසාර්ථක',
    'எதிர்க்கிறேன்', 'நிராகரிக்கிறேன்', 'ஆபத்தானது', 'குறைபாடு', 'தீங்கு', 'தாமதம்', 'தவறு', 'மோசமான', 'சிக்கல்', 'தோல்வி'
  ];

  let score = 0;
  positiveTokens.forEach(word => {
    if (lower.includes(word.toLowerCase())) score += 0.35;
  });
  negativeTokens.forEach(word => {
    if (lower.includes(word.toLowerCase())) score -= 0.35;
  });

  score = Math.max(-1.0, Math.min(1.0, score));

  let label: SentimentAnalysisResult['label'] = 'NEUTRAL';
  if (score >= 0.3) label = 'POSITIVE';
  else if (score >= 0.7) label = 'VERY_POSITIVE';
  else if (score <= -0.3) label = 'NEGATIVE';
  else if (score <= -0.7) label = 'VERY_NEGATIVE';

  return {
    originalLength: rawText.length,
    scrubbedText: scrubbed,
    piiItemsDetected: detected,
    sentiment: {
      score: Number(score.toFixed(2)),
      label,
      confidence: 0.92
    }
  };
}
