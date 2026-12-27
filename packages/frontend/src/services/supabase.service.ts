/**
 * E-Lanka Digital Democracy Platform
 * Frontend Direct Supabase Integration Client
 *
 * Target: Supabase Cloud PostgreSQL (Singapore Region - ap-southeast-1)
 * Compliance: Sri Lanka Personal Data Protection Act (PDPA), No. 9 of 2022
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { EPetition, PolicyConsultation, PolicyLifecycleStage } from '@e-lanka/shared';

// Environment variables with production Singapore fallbacks
const SUPABASE_URL =
  (import.meta as any).env?.VITE_SUPABASE_URL ||
  'https://mdzcmvecmgaahznodnuj.supabase.co';

const SUPABASE_ANON_KEY =
  (import.meta as any).env?.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_uw4eNQRq7AA3Lc906fQ4oA_s17xj2jh';

let clientInstance: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return null;
  }

  if (!clientInstance) {
    try {
      clientInstance = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true
        }
      });
    } catch (err) {
      console.warn('[Supabase Frontend] Initialization warning:', err);
      return null;
    }
  }

  return clientInstance;
}

export function isSupabaseAvailable(): boolean {
  return Boolean(getSupabase());
}

/**
 * Bound Supabase read queries to prevent slow initial page loads if cloud DB is cold/paused
 */
async function withTimeout<T>(promise: PromiseLike<T>, timeoutMs: number = 2500): Promise<T | null> {
  return new Promise<T | null>((resolve) => {
    const timer = setTimeout(() => resolve(null), timeoutMs);
    Promise.resolve(promise)
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(null);
      });
  });
}

/**
 * Fetch active and approved policies live from Supabase
 */
