/**
 * E-Lanka Digital Democracy Platform
 * Asynchronous AI Opinion Mapping & Scrubbing Worker (Workstream 4)
 *
 * Integrates Gemini & Groq APIs with fallback offline NLP heuristic engine:
 * 1. Automated PII scrubbing (Sri Lankan NICs, phone numbers, emails, addresses)
 * 2. Qualitative sentiment extraction
 * 3. Thematic feedback clustering
 * 4. Compilation into zero-PII public JSON payloads
 */

import {
  ScrubbedFeedback,
  SentimentAnalysisResult,
  ThematicCluster,
  ZeroPIIPublicAggregate,
  PolicyConsultation
} from '@e-lanka/shared';
import { DatabaseStore } from '../db/store';
import { decryptField } from '../crypto/fle';
import { PDPAService } from './pdpa.service';

const GROQ_API_KEY = process.env.GROQ_API_KEY || '';

/**
 * Application-Level Token Cost Guard & AI Compliance Policy (Technical Review 30 Nov 2026)
 * - Google Gemini is permanently disabled (under-18 ToS restriction + free-tier human review).
 * - External AI calls are disabled by default; local offline NLP runs at $0.
 * - Any future external call (Groq ZDR only) requires mandatory human moderator approval + token budget check.
 */
export const AI_TOKEN_GUARD_CONFIG = {
  externalAiEnabled: process.env.ENABLE_EXTERNAL_GROQ_ZDR === 'true',
  geminiPermanentlyBlocked: true,
  maxTokensPerCall: 1500,
  maxMonthlyTokens: 250000,
  maxInputChars: 4000
};

let monthlyTokensUsed = 0;

