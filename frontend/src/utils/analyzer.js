const LOOPBACK_URL_RE = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])\b/i;

function isRemoteHostedOrigin() {
  if (typeof window === 'undefined') return false;
  const host = window.location?.hostname || '';
  return Boolean(host) && host !== 'localhost' && host !== '127.0.0.1' && host !== '::1';
}

const envApiBase = (import.meta.env?.VITE_API_URL || '').trim().replace(/\/+$/, '');
const rawApiBase = envApiBase || (isRemoteHostedOrigin() ? '/api' : 'http://127.0.0.1:8000');
export const API_BASE_URL =
  typeof window !== 'undefined' &&
  window.location?.protocol === 'https:' &&
  rawApiBase.startsWith('http://') &&
  !LOOPBACK_URL_RE.test(rawApiBase)
    ? rawApiBase.replace(/^http:\/\//, 'https://')
    : rawApiBase;

export const MAX_TEXT_LENGTH = 10000;
export const MAX_WEBSITE_LENGTH = 2048;
export const MAX_UPLOAD_BYTES = 262144; // 256 KB
export const MAX_SCREENSHOT_BYTES = 4 * 1024 * 1024; // 4 MB
export const MAX_AUDIO_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_UPLOAD_EXTENSIONS = ['.txt', '.eml', '.csv'];
export const ALLOWED_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];
export const ALLOWED_AUDIO_EXTENSIONS = ['.wav', '.mp3', '.m4a', '.ogg', '.webm'];

const TAB_TO_ENDPOINT = {
  msg: '/scan/message',
  web: '/scan/website',
  mail: '/scan/email',
  offer: '/scan/offer',
  voice: '/scan/voice',
};

const TAB_TO_CHANNEL = {
  msg: 'message',
  web: 'website',
  mail: 'email',
  offer: 'offer',
  voice: 'voice',
};

export const TAB_CONFIG = {
  msg: {
    id: 'msg',
    shortLabel: 'Message',
    label: 'Paste the message you received',
    placeholder: 'For example: Your bank account will be blocked today. Verify KYC using this link...',
    examples: [
      'Your bank account will be blocked today. Verify your KYC immediately using this link: http://secure-bank-kyc.xyz/login and send the OTP.',
      "Hi Mom, my phone broke and I'm texting from a friend's number. Can you transfer ₹15,000 urgently to this UPI ID? Will explain later.",
      'Your BlueDart parcel (AWB 482910) has been delivered to your reception desk at 10:15 AM.',
    ],
  },
  web: {
    id: 'web',
    shortLabel: 'Website link',
    label: 'Paste the website link',
    placeholder: 'https://...',
    examples: [
      'http://secure-bank-login-verify.top/update',
      'https://bit.ly/claim-sbi-reward-now',
      'https://www.onlinesbi.sbi/',
    ],
  },
  mail: {
    id: 'mail',
    shortLabel: 'Email',
    label: 'Paste the email (subject and text together)',
    placeholder: 'Subject: ...\nFrom: ...\n\nEmail text...',
    examples: [
      'Subject: Your account will be suspended!\nFrom: support@bank-alerts.example\n\nClick here immediately to prevent account suspension and confirm your password.',
      'Subject: Unpaid customs invoice attached\nFrom: dispatch@courier-fees.top\n\nPlease download the attached invoice.apk and pay ₹499 clearance fee within 2 hours.',
      'Subject: Monthly statement ready\nFrom: alerts@hdfcbank.com\n\nYour e-statement for April is available. Log in to NetBanking directly through our official app to view it.',
    ],
  },
  offer: {
    id: 'offer',
    shortLabel: 'Offer or job',
    label: 'Paste the offer or job message',
    placeholder: 'For example: Get ₹50,000 free...',
    examples: [
      'Congratulations! You are selected for a work from home job. Pay ₹999 registration fees to confirm. Earn ₹5000 daily, no experience needed.',
      'You have won ₹25,00,000 in the WhatsApp Lucky Draw! Share your Aadhaar and bank details to claim your prize today.',
      'Thank you for applying to the Software Engineer role. Here is a calendar invite for your technical interview on Tuesday at 11 AM.',
    ],
  },
  voice: {
    id: 'voice',
    shortLabel: 'Voice call',
    label: 'Paste what the caller said, dictate live, or upload call audio',
    placeholder: 'For example: Caller says they are from CBI / Customs, you are under digital arrest, do not disconnect...',
    examples: [
      'This is CBI narcotics officer calling. Your Aadhaar was misused in a parcel seized at Mumbai airport. You are under digital arrest, stay on the Skype video call and do not disconnect.',
      'I am calling from your bank support desk. Please install AnyDesk QuickSupport so I can verify your KYC and share the OTP.',
      'Hello, this is Priya from City Clinic confirming your dental appointment tomorrow at 4 PM. Let us know if you need to reschedule.',
    ],
  },
};

