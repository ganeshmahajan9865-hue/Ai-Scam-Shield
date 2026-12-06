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
};

export const TAB_ORDER = ['msg', 'web', 'mail', 'offer'];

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

const TEXT_RULES = [
  {
    regex: /\b(urgent|immediately|right now|within \d+ ?(min|mins|minute|minutes|hour|hours)|today only|last chance|expires)\b|लगेच|तुरंत|अभी/gi,
    weight: 25,
    tag: 'Urgency',
    severity: 'high',
    msg: 'It tries to rush you. Scammers do this so you don’t stop and think.',
  },
  {
    regex: /\b(blocked|suspended|deactivated|freeze|frozen|legal action|arrest|police case)\b|बंद होणार|बंद हो/gi,
    weight: 22,
    tag: 'Threat',
    severity: 'high',
    msg: 'It threatens you, for example saying your account will be closed or legal action will be taken.',
  },
  {
    regex: /\b(otp|pin|cvv|password|card number|passcode)\b|आधार|पासवर्ड/gi,
    weight: 30,
    tag: 'Credential',
    severity: 'high',
    msg: 'It asks for private details like an OTP, PIN or password. Real companies never do this.',
  },
  {
    regex: /\b(kyc|verify your|update your (account|details)|confirm your (account|identity))\b|बँक|बैंक|खाते|खाता/gi,
    weight: 18,
    tag: 'Impersonation',
    severity: 'warn',
    msg: 'It asks you to “verify” or update account details, a very common trick.',
  },
  {
    regex: /\b(registration fees?|processing fees?|clearance fees?|security fees?|pay (only )?(rs\.?|₹|inr)?\s?\d+|refundable|advance)\b|pay ₹|pay rs/gi,
    weight: 38,
    tag: 'Fee trap',
    severity: 'high',
    msg: 'It asks you to pay money first. Real jobs and prizes don’t.',
  },
  {
    regex: /\b(you (have )?won|winner|lottery|lucky draw|prize|free (iphone|gift|money)|cashback)\b|₹\s?\d[\d,]*\s?(lakh|free)/gi,
    weight: 26,
    tag: 'Bait',
    severity: 'high',
    msg: 'It promises a prize or free money you never asked for.',
  },
  {
    regex: /\b(work from home|earn ₹?\s?\d+.*(daily|per day|weekly)|no experience|guaranteed (return|profit)|double your money|risk[- ]free|crypto|trading tips)\b/gi,
    weight: 28,
    tag: 'Fake offer',
    severity: 'warn',
    msg: 'It promises easy, unrealistic earnings.',
  },
  {
    regex: /\b(gift card|western union|send money to|transfer to this|upi (id|pin)|scan (this )?qr|i am (calling )?from (the )?(bank|police|customs))\b/gi,
    weight: 24,
    tag: 'Payment trap',
    severity: 'high',
    msg: 'It asks for an unusual payment or pretends to be an official.',
  },
  {
    regex: /\b(dear (customer|user|sir|madam)|click here|tap here|download (the )?(apk|app))\b/gi,
    weight: 10,
    tag: 'Generic lure',
    severity: 'warn',
    msg: 'The wording is vague and pushes you to click or install something.',
  },
];

const BAD_TLD = /\.(xyz|top|click|live|icu|buzz|tk|ml|gq|cf|rest|work|shop|vip|loan)$/i;
const BRANDS = [
  'sbi', 'hdfc', 'icici', 'axis', 'paytm', 'phonepe', 'gpay',
  'amazon', 'flipkart', 'google', 'apple', 'microsoft', 'netflix',
  'bank', 'irctc', 'uidai', 'aadhaar',
];
const OFFICIAL_DOMAINS = /(^|\.)(sbi\.co\.in|onlinesbi\.sbi|hdfcbank\.com|icicibank\.com|axisbank\.com|paytm\.com|phonepe\.com|amazon\.in|amazon\.com|flipkart\.com|google\.com|apple\.com|microsoft\.com|netflix\.com|irctc\.co\.in|uidai\.gov\.in)$/;
const SHORTENERS = /(^|\.)(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|is\.gd)$/;

