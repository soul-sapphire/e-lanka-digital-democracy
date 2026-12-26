/**
 * E-Lanka Digital Democracy Platform — Community Solutions Lanka (CSLK)
 * Upgraded Trilingual Sri Lankan PII Redaction Engine & Token Cost Guard
 *
 * Covers English, Sinhala (සිංහල), Tamil (தமிழ்), and Code-Mixed Singlish/Tanglish:
 * - Sri Lankan NICs (9+V/X legacy & 12-digit modern, including spaced/hyphenated)
 * - Sri Lankan Mobile & Landline Phone Numbers (+94, 0094, 07X, 0XX, spaced/hyphenated/parenthesized)
 * - Email Addresses
 * - Personal Names, Surnames & Sri Lankan Kinship/Nickname Patterns (ayya/akka/anna/malli/etc.)
 * - Plantation Estates, Line Rooms & Divisions (Estate/Watta/වත්ත/தோட்டம்)
 * - Schools, Colleges & Universities (Vidyalaya/College/විද්‍යාලය/பாடசாலை/கல்லூரி)
 * - Villages, Towns, GN Divisions & Street Addresses (Gama/Oor/ගම/கிராமம்)
 * - Organizations & Public Bodies
 *
 * MANDATORY GOVERNANCE RULE (Technical Review 30 Nov 2026):
 * Automated redaction is a FIRST-PASS HIGHLIGHTER ONLY.
 * Mandatory human moderator review MUST occur before any text leaves our servers.
 */

export type PIICategory =
  | 'NIC_NUMBER'
  | 'PHONE_NUMBER'
  | 'EMAIL'
  | 'PERSON_NAME'
  | 'ESTATE_SCHOOL'
  | 'ADDRESS'
  | 'ORGANIZATION';

export interface PIIDetectionCount {
  type: PIICategory;
  count: number;
}

export interface RedactionResult {
  originalLength: number;
  scrubbedText: string;
  piiItemsDetected: PIIDetectionCount[];
  totalRedactions: number;
  requiresHumanReview: boolean;
}

export interface TokenGuardConfig {
  externalAiEnabled: boolean;
  geminiPermanentlyBlocked: boolean;
  maxTokensPerCall: number;
  maxMonthlyTokens: number;
  maxInputChars: number;
  monthlySpendCapUsd: number;
}

export const AI_TOKEN_GUARD: TokenGuardConfig = {
  externalAiEnabled: false,       // Default: 100% local offline engine ($0 cost, zero data leaves server)
  geminiPermanentlyBlocked: true, // Strictly blocked due to Google under-18 ToS & free-tier human review
  maxTokensPerCall: 1500,
  maxMonthlyTokens: 250000,
  maxInputChars: 4000,
  monthlySpendCapUsd: 10
};

// Curated Sri Lankan Common First Names, Surnames & Nicknames (EN / Singlish / Tanglish)
const LK_LATIN_NAMES = [
  'Kamal', 'Nimal', 'Sunil', 'Saman', 'Ruwan', 'Kasun', 'Nuwan', 'Dilshan', 'Tharindu', 'Chamara',
  'Dinesh', 'Pradeep', 'Mahesh', 'Roshan', 'Sanjeewa', 'Chathura', 'Lakshan', 'Isuru', 'Asanka', 'Buddhika',
  'Kavindi', 'Sanduni', 'Nimali', 'Nadeesha', 'Chamari', 'Hashini', 'Tharushi', 'Dilhani', 'Amaya', 'Sewwandi',
  'Anushka', 'Malsha', 'Hiruni', 'Sachini', 'Ishara', 'Upeksha', 'Nethmi', 'Pavithra', 'Shashikala', 'Madhavi',
  'Perera', 'Silva', 'Fernando', 'Bandara', 'Jayawardena', 'Wickramasinghe', 'Edirisinghe', 'Ranasinghe', 'Senanayake', 'Gunasekara',
  'Jayasuriya', 'Ratnayake', 'Dissanayake', 'Herath', 'Weerasinghe', 'Karunaratne', 'Liyanage', 'De Silva', 'Gunawardena', 'Pathirana',
  'Mohamed', 'Fathima', 'Rizwan', 'Nusra', 'Farook', 'Ashraff', 'Imran', 'Zainab', 'Amina', 'Nazeer', 'Shafraz', 'Rifaz',
  'Suresh', 'Ramesh', 'Ganesh', 'Karthik', 'Selvam', 'Selvi', 'Nithya', 'Lakshmi', 'Murugan', 'Velu', 'Sivaranjani',
  'Praveen', 'Karunakaran', 'Thevarajah', 'Arjun', 'Priya', 'Kavitha', 'Anitha', 'Revathi', 'Senthil', 'Vasantha', 'Kugan', 'Balan',
  'Chuti', 'Sudu', 'Podda', 'Loku', 'Banda', 'Kalu', 'Podi', 'Malliya', 'Putha', 'Duwa', 'Kutti', 'Chellam', 'Raja', 'Mani', 'Babu'
];