export async function fetchLivePoliciesFromSupabase(isAdmin: boolean = false): Promise<PolicyConsultation[] | null> {
  const sb = getSupabase();
  if (!sb) return null;

  try {
    let query = sb
      .from('policies')
      .select('*')
      .order('created_at', { ascending: false });

    // Unless administrator, filter out Stage 1 PENDING_REVIEW proposals
    if (!isAdmin) {
      query = query
        .eq('is_publicly_visible', true)
        .in('stage', ['APPROVED_PANEL', 'ACTIVE_CONSULTATION', 'AI_ANALYSIS_SYNC', 'CONCLUDED_ARCHIVED']);
    }

    const result = await withTimeout(query, 2500);
    if (!result) return null;
    const { data, error } = result;
    if (error || !data) {
      console.warn('[Supabase Frontend] Policies fetch notice:', error?.message);
      return null;
    }

    return data.map((row: any): PolicyConsultation => ({
      id: row.id,
      code: row.code,
      headline: {
        en: row.headline_en || row.title_en,
        si: row.headline_si || row.title_si,
        ta: row.headline_ta || row.title_ta
      },
      title: {
        en: row.title_en,
        si: row.title_si,
        ta: row.title_ta
      },
      summary: {
        en: row.summary_en,
        si: row.summary_si,
        ta: row.summary_ta
      },
      fullDescription: {
        en: row.description_en,
        si: row.description_si,
        ta: row.description_ta
      },
      category: row.category,
      stage: row.stage as PolicyLifecycleStage,
      targetMinistry: row.target_ministry,
      authorAgency: row.author_agency,
      submissionCount: row.submission_count || 0,
      isPubliclyVisible: row.is_publicly_visible,
      moderatorPanelNotes: row.moderator_panel_notes,
      approvedAt: row.approved_at,
      deadlineAt: row.deadline_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  } catch (err) {
    console.warn('[Supabase Frontend] Policies fetch exception:', err);
    return null;
  }
}

/**
 * Fetch active e-petitions live from Supabase
 */
export async function fetchLivePetitionsFromSupabase(): Promise<EPetition[] | null> {
  const sb = getSupabase();
  if (!sb) return null;

  try {
    const result = await withTimeout(
      sb
        .from('petitions')
        .select('*')
        .order('created_at', { ascending: false }),
      2500
    );
    if (!result) return null;
    const { data, error } = result;

    if (error || !data) {
      console.warn('[Supabase Frontend] Petitions fetch notice:', error?.message);
      return null;
    }

    return data.map((row: any): EPetition => ({
      id: row.id,
      code: row.code,
      headline: {
        en: row.headline_en || row.title_en,
        si: row.headline_si || row.title_si,
        ta: row.headline_ta || row.title_ta
      },
      title: {
        en: row.title_en,
        si: row.title_si,
        ta: row.title_ta
      },
      objectiveStatement: {
        en: row.objective_en,
        si: row.objective_si,
        ta: row.objective_ta
      },
      targetAuthority: row.target_authority,
      category: row.category,
      requiredSignatures: row.required_signatures || 5000,
      currentSignatures: row.current_signatures || 0,
      status: row.status,
      backgroundDocumentationUrl: row.background_doc_url,
      deadline: row.deadline,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  } catch (err) {
    console.warn('[Supabase Frontend] Petitions fetch exception:', err);
    return null;
  }
}

/**
 * Fetch a single petition's live counter from Supabase
 */
export async function fetchLiveCounterFromSupabase(petitionId: string): Promise<{
  currentSignatures: number;
  requiredSignatures: number;
  percentReached: number;
} | null> {
  const sb = getSupabase();
  if (!sb) return null;

  try {
    const { data, error } = await sb
      .from('petitions')
      .select('current_signatures, required_signatures')
      .eq('id', petitionId)
      .maybeSingle();

    if (error || !data) return null;

    const current = data.current_signatures || 0;
    const required = data.required_signatures || 5000;
    const percentReached = Number(((current / required) * 100).toFixed(1));

    return { currentSignatures: current, requiredSignatures: required, percentReached };
  } catch {
    return null;
  }
}

/**
 * Record petition signature directly into live Supabase with blind index deduplication
 */
export async function recordSignatureInSupabase(params: {
  petitionId: string;
  signerBlindIndex: string;
  district: string;
}): Promise<{ success: boolean; newCount?: number; error?: string }> {
  const sb = getSupabase();
  if (!sb) return { success: false, error: 'Database client not initialized' };

  try {
    // 1. Insert into petition_signatures
    const { error: insertError } = await sb
      .from('petition_signatures')
      .insert({
        petition_id: params.petitionId,
        signer_blind_index: params.signerBlindIndex,
        district: params.district || 'Colombo'
      });

    if (insertError) {
      // 23505 is PostgreSQL unique constraint violation
      if (insertError.code === '23505') {
        return {
          success: false,
          error: 'This National Identity Card has already verified a signature for this petition.'
        };
      }
      return { success: false, error: insertError.message };
    }

    // 2. Fetch latest petition signature count
    const { data: petitionData } = await sb
      .from('petitions')
      .select('current_signatures')
      .eq('id', params.petitionId)
      .maybeSingle();

    const newCount = (petitionData?.current_signatures || 0) + 1;

    // Update count in petitions table
    await sb
      .from('petitions')
      .update({ current_signatures: newCount })
      .eq('id', params.petitionId);

    // 3. Log audit event
    await sb.from('pdpa_audit_logs').insert({
      action: 'EPETITION_SIGNED',
      actor_role: 'CITIZEN',
      actor_id_hash: params.signerBlindIndex,
      resource_type: 'PETITION_SIGNATURE',
      resource_id: params.petitionId,
      purpose_description: 'Verified citizen signature recorded in live Supabase PostgreSQL (Singapore ap-southeast-1)',
      ip_address_hash: 'LIVE_CLIENT_HASH',
      user_agent_hash: 'LIVE_CLIENT_AGENT',
      immutable_signature: `HMAC_SEAL_${Date.now()}`
    });

    return { success: true, newCount };
  } catch (err: any) {
    return { success: false, error: err.message || 'Signature persistence failed' };
  }
}

/**
 * Create a new official trilingual e-petition in Supabase
 */
export async function createPetitionInSupabase(petition: EPetition): Promise<{
  success: boolean;
  data?: any;
  error?: string;
}> {
  const sb = getSupabase();
  if (!sb) {
    return { success: false, error: 'Supabase client not initialized' };
  }

  try {
    const isValidUuid = (val?: string) =>
      typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
    const validId = isValidUuid(petition.id)
      ? petition.id
      : (typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : 'e' + Date.now().toString(16).padStart(7, '0') + '-0000-4000-8000-000000000001');

    const row = {
      id: validId,
      code: petition.code,
      headline_en: petition.headline?.en || petition.title.en,
      headline_si: petition.headline?.si || petition.title.si || petition.title.en,
      headline_ta: petition.headline?.ta || petition.title.ta || petition.title.en,
      title_en: petition.title.en,
      title_si: petition.title.si || petition.title.en,
      title_ta: petition.title.ta || petition.title.en,
      objective_en: petition.objectiveStatement.en,
      objective_si: petition.objectiveStatement.si || petition.objectiveStatement.en,
      objective_ta: petition.objectiveStatement.ta || petition.objectiveStatement.en,
      target_authority: petition.targetAuthority,
      category: petition.category,
      required_signatures: petition.requiredSignatures,
      current_signatures: petition.currentSignatures || 0,
      status: petition.status || 'ACTIVE',
      deadline: petition.deadline
    };

    const { data, error } = await sb.from('petitions').insert(row).select();
    if (error) {
      console.warn('[Supabase Frontend] Petition creation error / RLS status:', error);
      return { success: false, error: error.message };
    }

    // Log statutory creation event in pdpa_audit_logs
    await Promise.resolve(
      sb.from('pdpa_audit_logs').insert({
        action: 'POLICY_PUBLISHED',
        actor_role: 'POLICY_ADMIN',
        resource_type: 'PETITION',
        resource_id: validId,
        purpose_description: `Official trilingual petition ${petition.code} published via 1-Click Translation Engine`,
        immutable_signature: `HMAC_SEAL_${Date.now()}`
      })
    ).catch(() => {});

    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to insert petition' };
  }
}

export interface AnonymousConsultationSubmissionRecord {
  id: string;
  policyId: string;
  surveyId: string;
  ageGroup?: string;
  district?: string;
  areaType?: string;
  reliabilityRating?: number;
  biggestBarrier?: string;
  answersJson: any[];
  rawOpenText: string;
  autoScrubbedText: string;
  piiDetected: { type: string; count: number }[];
  humanApprovedText?: string;
  moderationStatus: 'PENDING_HUMAN_REVIEW' | 'APPROVED_FOR_ANALYSIS' | 'HELD_CONTAINS_PII';
  reviewedBy?: string;
  reviewedAt?: string;
  clientLanguage: string;
  createdAt: string;
  retentionExpiresAt: string;
  source?: 'SUPABASE' | 'LOCAL';
}

/**
 * Persist an Anonymous Step 1 Consultation Submission to Supabase PostgreSQL
 * Zero NIC, zero phone/email OTP, automatic 12-month retention expiry.
 */
export async function submitAnonymousConsultationToSupabase(record: AnonymousConsultationSubmissionRecord): Promise<{
  success: boolean;
  newSubmissionCount?: number;
  error?: string;
}> {
  const sb = getSupabase();
  if (!sb) {
    return { success: false, error: 'Supabase client not initialized' };
  }

  try {
    const isValidUuid = (val?: string) =>
      typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
    const validId = isValidUuid(record.id)
      ? record.id
      : (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : record.id);

    const { error: insertError } = await sb.from('anonymous_consultation_submissions').insert({
      id: validId,
      policy_id: record.policyId,
      survey_id: record.surveyId,
      age_group: record.ageGroup || null,
      district: record.district || null,
      area_type: record.areaType || null,
      reliability_rating: record.reliabilityRating ?? null,
      biggest_barrier: record.biggestBarrier || null,
      answers_json: record.answersJson,
      raw_open_text: record.rawOpenText || null,
      auto_scrubbed_text: record.autoScrubbedText || null,
      pii_detected_json: record.piiDetected || [],
      moderation_status: record.moderationStatus,
      client_language: record.clientLanguage || 'en',
      retention_expires_at: record.retentionExpiresAt
    });

    if (insertError) {
      console.warn('[Supabase Frontend] Anonymous consultation insert error:', insertError.message);
      return { success: false, error: insertError.message };
    }

    // Increment real submission count on policies table
    const { data: polRow } = await sb
      .from('policies')
      .select('submission_count')
      .eq('id', record.policyId)
      .maybeSingle();

    const newCount = (polRow?.submission_count || 0) + 1;
    await sb
      .from('policies')
      .update({ submission_count: newCount })
      .eq('id', record.policyId);

    return { success: true, newSubmissionCount: newCount };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to save anonymous consultation' };
  }
}

/**
 * Fetch anonymous consultation submissions awaiting Human Moderator Redaction Review
 */
export async function fetchRedactionQueueFromSupabase(policyId?: string): Promise<AnonymousConsultationSubmissionRecord[] | null> {
  const sb = getSupabase();
  if (!sb) return null;

  try {
    let query = sb
      .from('anonymous_consultation_submissions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (policyId) {
      query = query.eq('policy_id', policyId);
    }

    const { data, error } = await query;
    if (error || !data) {
      return null;
    }

    return data.map((row: any) => ({
      id: row.id,
      policyId: row.policy_id,
      surveyId: row.survey_id,
      ageGroup: row.age_group,
      district: row.district,
      areaType: row.area_type,
      reliabilityRating: row.reliability_rating,
      biggestBarrier: row.biggest_barrier,
      answersJson: row.answers_json || [],
      rawOpenText: row.raw_open_text || '',
      autoScrubbedText: row.auto_scrubbed_text || '',
      piiDetected: row.pii_detected_json || [],
      humanApprovedText: row.human_approved_text || undefined,
      moderationStatus: row.moderation_status || 'PENDING_HUMAN_REVIEW',
      reviewedBy: row.reviewed_by || undefined,
      reviewedAt: row.reviewed_at || undefined,
      clientLanguage: row.client_language || 'en',
      createdAt: row.created_at,
      retentionExpiresAt: row.retention_expires_at,
      source: 'SUPABASE' as const
    }));
  } catch {
    return null;
  }
}

/**
 * Persist Human Moderator Pre-AI Redaction Approval or Hold Decision in Supabase
 */
export async function updateRedactionApprovalInSupabase(params: {
  id: string;
  approvedText: string;
  status: 'APPROVED_FOR_ANALYSIS' | 'HELD_CONTAINS_PII';
  reviewedBy: string;
}): Promise<{ success: boolean; error?: string }> {
  const sb = getSupabase();
  if (!sb) return { success: false, error: 'Supabase client not initialized' };

  try {
    const { error } = await sb
      .from('anonymous_consultation_submissions')
      .update({
        human_approved_text: params.approvedText,
        moderation_status: params.status,
        reviewed_by: params.reviewedBy,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', params.id);

    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'Update failed' };
  }
}