export function inspectLinks(txt, reasons, allowBareDomain = false) {
  let rawUrls = txt.match(/(https?:\/\/[^\s<>"')]+|\b[a-z0-9-]+(\.[a-z0-9-]+)+\/[^\s]*)/gi) || [];
  if (allowBareDomain && rawUrls.length === 0) {
    const trimmed = txt.trim();
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([:/?#][^\s]*)?$/i.test(trimmed)) {
      rawUrls = [trimmed];
    }
  }
  const inspected = [];
  let maxScore = 0;

  rawUrls.slice(0, 5).forEach((raw) => {
    let parsed;
    try {
      parsed = new URL(/^https?:/i.test(raw) ? raw : `http://${raw}`);
    } catch {
      return;
    }

    const host = parsed.hostname.toLowerCase();
    const flags = [];
    let s = 0;

    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      s += 35;
      flags.push('Numeric IP');
      reasons.push({ tag: 'Link risk', severity: 'high', msg: 'The link uses a number address instead of a normal website name.' });
    }
    if (parsed.protocol === 'http:') {
      s += 14;
      flags.push('Unencrypted HTTP');
      reasons.push({ tag: 'Insecure', severity: 'warn', msg: 'The link is not on a secure connection (no padlock).' });
    }
    if (BAD_TLD.test(host)) {
      s += 22;
      const tld = host.split('.').pop();
      flags.push(`.${tld} TLD`);
      reasons.push({ tag: 'Throwaway domain', severity: 'high', msg: `The website ending (“.${tld}”) is often used by throwaway scam sites.` });
    }
    if (/xn--/.test(host)) {
      s += 25;
      flags.push('Look-alike characters');
      reasons.push({ tag: 'Spoofing', severity: 'high', msg: 'The website name uses look-alike characters to copy a real one.' });
    }
    if ((host.match(/-/g) || []).length >= 2) {
      s += 14;
      flags.push('Many hyphens');
      reasons.push({ tag: 'Suspicious name', severity: 'warn', msg: 'The website name has many dashes, which is common in fake sites.' });
    }
    if (SHORTENERS.test(host)) {
      s += 18;
      flags.push('Shortened URL');
      reasons.push({ tag: 'Hidden target', severity: 'warn', msg: 'The link is shortened, so you can’t see where it really goes.' });
    }
    if (/@/.test(parsed.href.split('?')[0].replace(/^https?:\/\//, '').split('/')[0])) {
      s += 25;
      flags.push('@ redirect');
      reasons.push({ tag: 'Hidden target', severity: 'high', msg: 'The link hides its real destination using an @ sign.' });
    }
    if (/login|verify|secure|update|kyc|reward|claim|account|confirm/.test(host + parsed.pathname)) {
      s += 16;
      flags.push('Lure keyword');
      reasons.push({ tag: 'Phishing lure', severity: 'warn', msg: 'The link contains words like “login” or “verify” to look official.' });
    }
    if (BRANDS.some((b) => host.includes(b)) && !OFFICIAL_DOMAINS.test(host)) {
      s += 26;
      flags.push('Brand impersonation');
      reasons.push({ tag: 'Impersonation', severity: 'high', msg: 'The website name looks like a well-known brand, but it isn’t their official address.' });
    }
    if (host.length > 35 || parsed.href.length > 110) {
      s += 8;
      flags.push('Unusually long');
      reasons.push({ tag: 'Obfuscation', severity: 'warn', msg: 'The link is unusually long.' });
    }

    inspected.push({
      raw,
      host,
      protocol: parsed.protocol.replace(':', '').toUpperCase(),
      official: OFFICIAL_DOMAINS.test(host),
      flags,
      score: s,
    });
    maxScore = Math.max(maxScore, s);
  });

  return { sc: Math.min(maxScore, 80), n: rawUrls.length, inspected };
}

export function buildHighlightSegments(text, matches) {
  if (!matches.length) return { segments: [{ text, severity: null }], count: 0 };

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

function inferCategory(reasons, tabType, score) {
  if (score < 30) return 'Low Risk';
  const tags = reasons.map((r) => r.tag);
  if (tags.includes('Credential') || tags.includes('Impersonation')) return 'Phishing / Impersonation';
  if (tags.includes('Fee trap') || tags.includes('Fake offer')) return 'Job / Advance-Fee Scam';
  if (tags.includes('Bait')) return 'Prize / Lottery Bait';
  if (tabType === 'web') return 'Suspicious Link';
  return 'Social Engineering';
}

export function analyzeInput(rawText, tab) {
  const txt = rawText.trim();
  if (!txt) return null;

  let score = 0;
  const reasons = [];
  const matches = [];

  if (tab !== 'web') {
    TEXT_RULES.forEach((rule) => {
      const re = new RegExp(rule.regex.source, rule.regex.flags);
      let m;
      let hit = false;
      while ((m = re.exec(txt)) !== null) {
        hit = true;
        matches.push({ start: m.index, end: m.index + m[0].length, severity: rule.severity });
        if (!re.global) break;
      }
      if (hit) {
        score += rule.weight;
        reasons.push({ tag: rule.tag, severity: rule.severity, msg: rule.msg });
      }
    });
  }

  const linkData = inspectLinks(txt, reasons, tab === 'web');
  linkData.inspected.forEach((item) => {
    if (item.score > 0) {
      let idx = txt.indexOf(item.raw);
      while (idx !== -1) {
        matches.push({ start: idx, end: idx + item.raw.length, severity: item.score >= 25 ? 'high' : 'warn' });
        idx = txt.indexOf(item.raw, idx + item.raw.length);
      }
    }
  });

  if (tab === 'web' && linkData.n === 0) {
    reasons.push({
      tag: 'Format',
      severity: 'warn',
      msg: 'This doesn’t look like a website link. Check that you pasted the full address.',
    });
  }

  score = Math.min(100, tab === 'web' ? linkData.sc : score + linkData.sc * 0.6);

  if (tab === 'mail') {
    const m = txt.match(/from:\s*[^\n<]*<?([^\s>@]+@([^\s>]+))/i);
    if (
      m &&
      /free|mail\.|alert|support|secure|bank/.test(m[2]) &&
      BRANDS.some((b) => txt.toLowerCase().includes(b) || m[2].includes(b)) &&
      !OFFICIAL_DOMAINS.test(m[2])
    ) {
      score += 15;
      reasons.push({
        tag: 'Sender mismatch',
        severity: 'high',
        msg: 'The sender’s address doesn’t match the company it claims to be from.',
      });
    }
    if (/attachment|\.zip|\.exe|\.apk|invoice attached/i.test(txt)) {
      score += 15;
      reasons.push({
        tag: 'Attachment',
        severity: 'high',
        msg: 'It mentions an attachment. Don’t open attachments you didn’t expect.',
      });
    }
  }

  score = Math.round(Math.min(100, score));

  let level, icon, title, subtitle;
  if (score >= 60) {
    level = 'danger';
    icon = 'gpp_bad';
    title = 'Very likely a scam';
    subtitle = 'Several warning signs found. Don’t respond or click anything.';
  } else if (score >= 30) {
    level = 'warning';
    icon = 'warning';
    title = 'Be careful';
    subtitle = 'Some warning signs found. Check with the real company before you act.';
  } else {
    level = 'safe';
    icon = 'verified_user';
    title = 'No major warning signs found';
    subtitle = 'This doesn’t look risky, but stay careful. We can’t catch everything.';
  }

  if (!reasons.length && level === 'safe') {
    reasons.push({
      tag: 'Clean',
      severity: 'safe',
      msg: 'We didn’t find rushing, threats, payment requests or odd links.',
    });
  }

  const dedupedReasons = [];
  const seenMsgs = new Set();
  reasons.forEach((r) => {
    if (!seenMsgs.has(r.msg)) {
      seenMsgs.add(r.msg);
      dedupedReasons.push(r);
    }
  });

  const actions =
    level === 'safe'
      ? [
          'Still, only click links from people you know and trust.',
          'Never share an OTP, PIN or password.',
          'When unsure, call the company using the number on its official website.',
        ]
      : [
          'Don’t click the link or open any attachment.',
          'Never share your OTP, PIN or password.',
          'Don’t pay anything to “unlock” a job, prize or account.',
          'Contact the company using the number on its official website or card.',
          'Block the sender and report it at cybercrime.gov.in or call 1930.',
        ];

  if (tab === 'web' && level !== 'safe') {
    actions.unshift('Don’t enter any personal or bank details on this website.');
  }

  const highlight =
    matches.length > 0 && tab !== 'web'
      ? buildHighlightSegments(txt, matches)
      : { segments: [], count: 0 };

  return {
    tab,
    score,
    level,
    icon,
    title,
    subtitle,
    category: inferCategory(dedupedReasons, tab, score),
    reasons: dedupedReasons,
    actions,
    links: linkData.inspected,
    highlight,
    fullText: txt,
  };
}