// Curated Sri Lankan Common Names & Nicknames in Sinhala script
const LK_SINHALA_NAMES = [
  'කමල්', 'නිමල්', 'සුනිල්', 'සමන්', 'රුවන්', 'කසුන්', 'නුවන්', 'දිල්ෂාන්', 'තරිඳු', 'චමර',
  'දිනේෂ්', 'ප්‍රදීප්', 'මහේෂ්', 'රොෂාන්', 'සංජීව', 'චතුර', 'ලක්ෂාන්', 'ඉසුරු', 'අසංක', 'බුද්ධික',
  'කවින්දි', 'සඳුනි', 'නිමාලි', 'නදීෂා', 'චමරි', 'හෂිනි', 'තරුෂි', 'දිල්හානි', 'අමායා', 'සෙව්වන්දි',
  'පෙරේරා', 'සිල්වා', 'ප්‍රනාන්දු', 'බණ්ඩාර', 'ජයවර්ධන', 'වික්‍රමසිංහ', 'එදිරිසිංහ', 'රණසිංහ', 'සේනානායක', 'ගුණසේකර',
  'ජයසූරිය', 'රත්නායක', 'දිසානායක', 'හේරත්', 'වීරසිංහ', 'කරුණාරත්න', 'ලියනගේ', 'ගුණවර්ධන', 'පතිරණ',
  'මොහොමඩ්', 'ෆාතිමා', 'රිස්වාන්', 'සුරේෂ්', 'රමේෂ්', 'කාර්තික්', 'සෙල්වි', 'ලක්ෂ්මි',
  'චූටි', 'සුදු', 'පොඩ්ඩා', 'ලොකු', 'බණ්ඩා', 'රාජා', 'මනි', 'බාබු'
];

// Curated Sri Lankan Common Names & Nicknames in Tamil script
const LK_TAMIL_NAMES = [
  'சுரேஷ்', 'ரமேஷ்', 'கணேஷ்', 'கார்த்திக்', 'செல்வம்', 'செல்வி', 'நித்யா', 'லட்சுமி', 'முருகன்', 'வேலு',
  'பிரவீன்', 'கருணாகரன்', 'தேவராஜா', 'அர்ஜுன்', 'பிரியா', 'கவிதா', 'அனிதா', 'ரேவதி', 'செந்தில்', 'வசந்தா',
  'குகன்', 'பாலன்', 'சிவரஞ்சனி', 'மணி', 'ராஜா', 'பாபு', 'குட்டி', 'செல்லம்', 'சின்னன்', 'பெரியவர்',
  'முகமது', 'பாத்திமா', 'ரிஸ்வான்', 'நுஸ்ரா', 'பாரூக்', 'இம்ரான்', 'கமல்', 'நிமல்', 'சுனில்', 'சமன்',
  'பெரேரா', 'சில்வா', 'பண்டார', 'பெர்னாண்டோ', 'ருவான்', 'கசுன்', 'கவிந்தி', 'நிமாலி'
];