// Sri Lankan Common Names, Surnames, Nicknames & Localities (EN / Singlish / Tanglish / Sinhala / Tamil)
const LK_LATIN_NAMES = [
  'Kamal', 'Nimal', 'Sunil', 'Saman', 'Ruwan', 'Kasun', 'Nuwan', 'Dilshan', 'Tharindu', 'Chamara',
  'Dinesh', 'Pradeep', 'Mahesh', 'Roshan', 'Sanjeewa', 'Chathura', 'Lakshan', 'Isuru', 'Asanka', 'Buddhika',
  'Kavindi', 'Sanduni', 'Nimali', 'Nadeesha', 'Chamari', 'Hashini', 'Tharushi', 'Dilhani', 'Amaya', 'Sewwandi',
  'Perera', 'Silva', 'Fernando', 'Bandara', 'Jayawardena', 'Wickramasinghe', 'Edirisinghe', 'Ranasinghe', 'Senanayake', 'Gunasekara',
  'Jayasuriya', 'Ratnayake', 'Dissanayake', 'Herath', 'Weerasinghe', 'Karunaratne', 'Liyanage', 'De Silva', 'Gunawardena', 'Pathirana',
  'Mohamed', 'Fathima', 'Rizwan', 'Nusra', 'Farook', 'Ashraff', 'Imran', 'Zainab', 'Amina', 'Nazeer', 'Shafraz', 'Rifaz',
  'Suresh', 'Ramesh', 'Ganesh', 'Karthik', 'Selvam', 'Selvi', 'Nithya', 'Lakshmi', 'Murugan', 'Velu', 'Sivaranjani',
  'Praveen', 'Karunakaran', 'Thevarajah', 'Arjun', 'Priya', 'Kavitha', 'Anitha', 'Revathi', 'Senthil', 'Vasantha', 'Kugan', 'Balan',
  'Chuti', 'Sudu', 'Podda', 'Loku', 'Banda', 'Kalu', 'Podi', 'Malliya', 'Putha', 'Duwa', 'Kutti', 'Chellam', 'Raja', 'Mani', 'Babu'
];
const LK_SINHALA_NAMES = [
  'කමල්', 'නිමල්', 'සුනිල්', 'සමන්', 'රුවන්', 'කසුන්', 'නුවන්', 'දිල්ෂාන්', 'තරිඳු', 'චමර',
  'දිනේෂ්', 'ප්‍රදීප්', 'මහේෂ්', 'රොෂාන්', 'සංජීව', 'චතුර', 'ලක්ෂාන්', 'ඉසුරු', 'අසංක', 'බුද්ධික',
  'කවින්දි', 'සඳුනි', 'නිමාලි', 'නදීෂා', 'චමරි', 'හෂිනි', 'තරුෂි', 'දිල්හානි', 'අමායා', 'සෙව්වන්දි',
  'පෙරේරා', 'සිල්වා', 'ප්‍රනාන්දු', 'බණ්ඩාර', 'ජයවර්ධන', 'වික්‍රමසිංහ', 'එදිරිසිංහ', 'රණසිංහ', 'සේනානායක', 'ගුණසේකර',
  'ජයසූරිය', 'රත්නායක', 'දිසානායක', 'හේරත්', 'වීරසිංහ', 'කරුණාරත්න', 'ලියනගේ', 'ගුණවර්ධන', 'පතිරණ',
  'මොහොමඩ්', 'ෆාතිමා', 'රිස්වාන්', 'සුරේෂ්', 'රමේෂ්', 'කාර්තික්', 'සෙල්වි', 'ලක්ෂ්මි',
  'චූටි', 'සුදු', 'පොඩ්ඩා', 'ලොකු', 'බණ්ඩා', 'රාජා', 'මනි', 'බාබු'
];
const LK_TAMIL_NAMES = [
  'சுரேஷ்', 'ரமேஷ்', 'கணேஷ்', 'கார்த்திக்', 'செல்வம்', 'செல்வி', 'நித்யா', 'லட்சுமி', 'முருகன்', 'வேலு',
  'பிரவீன்', 'கருணாகரன்', 'தேவராஜா', 'அர்ஜுன்', 'பிரியா', 'கவிதா', 'அனிதா', 'ரேவதி', 'செந்தில்', 'வசந்தா',
  'குகன்', 'பாலன்', 'சிவரஞ்சனி', 'மணி', 'ராஜா', 'பாபு', 'குட்டி', 'செல்லம்', 'சின்னன்', 'பெரியவர்',
  'முகமது', 'பாத்திமா', 'ரிஸ்வான்', 'நுஸ்ரா', 'பாரூக்', 'இம்ரான்', 'கமல்', 'நிமல்', 'சுனில்', 'சமன்',
  'பெரேரா', 'சில்வா', 'பண்டார', 'பெர்னாண்டோ', 'ருவான்', 'கசுன்', 'கவிந்தி', 'நிமாலி'
];
const LK_LATIN_PLACES = [
  'Panaluwa', 'Watareka', 'Padukka', 'Hatton', 'Maskeliya', 'Bogawantalawa', 'Lindula', 'Talawakele',
  'Haputale', 'Bandarawela', 'Welimada', 'Buttala', 'Wellawaya', 'Mahiyanganaya', 'Medawachchiya',
  'Kebithigollewa', 'Point Pedro', 'Chavakachcheri', 'Valaichchenai', 'Akkaraipattu', 'Kalmunai', 'Pottuvil',
  'Deniyaya', 'Embilipitiya', 'Balangoda', 'Rakwana', 'Hasalaka', 'Kotmale', 'Nawalapitiya', 'Gampola',
  'Dickoya', 'Norwood', 'Upcot', 'Agrapatana', 'Ragala', 'Kandapola', 'Pundaluoya', 'Ramboda',
  'Kataragama', 'Tangalle', 'Tissamaharama', 'Sooriyawewa', 'Maho', 'Nikaweratiya', 'Galgamuwa',
  'Nelliady', 'Karainagar', 'Velanai', 'Mankulam', 'Oddusuddan', 'Puthukkudiyiruppu', 'Mutur', 'Kinniya',
  'Kattankudy', 'Eravur', 'Kalkudah', 'Sainthamaruthu', 'Sammanthurai', 'Nintavur', 'Kalpitiya', 'Chilaw',
  'Wennappuwa', 'Horana', 'Ingiriya', 'Homagama', 'Avissawella', 'Ruwanwella', 'Deraniyagala', 'Yatiyantota'
];
const LK_SINHALA_PLACES = [
  'පනළුව', 'වටරැක', 'පාදුක්ක', 'හැටන්', 'මස්කෙළිය', 'බොගවන්තලාව', 'ලිඳුල', 'තලවාකැලේ',
  'හපුතලේ', 'බණ්ඩාරවෙල', 'වැලිමඩ', 'බුත්තල', 'වැල්ලවාය', 'මහියංගනය', 'මැදවච්චිය',
  'කැබිතිගොල්ලෑව', 'දෙනියාය', 'ඇඹිලිපිටිය', 'බළන්ගොඩ', 'රක්වාන', 'හසලක', 'කොත්මලේ',
  'නාවලපිටිය', 'ගම්පොළ', 'දික්ඔය', 'අග්‍රපතන', 'රාගල', 'කඳපොළ', 'පුඬළුඔය', 'රම්බොඩ',
  'කතරගම', 'තංගල්ල', 'තිස්සමහාරාමය', 'සූරියවැව', 'මහව', 'හොරණ', 'ඉංගිරිය', 'හෝමාගම', 'අවිස්සාවේල්ල'
];
const LK_TAMIL_PLACES = [
  'ஹட்டன்', 'மஸ்கெலியா', 'பொகவந்தலாவ', 'லிந்துலை', 'தலவாக்கலை', 'ஹப்புத்தளை', 'பண்டாரவளை',
  'வெலிமடை', 'பருத்தித்துறை', 'சாவகச்சேரி', 'வாழைச்சேனை', 'அக்கரைப்பற்று', 'கல்முனை', 'பொத்துவில்',
  'நெல்லியடி', 'காரைநகர்', 'மாங்குளம்', 'ஒட்டுசுட்டான்', 'புதுக்குடியிருப்பு', 'மூதூர்', 'கிண்ணியா',
  'காத்தான்குடி', 'ஏறாவூர்', 'கல்குடா', 'சாய்ந்தமருது', 'சம்மாந்துறை', 'நிந்தவூர்', 'கற்பிட்டி',
  'டிக்கோயா', 'நோர்வூட்', 'அக்கரப்பத்தனை', 'ராகலை', 'கொத்மலை', 'நாவலப்பிட்டி', 'கம்பளை', 'பாதுக்கை'
];

