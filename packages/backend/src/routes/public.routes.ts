/**
 * E-Lanka Digital Democracy Platform
 * Public Discovery & Edge Sync Routes
 *
 * Serves zero-PII aggregated JSON payloads for edge CDN caching
 * and external LMS routing context cards pointing to www.cslk.org.
 */

import { Router, Request, Response } from 'express';
import { DatabaseStore } from '../db/store';
import { isSupabaseConfigured, testSupabaseConnection } from '../db/supabase';

export const publicRouter = Router();

/**
 * Public Zero-PII Aggregates for Edge Delivery
 */
publicRouter.get('/aggregates/:policyId', (req: Request, res: Response): void => {
  const store = DatabaseStore.getInstance();
  const aggregate = store.getPublicAggregate(req.params.policyId);

  if (!aggregate) {
    res.status(404).json({ error: 'Public aggregate not yet generated for this consultation' });
    return;
  }

  // Set HTTP caching headers for CDN edge performance
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
  res.json({ data: aggregate });
});

/**
 * LMS Context Cards linking to www.cslk.org
 */
publicRouter.get('/lms-context', (req: Request, res: Response): void => {
  res.json({
    portalName: 'Community Solutions Lanka (CSLK)',
    portalUrl: 'https://www.cslk.org',
    featuredCourses: [
      {
        id: 'LMS-CSLK-DDR',
        title: {
          en: 'Digital Democracy and Rights',
          si: 'ඩිජිටල් ප්‍රජාතන්ත්‍රවාදය සහ අයිතිවාසිකම්',
          ta: 'டிஜிட்டல் ஜனநாயகம் மற்றும் உரிமைகள்'
        },
        duration: 'Free • 3 Hours • Self-Paced • Sinhala / தமிழ் / English • Automated E-Certificate',
        level: 'Sri Lankan Youth & Citizens (Ages 15–35)',
        badgeUrl: 'https://www.cslk.org/badges/digital-democracy-rights.png',
        enrollUrl: 'https://www.cslk.org',
        modules: [
          'Module 1: Digital Democracy and Civic Literacy',
          'Module 2: Digital Safety, Privacy, and Sri Lanka’s Legal Framework',
          'Module 3: Practical Use of the E-Lanka Platform and Policy Advocacy'
        ],
        youthChampionsHighlight: 'Top graduates nationwide can apply for CSLK’s manually vetted Top 10 Youth Champions cohort and Hybrid Leadership Training Program.'
      }
    ]
  });
});

/**
 * System Health & Security Metrics
 */
publicRouter.get('/health', async (req: Request, res: Response): Promise<void> => {
  const dbStatus = isSupabaseConfigured()
    ? await testSupabaseConnection()
    : { connected: false, mode: 'TRANSACTIONAL_FLE_MEMORY_ADAPTER' };

  res.json({
    status: 'ONLINE',
    platform: 'E-Lanka Digital Democracy Platform',
    version: '2026.3.0-V3',
    pdpaCompliance: 'Sri Lanka PDPA No. 9 of 2022 (Compliant)',
    encryptionStandard: 'AES-256-GCM Application Layer (FLE)',
    blindIndexing: 'HMAC-SHA256 (Salted)',
    totpStandard: 'RFC 6238 Compliant (Google Authenticator / FreeOTP)',
    database: {
      provider: isSupabaseConfigured() ? 'Supabase PostgreSQL (Cloud)' : 'In-Memory Encrypted Store (Fallback)',
      ...dbStatus
    },
    timestamp: new Date().toISOString()
  });
});