// Specific Sri Lankan Villages, Towns & Estate Localities (EN / Singlish / Tanglish)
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

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const LATIN_NAME_REGEX = new RegExp(`\\b(?:${LK_LATIN_NAMES.map(escapeRegex).join('|')})\\b`, 'gi');
const SINHALA_NAME_REGEX = new RegExp(`(?<![\\u0D80-\\u0DFF])(?:${LK_SINHALA_NAMES.map(escapeRegex).join('|')})(?:ගේ|ට|ව|ගෙන්|ලා)?(?![\\u0D80-\\u0DFF])`, 'g');
const TAMIL_NAME_REGEX = new RegExp(`(?<![\\u0B80-\\u0BFF])(?:${LK_TAMIL_NAMES.map(escapeRegex).join('|')})(?:க்கு|இன்|ஐ|உடன்|இடம்)?(?![\\u0B80-\\u0BFF])`, 'g');

const LATIN_PLACE_REGEX = new RegExp(`\\b(?:${LK_LATIN_PLACES.map(escapeRegex).join('|')})\\b`, 'gi');
const SINHALA_PLACE_REGEX = new RegExp(`(?<![\\u0D80-\\u0DFF])(?:${LK_SINHALA_PLACES.map(escapeRegex).join('|')})(?:ේ|ට|න්|වල|දී)?(?![\\u0D80-\\u0DFF])`, 'g');
const TAMIL_PLACE_REGEX = new RegExp(`(?<![\\u0B80-\\u0BFF])(?:${LK_TAMIL_PLACES.map(escapeRegex).join('|')})(?:யில்|இல்|க்கு|இன்|இருந்து)?(?![\\u0B80-\\u0BFF])`, 'g');

const GENERIC_NON_PROPER_PREFIXES = new Set([
  'the', 'this', 'that', 'our', 'my', 'your', 'their', 'every', 'all', 'any', 'some', 'a', 'an',
  'rural', 'urban', 'local', 'public', 'government', 'state', 'national', 'nearest', 'nearby', 'in', 'at', 'from', 'to', 'for', 'of', 'on', 'and', 'or'
]);

/**
 * First-pass trilingual Sri Lankan PII scrubber (EN / SI / TA / Singlish / Tanglish).
 * Must ALWAYS be paired with mandatory human review before external transmission.
 */