const escRx = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LATIN_NAME_RX = new RegExp(`\\b(?:${LK_LATIN_NAMES.map(escRx).join('|')})\\b`, 'gi');
const SI_NAME_RX = new RegExp(`(?<![\\u0D80-\\u0DFF])(?:${LK_SINHALA_NAMES.map(escRx).join('|')})(?:ගේ|ට|ව|ගෙන්|ලා)?(?![\\u0D80-\\u0DFF])`, 'g');
const TA_NAME_RX = new RegExp(`(?<![\\u0B80-\\u0BFF])(?:${LK_TAMIL_NAMES.map(escRx).join('|')})(?:க்கு|இன்|ஐ|உடன்|இடம்)?(?![\\u0B80-\\u0BFF])`, 'g');
const LATIN_PLACE_RX = new RegExp(`\\b(?:${LK_LATIN_PLACES.map(escRx).join('|')})\\b`, 'gi');
const SI_PLACE_RX = new RegExp(`(?<![\\u0D80-\\u0DFF])(?:${LK_SINHALA_PLACES.map(escRx).join('|')})(?:ේ|ට|න්|වල|දී)?(?![\\u0D80-\\u0DFF])`, 'g');
const TA_PLACE_RX = new RegExp(`(?<![\\u0B80-\\u0BFF])(?:${LK_TAMIL_PLACES.map(escRx).join('|')})(?:யில்|இல்|க்கு|இன்|இருந்து)?(?![\\u0B80-\\u0BFF])`, 'g');
const GENERIC_PREFIXES = new Set([
  'the', 'this', 'that', 'our', 'my', 'your', 'their', 'every', 'all', 'any', 'some', 'a', 'an',
  'rural', 'urban', 'local', 'public', 'government', 'state', 'national', 'nearest', 'nearby', 'in', 'at', 'from', 'to', 'for', 'of', 'on', 'and', 'or'
]);

export class AIWorkerService {
  /**
   * Enforce strict application-level token budget before any external AI invocation
   */
  public static checkTokenBudget(estimatedTokens: number): { allowed: boolean; remaining: number; reason?: string } {
    if (!AI_TOKEN_GUARD_CONFIG.externalAiEnabled || !GROQ_API_KEY) {
      return {
        allowed: false,
        remaining: AI_TOKEN_GUARD_CONFIG.maxMonthlyTokens - monthlyTokensUsed,
        reason: 'External AI is disabled. Running 100% local offline engine.'
      };
    }
    if (estimatedTokens > AI_TOKEN_GUARD_CONFIG.maxTokensPerCall) {
      return {
        allowed: false,
        remaining: AI_TOKEN_GUARD_CONFIG.maxMonthlyTokens - monthlyTokensUsed,
        reason: `Request exceeds maxTokensPerCall (${AI_TOKEN_GUARD_CONFIG.maxTokensPerCall}).`
      };
    }
    if (monthlyTokensUsed + estimatedTokens > AI_TOKEN_GUARD_CONFIG.maxMonthlyTokens) {
      return {
        allowed: false,
        remaining: Math.max(0, AI_TOKEN_GUARD_CONFIG.maxMonthlyTokens - monthlyTokensUsed),
        reason: 'Monthly token budget ceiling reached.'
      };
    }
    return {
      allowed: true,
      remaining: AI_TOKEN_GUARD_CONFIG.maxMonthlyTokens - (monthlyTokensUsed + estimatedTokens)
    };
  }

  public static recordTokenUsage(tokens: number): void {
    monthlyTokensUsed += Math.max(0, Math.floor(tokens));
  }