export const TAB_ORDER = ['msg', 'web', 'mail', 'offer', 'voice'];

export const TRICK_ITEMS = [
  {
    key: 'urgency',
    title: '“Your account will be blocked”',
    badge: 'Urgency',
    badgeTone: 'danger',
    description: 'Scammers rush you so you don’t stop to think.',
    sampleTab: 'msg',
    sampleText:
      'URGENT: Your SBI YONO account will be suspended within 2 hours due to incomplete KYC. Update immediately at http://sbi-kyc-update.xyz/verify.',
  },
  {
    key: 'fee',
    title: '“Pay a small fee to get started”',
    badge: 'Fee trap',
    badgeTone: 'warning',
    description: 'Real jobs and prizes never ask you to pay first.',
    sampleTab: 'offer',
    sampleText:
      'Part-time work from home! Earn ₹4,500 daily liking videos. Pay ₹799 refundable security fee to activate your ID today.',
  },
  {
    key: 'otp',
    title: '“Share the OTP”',
    badge: 'Credential',
    badgeTone: 'danger',
    description: 'No bank or company will ever ask for your OTP, PIN or password.',
    sampleTab: 'msg',
    sampleText:
      'Dear customer, ₹19,999 cashback has been credited. Share the 6-digit OTP sent to your mobile or enter your UPI PIN to receive it.',
  },
  {
    key: 'bait',
    title: '“You’ve won!”',
    badge: 'Bait',
    badgeTone: 'warning',
    description: 'If you never entered, you didn’t win.',
    sampleTab: 'offer',
    sampleText:
      'WINNER ALERT! You have won a free iPhone 16 Pro and ₹50,000 cash prize. Tap http://claim-gift-zone.top/win to confirm!',
  },
];

export function buildHighlightSegments(text, matches) {
  if (!matches || !matches.length) return { segments: [{ text, severity: null }], count: 0 };

  const sorted = [...matches].sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
  const merged = [];
  for (const m of sorted) {
    if (!merged.length || m.start >= merged[merged.length - 1].end) {
      merged.push({ ...m });
    } else if (m.end > merged[merged.length - 1].end) {
      merged[merged.length - 1].end = m.end;
      if (m.severity === 'high') merged[merged.length - 1].severity = 'high';
    }
  }

  const segments = [];
  let cursor = 0;
  for (const m of merged) {
    if (m.start > cursor) {
      segments.push({ text: text.slice(cursor, m.start), severity: null });
    }
    segments.push({ text: text.slice(m.start, m.end), severity: m.severity });
    cursor = m.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), severity: null });
  }
  return { segments, count: merged.length };
}

export const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
];

export function isMissingRemoteApiConfig() {
  return isRemoteHostedOrigin() && LOOPBACK_URL_RE.test(API_BASE_URL);
}

function getMissingApiConfigMessage() {
  return `VITE_API_URL is pointing to ${API_BASE_URL} on a deployed site. Set VITE_API_URL to /api (or remove it to use /api automatically) in Vercel Environment Variables and redeploy.`;
}

function assertApiConfigured() {
  if (isMissingRemoteApiConfig()) {
    throw new Error(getMissingApiConfigMessage());
  }
}