export function scrubSriLankanPII(rawText: string): RedactionResult {
  let scrubbed = rawText || '';
  const detected: PIIDetectionCount[] = [];

  const recordDetected = (type: PIICategory, count: number) => {
    if (count <= 0) return;
    const existing = detected.find((d) => d.type === type);
    if (existing) {
      existing.count += count;
    } else {
      detected.push({ type, count });
    }
  };

  // 1. Emails
  const emailRx = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  const emailMatches = scrubbed.match(emailRx);
  if (emailMatches) {
    recordDetected('EMAIL', emailMatches.length);
    scrubbed = scrubbed.replace(emailRx, '[REDACTED_EMAIL]');
  }

  // 2. Sri Lankan NICs (9+V/X legacy & 12-digit modern, including spaces/hyphens)
  const nicRx = /\b(?:[0-9]{9}\s*[vVxX]|(?:19|20)[0-9]{2}[\s\-]?[0-9]{4}[\s\-]?[0-9]{4}|[0-9]{12})\b/g;
  const nicMatches = scrubbed.match(nicRx);
  if (nicMatches) {
    recordDetected('NIC_NUMBER', nicMatches.length);
    scrubbed = scrubbed.replace(nicRx, '[REDACTED_NIC]');
  }

  // 3. Sri Lankan Phone Numbers (+94, 0094, 07X mobile, 0XX landlines — spaces, hyphens, dots, parens, letter 'o' typo)
  const phonePatterns = [
    /(?:\+|00)94[\s.\-]?\(?[0oO]?[1-9][0-9]\)?[\s.\-]?[0-9]{3}[\s.\-]?[0-9]{4}\b/g,
    /\b\(?[0oO]7[01245678]\)?[\s.\-]?[0-9]{3}[\s.\-]?[0-9]{4}\b/g,
    /\b\(?[0oO]7[01245678]\)?[\s.\-]?[0-9]{2}[\s.\-]?[0-9]{2}[\s.\-]?[0-9]{3}\b/g,
    /\b\(?0(?:11|2[134567]|3[1-8]|4[157]|5[12457]|6[3567]|81|91)\)?[\s.\-]?[0-9]{3}[\s.\-]?[0-9]{4}\b/g
  ];
  let phoneCount = 0;
  phonePatterns.forEach((rx) => {
    scrubbed = scrubbed.replace(rx, () => {
      phoneCount++;
      return '[REDACTED_PHONE]';
    });
  });
  recordDetected('PHONE_NUMBER', phoneCount);

  // 4. Schools, Colleges & Universities (EN, SI, TA, Singlish/Tanglish)
  let estateSchoolCount = 0;
  const enSchoolRx = /\b([A-Za-z][A-Za-z.'\-]+(?:\s+[A-Za-z][A-Za-z.'\-]+){0,3})\s+(Maha\s+Vidyalaya|Central\s+College|National\s+School|Balika\s+Vidyalaya|Primary\s+School|Tamil\s+Vidyalayam|Vidyalayam|Vidyalaya|College|High\s+School|Boys\s+School|Girls\s+School|School)\b/gi;
  scrubbed = scrubbed.replace(enSchoolRx, (full, prefix) => {
    const words = prefix.trim().split(/\s+/);
    const cleaned = words.filter((w: string) => !GENERIC_NON_PROPER_PREFIXES.has(w.toLowerCase()));
    if (cleaned.length === 0) return full;
    // Preserve leading generic words if any
    const leadingGenerics: string[] = [];
    for (const w of words) {
      if (GENERIC_NON_PROPER_PREFIXES.has(w.toLowerCase())) leadingGenerics.push(w);
      else break;
    }
    estateSchoolCount++;
    return `${leadingGenerics.length ? leadingGenerics.join(' ') + ' ' : ''}[REDACTED_SCHOOL]`;
  });

  const siSchoolRx = /[\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,2}\s+(?:මහා\s*විද්‍යාලය(?:ේ|ට|න්)?|මධ්‍ය\s*මහා\s*විද්‍යාලය(?:ේ|ට|න්)?|බාලිකා\s*විද්‍යාලය(?:ේ|ට|න්)?|ජාතික\s*පාසල(?:ේ|ට|න්)?|ප්‍රාථමික\s*විද්‍යාලය(?:ේ|ට|න්)?|විද්‍යාලය(?:ේ|ට|න්)?|පාසල(?:ේ|ට|න්)?)/g;
  scrubbed = scrubbed.replace(siSchoolRx, () => {
    estateSchoolCount++;
    return '[REDACTED_SCHOOL]';
  });

  const taSchoolRx = /[\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,2}\s+(?:மகா\s*வித்தியாலயம்|மத்திய\s*கல்லூரி|தேசிய\s*பாடசாலை|ஆரம்ப\s*பாடசாலை|வித்தியாலயம்|வித்தியாலயத்தில்|கல்லூரி(?:யில்|யின்)?|பாடசாலை(?:யில்|யின்)?)/g;
  scrubbed = scrubbed.replace(taSchoolRx, () => {
    estateSchoolCount++;
    return '[REDACTED_SCHOOL]';
  });

  // 5. Plantation Estates, Divisions & Line Rooms (EN, SI, TA, Singlish/Tanglish)
  const enEstateRx = /\b([A-Za-z][A-Za-z'\-]+(?:\s+[A-Za-z][A-Za-z'\-]+){0,2})\s+(Tea\s+Estate|Rubber\s+Estate|Estate|Plantation|Waththa|Watta|Waththe|Watte|Thottam|Thottathil|Division\s+[0-9A-Za-z]+)\b/gi;
  scrubbed = scrubbed.replace(enEstateRx, (full, prefix) => {
    const words = prefix.trim().split(/\s+/);
    const nonGeneric = words.filter((w: string) => !GENERIC_NON_PROPER_PREFIXES.has(w.toLowerCase()));
    if (nonGeneric.length === 0) return full;
    const leadingGenerics: string[] = [];
    for (const w of words) {
      if (GENERIC_NON_PROPER_PREFIXES.has(w.toLowerCase())) leadingGenerics.push(w);
      else break;
    }
    estateSchoolCount++;
    return `${leadingGenerics.length ? leadingGenerics.join(' ') + ' ' : ''}[REDACTED_ESTATE]`;
  });

  const siEstateRx = /[\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,1}\s+(?:තේ\s*වත්ත(?:ේ|ට|න්)?|වත්ත(?:ේ|ට|න්)?|වතුයාය(?:ේ|ට|න්)?|ලයින්\s*කාමර(?:යේ|වල)?)/g;
  scrubbed = scrubbed.replace(siEstateRx, () => {
    estateSchoolCount++;
    return '[REDACTED_ESTATE]';
  });

  const taEstateRx = /[\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,1}\s+(?:தேயிலைத்?\s*தோட்டம்|தோட்டம்|தோட்டத்தில்|தோட்டத்தின்|எஸ்டேட்(?:டில்)?|லயன்\s*அறை)/g;
  scrubbed = scrubbed.replace(taEstateRx, () => {
    estateSchoolCount++;
    return '[REDACTED_ESTATE]';
  });
  recordDetected('ESTATE_SCHOOL', estateSchoolCount);

  // 6. Organizations & Public Bodies
  const siOrgRx = /([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,3}\s+(?:මණ්ඩලය|සමිතිය|සංවිධානය|පදනම|දෙපාර්තමේන්තුව|අමාත්‍යාංශය|කොමිෂන්\s*සභාව|නියෝජිතායතනය|සභාව))/g;
  const siOrgMatches = scrubbed.match(siOrgRx);
  if (siOrgMatches) {
    recordDetected('ORGANIZATION', siOrgMatches.length);
    scrubbed = scrubbed.replace(siOrgRx, '[REDACTED_ORGANIZATION]');
  }

  const taOrgRx = /([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,3}\s+(?:சங்கம்|வாரியம்|நிறுவனம்|அறக்கட்டளை|திணைக்களம்|அமைச்சு|ஆணையம்|சபை))/g;
  const taOrgMatches = scrubbed.match(taOrgRx);
  if (taOrgMatches) {
    recordDetected('ORGANIZATION', taOrgMatches.length);
    scrubbed = scrubbed.replace(taOrgRx, '[REDACTED_ORGANIZATION]');
  }

  const enOrgRx = /\b(?:TRCSL|CEB|SLT|CPC|ICTA|UDA|BOI|RDA|CAA|CBSL)\b|([A-Z][A-Za-z0-9&]+(?:\s+[A-Z][A-Za-z0-9&]+)*\s+(?:Board|Commission|Department|Authority|Corporation|Ministry|Council|Bureau|Foundation|Association))/g;
  const enOrgMatches = scrubbed.match(enOrgRx);
  if (enOrgMatches) {
    recordDetected('ORGANIZATION', enOrgMatches.length);
    scrubbed = scrubbed.replace(enOrgRx, '[REDACTED_ORGANIZATION]');
  }

  // 7. Personal Names & Nicknames (Formal Intros + Kinship Honorifics + Gazetteers across EN/SI/TA/Singlish/Tanglish)
  let nameCount = 0;

  // Formal Sinhala introductions & titles
  const siNamePatterns = [
    /(මගේ\s*නම\s+)([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,2})/g,
    /(මම\s+)(?!පදිංචි|වෙසෙන|මෙම|මෙයට|මෙය|සම්පූර්ණයෙන්ම|ඉන්නේ)([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){1,2})(?=\s*\((?:ජා|දුරකථන|විද්‍යුත්|NIC)|\s+වන\s*මම|\s+වෙමි)/g,
    /([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,1})\s+(?=මයා|මිය|මෙනවිය|මහතා|මහත්මිය|අයියා|අක්කා|මල්ලී|මල්ලි|නංගී|නංගි|මාමා|නැන්දා|අංකල්|ඇන්ටි)/g,
    /(පුරවැසි\s+)([\u0D80-\u0DFF]+(?:\s+[\u0D80-\u0DFF]+){0,2})/g,
    /(අන්වර්ථ\s*නම\s+)([\u0D80-\u0DFF]+)/g
  ];
  siNamePatterns.forEach((rx) => {
    scrubbed = scrubbed.replace(rx, (_m, p1, p2) => {
      nameCount++;
      return p2 ? `${p1}[REDACTED_NAME]` : '[REDACTED_NAME] ';
    });
  });

  // Formal Tamil introductions & kinship honorifics
  const taNamePatterns = [
    /(என்\s*பெயர்\s+)([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,2})/g,
    /(நான்\s+)(?!வசிக்கும்|இந்த|இதனை|இங்கு|முழுமையாக)([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){1,2})(?=\s*\((?:தேசிய|தொலைபேசி|மின்னஞ்சல்|NIC)|\s+ஆகிய\s*நான்)/g,
    /(?:திரு|திருமதி|செல்வி|டாக்டர்)\.?\s*([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,2})/g,
    /(?:குடிமகன்|குடிமகள்)\s+([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,2})/g,
    /([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+){0,1})\s+(?=அண்ணா|அண்ணன்|அக்கா|தம்பி|தங்கை|மாமா|அத்தை|அங்கிள்|ஆன்டி|மச்சான்)/g
  ];
  taNamePatterns.forEach((rx) => {
    scrubbed = scrubbed.replace(rx, (_m, p1, p2) => {
      nameCount++;
      return p2 ? `${p1}[REDACTED_NAME]` : '[REDACTED_NAME] ';
    });
  });

  // Formal English / Singlish / Tanglish introductions, titles, nicknames & kinship honorifics
  const enNamePatterns = [
    /(?:I am(?:\s+citizen)?|My name is|Citizen|mage nama|ennoda peyar|nicknamed|called|known as|aka)\s+([A-Za-z][a-z]+(?:\s+[A-Za-z][a-z]+){0,2})/gi,
    /(?:Mr\.?|Mrs\.?|Ms\.?|Dr\.?|Prof\.?)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/g,
    /\b([A-Za-z]{2,18})\s+(?:ayya|aiya|akka|malli|nangi|mama|nenda|uncle|aunty|anti|anna|annan|thambi|machan|macha)\b/gi
  ];
  enNamePatterns.forEach((rx) => {
    scrubbed = scrubbed.replace(rx, (m, name) => {
      if (GENERIC_NON_PROPER_PREFIXES.has(name.toLowerCase())) return m;
      nameCount++;
      return m.replace(name, '[REDACTED_NAME]');
    });
  });

  // Gazetteer sweep for unframed Sri Lankan names & nicknames (Latin, Sinhala, Tamil)
  [LATIN_NAME_REGEX, SINHALA_NAME_REGEX, TAMIL_NAME_REGEX].forEach((rx) => {
    scrubbed = scrubbed.replace(rx, () => {
      nameCount++;
      return '[REDACTED_NAME]';
    });
  });
  // Collapse adjacent [REDACTED_NAME] [REDACTED_NAME] pairs into single token cleanly
  scrubbed = scrubbed.replace(/\[REDACTED_NAME\](\s+\[REDACTED_NAME\])+/g, '[REDACTED_NAME]');
  recordDetected('PERSON_NAME', nameCount);

  // 8. Addresses, Villages, Towns & Administrative Divisions (EN, SI, TA, Singlish/Tanglish)
  let addressCount = 0;

  // Sinhala locations & administrative divisions
  scrubbed = scrubbed.replace(/([\u0D80-\u0DFF]+)\s+(ගමේ|ගම|ගම්මානයේ|ගම්මානය|දිස්ත්‍රික්කයේ|දිස්ත්‍රික්කය|නගරයේ|නගරය|වසමේ|වසම|පාරේ|පාර|වීදියේ|වීදිය|මාවතේ|මාවත|ලේන්|කොළණියේ|කොළණිය)/g, () => {
    addressCount++;
    return '[REDACTED_LOCATION]';
  });
  scrubbed = scrubbed.replace(/(පදිංචි\s+)(?!\[REDACTED)([\u0D80-\u0DFF]+)/g, () => {
    addressCount++;
    return 'පදිංචි [REDACTED_LOCATION]';
  });

  // Tamil locations & administrative divisions
  scrubbed = scrubbed.replace(/([\u0B80-\u0BFF]+)\s+(கிராமம்|கிராமத்தில்|ஊர்|ஊரில்|மாவட்டம்|மாவட்டத்தில்|நகரம்|நகரத்தில்|வீதி|வீதியில்|தெரு|தெருவில்|சாலை|சாலையில்|பிரிவு|பிரிவில்|காலனி)/g, () => {
    addressCount++;
    return '[REDACTED_LOCATION]';
  });
  scrubbed = scrubbed.replace(/(வசிக்கும்\s*இடம்\s+)(?!\[REDACTED)([\u0B80-\u0BFF]+)/g, () => {
    addressCount++;
    return 'வசிக்கும் இடம் [REDACTED_LOCATION]';
  });

  // English / Singlish / Tanglish streets, villages, GN divisions & postal codes
  scrubbed = scrubbed.replace(
    /(?:living in|residing at|residing in|from the village of|village of|ape gama|mage gama|ennoda oor|ooril)\s+([A-Za-z][a-z]+(?:\s+[A-Za-z][a-z]+){0,2})/gi,
    (m, loc) => {
      addressCount++;
      return m.replace(loc, '[REDACTED_LOCATION]');
    }
  );
  scrubbed = scrubbed.replace(
    /\b([A-Za-z][A-Za-z'\-]+(?:\s+[A-Za-z][A-Za-z'\-]+)?)\s+(?:Village|Gama|Game|Gramaya|Colony|GN\s+Division|GS\s+Division|Oor|Ooril|Junction)\b/gi,
    (full, prefix) => {
      if (GENERIC_NON_PROPER_PREFIXES.has(prefix.trim().toLowerCase())) return full;
      addressCount++;
      return '[REDACTED_LOCATION]';
    }
  );
  scrubbed = scrubbed.replace(
    /\b(?:No\.?\s*)?[0-9]+(?:\/[0-9A-Za-z]+)?\s*,?\s*([A-Za-z\s]+(?:Road|Street|Mawatha|Avenue|Lane|Drive|Place|Pare))\b/gi,
    () => {
      addressCount++;
      return '[REDACTED_LOCATION]';
    }
  );
  scrubbed = scrubbed.replace(/\b(Postal\s*Code|ZIP)\s*:?\s*[0-9]{5}\b/gi, () => {
    addressCount++;
    return '[REDACTED_LOCATION]';
  });

  // Sri Lankan village/town locality gazetteer sweep
  [LATIN_PLACE_REGEX, SINHALA_PLACE_REGEX, TAMIL_PLACE_REGEX].forEach((rx) => {
    scrubbed = scrubbed.replace(rx, () => {
      addressCount++;
      return '[REDACTED_LOCATION]';
    });
  });

  recordDetected('ADDRESS', addressCount);

  const totalRedactions = detected.reduce((sum, item) => sum + item.count, 0);

  return {
    originalLength: (rawText || '').length,
    scrubbedText: scrubbed,
    piiItemsDetected: detected,
    totalRedactions,
    requiresHumanReview: true
  };
}