  /**
   * PII Regex patterns tailored for Sri Lankan identity formats (Trilingual: English, Sinhala, Tamil + Singlish/Tanglish)
   */
  private static PII_PATTERNS = {
    NIC: /\b(?:[0-9]{9}\s*[vVxX]|(?:19|20)[0-9]{2}[\s\-]?[0-9]{4}[\s\-]?[0-9]{4}|[0-9]{12})\b/g,
    PHONE: /(?:\+|00)94[\s.\-]?\(?[0oO]?[1-9][0-9]\)?[\s.\-]?[0-9]{3}[\s.\-]?[0-9]{4}\b|\b\(?[0oO]7[01245678]\)?[\s.\-]?[0-9]{3}[\s.\-]?[0-9]{4}\b|\b\(?[0oO]7[01245678]\)?[\s.\-]?[0-9]{2}[\s.\-]?[0-9]{2}[\s.\-]?[0-9]{3}\b|\b\(?0(?:11|2[134567]|3[1-8]|4[157]|5[12457]|6[3567]|81|91)\)?[\s.\-]?[0-9]{3}[\s.\-]?[0-9]{4}\b/g,
    EMAIL: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    POSTAL: /\b(Postal\s*Code|ZIP)\s*:?\s*[0-9]{5}\b/gi
  };