export function formatApiError(err) {
  if (isMissingRemoteApiConfig()) {
    return getMissingApiConfigMessage();
  }
  const message = err?.message || 'Request failed.';
  if (err instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(message)) {
    return `Could not reach ScamShield API at ${API_BASE_URL} (${message}). Make sure the backend server is running and FRONTEND_ORIGINS / CORS allows this site.`;
  }
  return message;
}

async function parseApiResponse(response, originalText, tab) {
  if (!response.ok) {
    let detail = `Server returned status ${response.status}`;
    try {
      const errBody = await response.json();
      if (errBody?.detail) detail = typeof errBody.detail === 'string' ? errBody.detail : JSON.stringify(errBody.detail);
    } catch {
      // Ignore JSON parse error
    }
    throw new Error(detail);
  }

  const data = await response.json();
  const textForHighlight = data.extracted_text || originalText || '';
  const highlight =
    tab !== 'web' && Array.isArray(data.highlights) && data.highlights.length > 0 && textForHighlight
      ? buildHighlightSegments(textForHighlight, data.highlights)
      : { segments: [], count: 0 };

  return {
    ...data,
    tab,
    fullText: textForHighlight,
    highlight,
  };
}

export async function scanWithApi(text, tab, language = 'en') {
  const maxLen = tab === 'web' ? MAX_WEBSITE_LENGTH : MAX_TEXT_LENGTH;
  if (text.length > maxLen) {
    throw new Error(`Input exceeds the ${maxLen.toLocaleString()} character limit.`);
  }

  assertApiConfigured();
  const endpoint = TAB_TO_ENDPOINT[tab] || '/scan/message';
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language }),
  });

  return parseApiResponse(response, text, tab);
}

export async function scanFileWithApi(file, tab, language = 'en') {
  if (!file) throw new Error('No file selected.');
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_UPLOAD_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    throw new Error('Only .txt, .eml, and .csv files are allowed.');
  }
  if (file.size === 0) {
    throw new Error('Uploaded file is empty.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Uploaded file exceeds the 256 KB size limit.');
  }

  assertApiConfigured();
  const previewText = (await file.text()).trim().slice(0, MAX_TEXT_LENGTH);
  assertApiConfigured();
  const form = new FormData();
  form.append('file', file);
  form.append('channel', TAB_TO_CHANNEL[tab] || 'message');
  form.append('language', language);

  const response = await fetch(`${API_BASE_URL}/scan/upload`, {
    method: 'POST',
    body: form,
  });

  return parseApiResponse(response, previewText, tab);
}

export async function scanScreenshotWithApi(file, tab, language = 'en') {
  if (!file) throw new Error('No screenshot selected.');
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    throw new Error('Only .png, .jpg, .jpeg, and .webp screenshots are allowed.');
  }
  if (file.size === 0) {
    throw new Error('Uploaded screenshot is empty.');
  }
  if (file.size > MAX_SCREENSHOT_BYTES) {
    throw new Error('Screenshot exceeds the 4 MB size limit.');
  }

  assertApiConfigured();
  const form = new FormData();
  form.append('file', file);
  form.append('channel', TAB_TO_CHANNEL[tab] || 'message');
  form.append('language', language);

  const response = await fetch(`${API_BASE_URL}/scan/screenshot`, {
    method: 'POST',
    body: form,
  });

  return parseApiResponse(response, '', tab);
}

export async function scanVoiceAudioWithApi(file, language = 'en') {
  if (!file) throw new Error('No audio file selected.');
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_AUDIO_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    throw new Error('Only .wav, .mp3, .m4a, .ogg, and .webm audio files are allowed.');
  }
  if (file.size === 0) {
    throw new Error('Uploaded audio file is empty.');
  }
  if (file.size > MAX_AUDIO_BYTES) {
    throw new Error('Audio file exceeds the 5 MB size limit.');
  }

  assertApiConfigured();
  const form = new FormData();
  form.append('file', file);
  form.append('language', language);

  const response = await fetch(`${API_BASE_URL}/scan/voice-audio`, {
    method: 'POST',
    body: form,
  });

  return parseApiResponse(response, '', 'voice');
}