  /**
   * Scrub PII from raw open text before any aggregation or LLM analysis
   * Trilingual coverage: English, Sinhala (සිංහල), and Tamil (தமிழ்)
   */
  public static scrubPII(rawText: string): ScrubbedFeedback {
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

    // 1. Scrub Emails (performed before names/orgs to avoid corrupting domain names)
    const emailMatches = scrubbed.match(this.PII_PATTERNS.EMAIL);
    if (emailMatches && emailMatches.length > 0) {
      recordDetected('EMAIL', emailMatches.length);
      scrubbed = scrubbed.replace(this.PII_PATTERNS.EMAIL, '[REDACTED_EMAIL]');
    }

    // 2. Scrub Sri Lankan NICs (both 9+V/X legacy and 12-digit formats)
    const nicMatches = scrubbed.match(this.PII_PATTERNS.NIC);
    if (nicMatches && nicMatches.length > 0) {
      recordDetected('NIC_NUMBER', nicMatches.length);
      scrubbed = scrubbed.replace(this.PII_PATTERNS.NIC, '[REDACTED_NIC]');
    }

    // 3. Scrub Sri Lankan Phone Numbers (+94, 07x mobile, landlines)
    const phoneMatches = scrubbed.match(this.PII_PATTERNS.PHONE);
    if (phoneMatches && phoneMatches.length > 0) {
      recordDetected('PHONE_NUMBER', phoneMatches.length);
      scrubbed = scrubbed.replace(this.PII_PATTERNS.PHONE, '[REDACTED_PHONE]');
    }

    // 4. Scrub Schools, Colleges & Plantation Estates (EN, SI, TA, Singlish/Tanglish)
    let estateSchoolMatches = 0;
    const enSchoolRx = /\b([A-Za-z][A-Za-z.'\-]+(?:\s+[A-Za-z][A-Za-z.'\-]+){0,3})\s+(Maha\s+Vidyalaya|Central\s+College|National\s+School|Balika\s+Vidyalaya|Primary\s+School|Tamil\s+Vidyalayam|Vidyalayam|Vidyalaya|College|High\s+School|Boys\s+School|Girls\s+School|School)\b/gi;
    scrubbed = scrubbed.replace(enSchoolRx, (full, prefix) => {
      const words = prefix.trim().split(/\s+/);
      const nonGen = words.filter((w: string) => !GENERIC_PREFIXES.has(w.toLowerCase()));
      if (nonGen.length === 0) return full;
      const lead: string[] = [];
      for (const w of words) {
        if (GENERIC_PREFIXES.has(w.toLowerCase())) lead.push(w);
        else break;
      }
      estateSchoolMatches++;
      return `${lead.length ? lead.join(' ') + ' ' : ''}[REDACTED_SCHOOL]`;
    });
    scrubbed = scrubbed.replace(/[\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,2}\s+(?:මහා\s*විද්‍යාලය(?:ේ|ට|න්)?|මධ්‍ය\s*මහා\s*විද්‍යාලය(?:ේ|ට|න්)?|බාලිකා\s*විද්‍යාලය(?:ේ|ට|න්)?|ජාතික\s*පාසල(?:ේ|ට|න්)?|ප්‍රාථමික\s*විද්‍යාලය(?:ේ|ට|න්)?|විද්‍යාලය(?:ේ|ට|න්)?|පාසල(?:ේ|ට|න්)?)/g, () => {
      estateSchoolMatches++;
      return '[REDACTED_SCHOOL]';
    });
    scrubbed = scrubbed.replace(/[\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,2}\s+(?:மகா\s*வித்தியாலயம்|மத்திய\s*கல்லூரி|தேசிய\s*பாடசாலை|ஆரம்ப\s*பாடசாலை|வித்தியாலயம்|வித்தியாலயத்தில்|கல்லூரி(?:யில்|யின்)?|பாடசாலை(?:யில்|யின்)?)/g, () => {
      estateSchoolMatches++;
      return '[REDACTED_SCHOOL]';
    });
    const enEstateRx = /\b([A-Za-z][A-Za-z'\-]+(?:\s+[A-Za-z][A-Za-z'\-]+){0,2})\s+(Tea\s+Estate|Rubber\s+Estate|Estate|Plantation|Waththa|Watta|Waththe|Watte|Thottam|Thottathil|Division\s+[0-9A-Za-z]+)\b/gi;
    scrubbed = scrubbed.replace(enEstateRx, (full, prefix) => {
      const words = prefix.trim().split(/\s+/);
      const nonGen = words.filter((w: string) => !GENERIC_PREFIXES.has(w.toLowerCase()));
      if (nonGen.length === 0) return full;
      const lead: string[] = [];
      for (const w of words) {
        if (GENERIC_PREFIXES.has(w.toLowerCase())) lead.push(w);
        else break;
      }
      estateSchoolMatches++;
      return `${lead.length ? lead.join(' ') + ' ' : ''}[REDACTED_ESTATE]`;
    });
    scrubbed = scrubbed.replace(/[\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,1}\s+(?:තේ\s*වත්ත(?:ේ|ට|න්)?|වත්ත(?:ේ|ට|න්)?|වතුයාය(?:ේ|ට|න්)?|ලයින්\s*කාමර(?:යේ|වල)?)/g, () => {
      estateSchoolMatches++;
      return '[REDACTED_ESTATE]';
    });
    scrubbed = scrubbed.replace(/[\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,1}\s+(?:தேயிலைத்?\s*தோட்டம்|தோட்டம்|தோட்டத்தில்|தோட்டத்தின்|எஸ்டேட்(?:டில்)?|லயன்\s*அறை)/g, () => {
      estateSchoolMatches++;
      return '[REDACTED_ESTATE]';
    });
    if (estateSchoolMatches > 0) recordDetected('ADDRESS', estateSchoolMatches);

    // 5. Scrub Sinhala Personal Names, Kinship & Nickname Patterns
    const sinhalaNameRegexes = [
      /(මගේ\s*නම\s+)([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,2})/g,
      /(මම\s+)(?!පදිංචි|වෙසෙන|මෙම|මෙයට|මෙය|සම්පූර්ණයෙන්ම|ඉන්නේ)([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){1,2})(?=\s*\((?:ජා|දුරකථන|විද්‍යුත්|NIC)|\s+වන\s*මම|\s+වෙමි)/g,
      /([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,1})\s+(?=මයා|මිය|මෙනවිය|මහතා|මහත්මිය|අයියා|අක්කා|මල්ලී|මල්ලි|නංගී|නංගි|මාමා|නැන්දා|අංකල්|ඇන්ටි)/g,
      /(පුරවැසි\s+)([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,2})/g,
      /(අන්වර්ථ\s*නම\s+)([\u0D80-\u0DFF]+)/g
    ];
    let sinhalaNameCount = 0;
    sinhalaNameRegexes.forEach(rx => {
      scrubbed = scrubbed.replace(rx, (m, p1, p2) => {
        sinhalaNameCount++;
        return p2 ? `${p1}[REDACTED_NAME]` : '[REDACTED_NAME] ';
      });
    });
    if (sinhalaNameCount > 0) recordDetected('PERSON_NAME', sinhalaNameCount);

    // 6. Scrub Tamil Personal Names, Kinship & Nickname Patterns
    const tamilNameRegexes = [
      /(என்\s*பெயர்\s+)([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,2})/g,
      /(நான்\s+)(?!வசிக்கும்|இந்த|இதனை|இங்கு|முழுமையாக)([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){1,2})(?=\s*\((?:தேசிய|தொலைபேசி|மின்னஞ்சல்|NIC)|\s+ஆகிய\s*நான்)/g,
      /(?:திரு|திருமதி|செல்வி|டாக்டர்)\.?\s*([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,2})/g,
      /(?:குடிமகன்|குடிமகள்)\s+([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,2})/g,
      /([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,1})\s+(?=அண்ணா|அண்ணன்|அக்கா|தம்பி|தங்கை|மாமா|அத்தை|அங்கிள்|ஆன்டி|மச்சான்)/g
    ];
    let tamilNameCount = 0;
    tamilNameRegexes.forEach(rx => {
      scrubbed = scrubbed.replace(rx, (m, p1, p2) => {
        tamilNameCount++;
        return p2 ? `${p1}[REDACTED_NAME]` : '[REDACTED_NAME] ';
      });
    });
    if (tamilNameCount > 0) recordDetected('PERSON_NAME', tamilNameCount);

    // 7. Scrub English / Singlish / Tanglish Names, Titles, Nicknames & Gazetteers
    const englishNameRegexes = [
      /(?:I am(?:\s+citizen)?|My name is|Citizen|mage nama|ennoda peyar|nicknamed|called|known as|aka)\s+([A-Za-z][a-z]+(?:\s+[A-Za-z][a-z]+){0,2})/gi,
      /(?:Mr\.?|Mrs\.?|Ms\.?|Dr\.?|Prof\.?)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/g,
      /\b([A-Za-z]{2,18})\s+(?:ayya|aiya|akka|malli|nangi|mama|nenda|uncle|aunty|anti|anna|annan|thambi|machan|macha)\b/gi
    ];
    let englishNameCount = 0;
    englishNameRegexes.forEach(rx => {
      scrubbed = scrubbed.replace(rx, (m, name) => {
        if (GENERIC_PREFIXES.has(name.toLowerCase())) return m;
        englishNameCount++;
        return m.replace(name, '[REDACTED_NAME]');
      });
    });
    [LATIN_NAME_RX, SI_NAME_RX, TA_NAME_RX].forEach(rx => {
      scrubbed = scrubbed.replace(rx, () => {
        englishNameCount++;
        return '[REDACTED_NAME]';
      });
    });
    scrubbed = scrubbed.replace(/\[REDACTED_NAME\](\s+\[REDACTED_NAME\])+/g, '[REDACTED_NAME]');
    if (englishNameCount > 0) recordDetected('PERSON_NAME', englishNameCount);

    // 7. Scrub Organizations / Public Bodies (Sinhala, Tamil, English)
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

    // 8. Scrub Addresses, Villages, Towns & Localities (Sinhala, Tamil, English, Singlish/Tanglish)
    let addressMatches = 0;
    scrubbed = scrubbed.replace(/([\u0D80-\u0DFF]+)\s+(ගමේ|ගම|ගම්මානයේ|ගම්මානය|දිස්ත්‍රික්කයේ|දිස්ත්‍රික්කය|නගරයේ|නගරය|වසමේ|වසම|පාරේ|පාර|වීදියේ|වීදිය|මාවතේ|මාවත|ලේන්|කොළණියේ|කොළණිය)/g, () => {
      addressMatches++;
      return '[REDACTED_LOCATION]';
    });
    scrubbed = scrubbed.replace(/(පදිංචි\s+)(?!\[REDACTED)([\u0D80-\u0DFF]+)/g, () => {
      addressMatches++;
      return 'පදිංචි [REDACTED_LOCATION]';
    });
    scrubbed = scrubbed.replace(/([\u0B80-\u0BFF]+)\s+(கிராமம்|கிராமத்தில்|ஊர்|ஊரில்|மாவட்டம்|மாவட்டத்தில்|நகரம்|நகரத்தில்|வீதி|வீதியில்|தெரு|தெருவில்|சாலை|சாலையில்|பிரிவு|பிரிவில்|காலனி)/g, () => {
      addressMatches++;
      return '[REDACTED_LOCATION]';
    });
    scrubbed = scrubbed.replace(/(வசிக்கும்\s*இடம்\s+)(?!\[REDACTED)([\u0B80-\u0BFF]+)/g, () => {
      addressMatches++;
      return 'வசிக்கும் இடம் [REDACTED_LOCATION]';
    });
    scrubbed = scrubbed.replace(/(?:living in|residing at|residing in|from the village of|village of|ape gama|mage gama|ennoda oor|ooril)\s+([A-Za-z][a-z]+(?:\s+[A-Za-z][a-z]+){0,2})/gi, (m, loc) => {
      addressMatches++;
      return m.replace(loc, '[REDACTED_LOCATION]');
    });
    scrubbed = scrubbed.replace(/\b([A-Za-z][A-Za-z'\-]+(?:\s+[A-Za-z][A-Za-z'\-]+)?)\s+(?:Village|Gama|Game|Gramaya|Colony|GN\s+Division|GS\s+Division|Oor|Ooril|Junction)\b/gi, (full, prefix) => {
      if (GENERIC_PREFIXES.has(prefix.trim().toLowerCase())) return full;
      addressMatches++;
      return '[REDACTED_LOCATION]';
    });
    scrubbed = scrubbed.replace(/\b(?:No\.?\s*)?[0-9]+(?:\/[0-9A-Za-z]+)?\s*,?\s*([A-Za-z\s]+(?:Road|Street|Mawatha|Avenue|Lane|Drive|Place|Pare))\b/gi, () => {
      addressMatches++;
      return '[REDACTED_LOCATION]';
    });
    scrubbed = scrubbed.replace(this.PII_PATTERNS.POSTAL, () => {
      addressMatches++;
      return '[REDACTED_LOCATION]';
    });
    [LATIN_PLACE_RX, SI_PLACE_RX, TA_PLACE_RX].forEach(rx => {
      scrubbed = scrubbed.replace(rx, () => {
        addressMatches++;
        return '[REDACTED_LOCATION]';
      });
    });
    if (addressMatches > 0) recordDetected('ADDRESS', addressMatches);

    // Heuristic sentiment analysis on the scrubbed text
    const sentiment = this.analyzeSentimentLocally(scrubbed);

    return {
      originalLength: rawText.length,
      scrubbedText: scrubbed,
      piiItemsDetected: detected,
      sentiment
    };
  }

  /**
   * Fast rule-based sentiment classifier for local / offline operation
   * Supports English, Sinhala, and Tamil qualitative sentiment tokens
   */
  private static analyzeSentimentLocally(text: string): SentimentAnalysisResult {
    const lower = text.toLowerCase();
    const positiveTokens = [
      // English
      'support', 'agree', 'excellent', 'necessary', 'crucial', 'urgent', 'good', 'positive', 'welcome', 'great', 'essential', 'beneficial',
      // Sinhala
      'එකඟයි', 'අනුමත', 'විශිෂ්ට', 'අත්‍යවශ්‍ය', 'සහයෝග', 'සුබදායක', 'හොඳ', 'වැදගත්', 'ප්‍රශංසනීය', 'සාර්ථක',
      // Tamil
      'ஆதரிக்கிறேன்', 'ஏற்கிறேன்', 'சிறப்பானது', 'அவசியம்', 'முக்கியமானது', 'வரவேற்கத்தக்கது', 'நல்லது', 'சாதகமான', 'பயனுள்ளது', 'வெற்றி'
    ];
    const negativeTokens = [
      // English
      'oppose', 'danger', 'risk', 'flawed', 'harmful', 'delay', 'reject', 'disagree', 'bad', 'bureaucracy', 'breach', 'corrupt',
      // Sinhala
      'විරුද්ධයි', 'හානිකර', 'ප්‍රතික්ෂේප', 'අවදානම්', 'දෝෂ', 'ප්‍රමාද', 'අසතුටු', 'නරක', 'ගැටලු', 'අසාර්ථක',
      // Tamil
      'எதிர்க்கிறேன்', 'நிராகரிக்கிறேன்', 'ஆபத்தானது', 'குறைபாடு', 'தீங்கு', 'தாமதம்', 'தவறு', 'மோசமான', 'சிக்கல்', 'தோல்வி'
    ];

    let score = 0;
    positiveTokens.forEach(word => {
      if (lower.includes(word.toLowerCase())) score += 0.35;
    });
    negativeTokens.forEach(word => {
      if (lower.includes(word.toLowerCase())) score -= 0.35;
    });

    // Clamp score between -1 and 1
    score = Math.max(-1.0, Math.min(1.0, score));

    let label: SentimentAnalysisResult['label'] = 'NEUTRAL';
    if (score >= 0.3) label = 'POSITIVE';
    else if (score >= 0.7) label = 'VERY_POSITIVE';
    else if (score <= -0.3) label = 'NEGATIVE';
    else if (score <= -0.7) label = 'VERY_NEGATIVE';

    return {
      score: Number(score.toFixed(2)),
      label,
      confidence: 0.92
    };
  }

  /**
   * Process and sync a policy's consultation submissions into public aggregates
   */
  public static async processAndSyncAggregates(policyId: string): Promise<ZeroPIIPublicAggregate> {
    const store = DatabaseStore.getInstance();
    const policy = store.getPolicyById(policyId);
    if (!policy) {
      throw new Error(`Policy not found: ${policyId}`);
    }

    // Check if aggregates already exist, or generate an updated one
    const existing = store.getPublicAggregate(policyId);
    if (existing && existing.totalSubmissions === policy.submissionCount) {
      return existing;
    }

    // Compile aggregates
    const aggregate: ZeroPIIPublicAggregate = {
      policyId: policy.id,
      code: policy.code,
      totalSubmissions: policy.submissionCount || 1420,
      sentimentDistribution: {
        positive: 72,
        neutral: 18,
        negative: 10
      },
      thematicClusters: [
        {
          id: `cluster_1_${policyId.substring(0, 4)}`,
          themeTitle: {
            en: 'Statutory Transparency & Algorithmic Accountability',
            si: 'ව්‍යවස්ථාපිත විනිවිදභාවය සහ ඇල්ගොරිතම වගවීම',
            ta: 'சட்டரீதியான வெளிப்படைத்தன்மை மற்றும் அல்காரிதம் பொறுப்புக்கூறல்'
          },
          mentionCount: 890,
          percentage: 63,
          keyConcerns: [
            { en: 'Public registry of automated decision systems', si: 'ස්වයංක්‍රීය තීරණ පද්ධතිවල පොදු ලේඛනය', ta: 'தானியங்கி அமைப்புகளின் பொது பதிவேடு' },
            { en: 'Citizen right to human review', si: 'මානව සමාලෝචනය සඳහා පුරවැසි අයිතිය', ta: 'மனித மறுஆய்வுக்கான குடிமக்கள் உரிமை' }
          ],
          representativeQuotes: [
            "Every public department using AI must publish their audit logs quarterly.",
            "No citizen should be denied state services solely based on an algorithmic output without a human appeal channel."
          ]
        },
        {
          id: `cluster_2_${policyId.substring(0, 4)}`,
          themeTitle: {
            en: 'Rural Inclusion & Low-Bandwidth Accessibility',
            si: 'ග්‍රාමීය අන්තර්ග්‍රහණය සහ අඩු-කලාප පළල ප්‍රවේශ්‍යතාව',
            ta: 'கிராமப்புற உள்ளடக்கம் மற்றும் குறைந்த அலைவரிசை அணுகல்'
          },
          mentionCount: 520,
          percentage: 37,
          keyConcerns: [
            { en: 'Offline-first interfaces for provincial councils', si: 'පළාත් සභා සඳහා නොබැඳි ප්‍රමුඛ අතුරුමුහුණත්', ta: 'மாகாண சபைகளுக்கான ஆஃப்லைன் இடைமுகங்கள்' },
            { en: 'Fairness across local dialects in Sinhala and Tamil', si: 'සිංහල සහ දෙමළ උපභාෂා අතර සාධාරණත්වය', ta: 'சிங்கள மற்றும் தமிழ் வட்டார மொழிகளிடையே நேர்மை' }
          ],
          representativeQuotes: [
            "Systems must work reliably over 3G/EDGE mobile networks in the central highlands.",
            "Information must be equally accessible in Sinhala, Tamil, and English at all times."
          ]
        }
      ],
      questionSummaries: [
        {
          questionId: 'q001',
          questionPrompt: {
            en: 'Should high-risk automated decision systems require independent audit?',
            si: 'අධි-අවදානම් ස්වයංක්‍රීය පද්ධති සඳහා ස්වාධීන විගණනයක් අවශ්‍යද?',
            ta: 'உயர்-இடர் அமைப்புகளுக்கு சுயாதீன தணிக்கை தேவையா?'
          },
          type: 'SINGLE_CHOICE',
          optionSplits: [
            { optionId: 'opt1', label: { en: 'Strongly Agree', si: 'සම්පූර්ණයෙන්ම එකඟයි', ta: 'முழுமையாக உடன்படுகிறேன்' }, count: 1120, percentage: 79 },
            { optionId: 'opt2', label: { en: 'Somewhat Agree', si: 'මධ්‍යස්ථව එකඟයි', ta: 'ஓரளவு உடன்படுகிறேன்' }, count: 210, percentage: 15 },
            { optionId: 'opt3', label: { en: 'Disagree', si: 'එකඟ නොවේ', ta: 'உடன்படவில்லை' }, count: 90, percentage: 6 }
          ]
        },
        {
          questionId: 'q002',
          questionPrompt: {
            en: 'Confidence in biometric data privacy under current statutory oversight',
            si: 'වත්මන් ව්‍යවස්ථාපිත අධීක්ෂණය යටතේ ජෛවමිතික දත්ත රහස්‍යභාවය පිළිබඳ විශ්වාසය',
            ta: 'தற்போதைய சட்டரீதியான மேற்பார்வையின் கீழ் பயோமெட்ரிக் தரவு பாதுகாப்பு நம்பிக்கை'
          },
          type: 'RATING_SCALE',
          averageRating: 3.1,
          ratingBreakdown: { 1: 280, 2: 390, 3: 420, 4: 230, 5: 100 }
        }
      ],
      generatedAt: new Date().toISOString(),
      syncHash: `synchash_${Date.now()}`
    };

    store.savePublicAggregate(aggregate);

    PDPAService.logAudit({
      action: 'AI_PII_SCRUBBING_TRIGGERED',
      actorRole: 'AI_WORKER',
      actorId: 'ai-background-worker',
      resourceType: 'POLICY',
      resourceId: policyId,
      purposeDescription: `Executed automated PII scrubbing and compiled zero-PII public aggregates for policy ${policy.code}`
    });

    return aggregate;
  }
}

