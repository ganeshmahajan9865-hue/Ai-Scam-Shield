const T = {
  msg: {
    l: "Paste the message you received",
    p: "For example: Your bank account will be blocked today. Verify KYC using this link...",
    examples: [
      "Your bank account will be blocked today. Verify your KYC immediately using this link: http://secure-bank-kyc.xyz/login and send the OTP.",
      "Hi Mom, my phone broke and I'm texting from a friend's number. Can you transfer ₹15,000 urgently to this UPI ID? Will explain later.",
      "Your BlueDart parcel (AWB 482910) has been delivered to your reception desk at 10:15 AM."
    ]
  },
  web: {
    l: "Paste the website link",
    p: "https://...",
    examples: [
      "http://secure-bank-login-verify.top/update",
      "https://bit.ly/claim-sbi-reward-now",
      "https://www.onlinesbi.sbi/"
    ]
  },
  mail: {
    l: "Paste the email (subject and text together)",
    p: "Subject: ...\nFrom: ...\n\nEmail text...",
    examples: [
      "Subject: Your account will be suspended!\nFrom: support@bank-alerts.example\n\nClick here immediately to prevent account suspension and confirm your password.",
      "Subject: Unpaid customs invoice attached\nFrom: dispatch@courier-fees.top\n\nPlease download the attached invoice.apk and pay ₹499 clearance fee within 2 hours.",
      "Subject: Monthly statement ready\nFrom: alerts@hdfcbank.com\n\nYour e-statement for April is available. Log in to NetBanking directly through our official app to view it."
    ]
  },
  offer: {
    l: "Paste the offer or job message",
    p: "For example: Get ₹50,000 free...",
    examples: [
      "Congratulations! You are selected for a work from home job. Pay ₹999 registration fees to confirm. Earn ₹5000 daily, no experience needed.",
      "You have won ₹25,00,000 in the WhatsApp Lucky Draw! Share your Aadhaar and bank details to claim your prize today.",
      "Thank you for applying to the Software Engineer role. Here is a calendar invite for your technical interview on Tuesday at 11 AM."
    ]
  }
};

const TRICK_EXAMPLES = {
  urgency: {
    tab: "msg",
    text: "URGENT: Your SBI YONO account will be suspended within 2 hours due to incomplete KYC. Update immediately at http://sbi-kyc-update.xyz/verify."
  },
  fee: {
    tab: "offer",
    text: "Part-time work from home! Earn ₹4,500 daily liking videos. Pay ₹799 refundable security fee to activate your ID today."
  },
  otp: {
    tab: "msg",
    text: "Dear customer, ₹19,999 cashback has been credited. Share the 6-digit OTP sent to your mobile or enter your UPI PIN to receive it."
  },
  bait: {
    tab: "offer",
    text: "WINNER ALERT! You have won a free iPhone 16 Pro and ₹50,000 cash prize. Tap http://claim-gift-zone.top/win to confirm!"
  }
};

const TEXT_RULES = [
  {
    regex: /\b(urgent|immediately|right now|within \d+ ?(min|mins|minute|minutes|hour|hours)|today only|last chance|expires)\b|लगेच|तुरंत|अभी/gi,
    weight: 25,
    tag: "Urgency",
    severity: "high",
    msg: "It tries to rush you. Scammers do this so you don’t stop and think."
  },
  {
    regex: /\b(blocked|suspended|deactivated|freeze|frozen|legal action|arrest|police case)\b|बंद होणार|बंद हो/gi,
    weight: 22,
    tag: "Threat",
    severity: "high",
    msg: "It threatens you, for example saying your account will be closed or legal action will be taken."
  },
  {
    regex: /\b(otp|pin|cvv|password|card number|passcode)\b|आधार|पासवर्ड/gi,
    weight: 30,
    tag: "Credential",
    severity: "high",
    msg: "It asks for private details like an OTP, PIN or password. Real companies never do this."
  },
  {
    regex: /\b(kyc|verify your|update your (account|details)|confirm your (account|identity))\b|बँक|बैंक|खाते|खाता/gi,
    weight: 18,
    tag: "Impersonation",
    severity: "warn",
    msg: "It asks you to “verify” or update account details, a very common trick."
  },
  {
    regex: /\b(registration fees?|processing fees?|clearance fees?|security fees?|pay (only )?(rs\.?|₹|inr)?\s?\d+|refundable|advance)\b|pay ₹|pay rs/gi,
    weight: 38,
    tag: "Fee trap",
    severity: "high",
    msg: "It asks you to pay money first. Real jobs and prizes don’t."
  },
  {
    regex: /\b(you (have )?won|winner|lottery|lucky draw|prize|free (iphone|gift|money)|cashback)\b|₹\s?\d[\d,]*\s?(lakh|free)/gi,
    weight: 26,
    tag: "Bait",
    severity: "high",
    msg: "It promises a prize or free money you never asked for."
  },
  {
    regex: /\b(work from home|earn ₹?\s?\d+.*(daily|per day|weekly)|no experience|guaranteed (return|profit)|double your money|risk[- ]free|crypto|trading tips)\b/gi,
    weight: 28,
    tag: "Fake offer",
    severity: "warn",
    msg: "It promises easy, unrealistic earnings."
  },
  {
    regex: /\b(gift card|western union|send money to|transfer to this|upi (id|pin)|scan (this )?qr|i am (calling )?from (the )?(bank|police|customs))\b/gi,
    weight: 24,
    tag: "Payment trap",
    severity: "high",
    msg: "It asks for an unusual payment or pretends to be an official."
  },
  {
    regex: /\b(dear (customer|user|sir|madam)|click here|tap here|download (the )?(apk|app))\b/gi,
    weight: 10,
    tag: "Generic lure",
    severity: "warn",
    msg: "The wording is vague and pushes you to click or install something."
  }
];

const BAD_TLD = /\.(xyz|top|click|live|icu|buzz|tk|ml|gq|cf|rest|work|shop|vip|loan)$/i;
const BRANDS = ["sbi", "hdfc", "icici", "axis", "paytm", "phonepe", "gpay", "amazon", "flipkart", "google", "apple", "microsoft", "netflix", "bank", "irctc", "uidai", "aadhaar"];
const OFFICIAL_DOMAINS = /(^|\.)(sbi\.co\.in|onlinesbi\.sbi|hdfcbank\.com|icicibank\.com|axisbank\.com|paytm\.com|phonepe\.com|amazon\.in|amazon\.com|flipkart\.com|google\.com|apple\.com|microsoft\.com|netflix\.com|irctc\.co\.in|uidai\.gov\.in)$/;
const SHORTENERS = /(^|\.)(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|is\.gd)$/;

let tab = "msg";
const exampleIndex = { msg: 0, web: 0, mail: 0, offer: 0 };
const sessionHistory = [];
const $ = id => document.getElementById(id);

const activeTabClasses = ["border-light-primary", "dark:border-dark-primary", "text-light-primary", "dark:text-dark-primary"];
const inactiveTabClasses = ["border-transparent", "text-light-on-surface-variant", "dark:text-dark-on-surface-variant", "hover:text-light-on-surface", "dark:hover:text-dark-on-surface"];

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function updateCharCount() {
  const len = $("inp").value.length;
  $("char-count").textContent = len === 1 ? "1 char" : `${len} chars`;
}

function setTab(t) {
  tab = t;
  document.querySelectorAll(".tab-btn").forEach(b => {
    const selected = b.dataset.t === t;
    b.setAttribute("aria-selected", selected ? "true" : "false");
    b.setAttribute("tabindex", selected ? "0" : "-1");
    b.classList.remove(...activeTabClasses, ...inactiveTabClasses);
    b.classList.add(...(selected ? activeTabClasses : inactiveTabClasses));
  });
  $("lab").textContent = T[t].l;
  $("inp").placeholder = T[t].p;
  $("inp").classList.toggle("font-mono", t === "web");
  $("inp").classList.toggle("text-mono-md", t === "web");
  $("inp").classList.toggle("font-body", t !== "web");
  $("inp").classList.toggle("text-body-lg", t !== "web");
  $("result").classList.add("hidden");
  $("ready-state").classList.remove("hidden");
}

function inspectLinks(txt, reasons, allowBareDomain = false) {
  let rawUrls = txt.match(/(https?:\/\/[^\s<>"')]+|\b[a-z0-9-]+(\.[a-z0-9-]+)+\/[^\s]*)/gi) || [];
  if (allowBareDomain && rawUrls.length === 0) {
    const trimmed = txt.trim();
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([:/?#][^\s]*)?$/i.test(trimmed)) {
      rawUrls = [trimmed];
    }
  }
  const inspected = [];
  let maxScore = 0;

  rawUrls.slice(0, 5).forEach(raw => {
    let parsed;
    try {
      parsed = new URL(/^https?:/i.test(raw) ? raw : "http://" + raw);
    } catch {
      return;
    }

    const host = parsed.hostname.toLowerCase();
    const flags = [];
    let s = 0;

    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      s += 35;
      flags.push("Numeric IP");
      reasons.push({ tag: "Link risk", severity: "high", msg: "The link uses a number address instead of a normal website name." });
    }
    if (parsed.protocol === "http:") {
      s += 14;
      flags.push("Unencrypted HTTP");
      reasons.push({ tag: "Insecure", severity: "warn", msg: "The link is not on a secure connection (no padlock)." });
    }
    if (BAD_TLD.test(host)) {
      s += 22;
      flags.push(`.${host.split(".").pop()} TLD`);
      reasons.push({ tag: "Throwaway domain", severity: "high", msg: `The website ending (“.${host.split(".").pop()}”) is often used by throwaway scam sites.` });
    }
    if (/xn--/.test(host)) {
      s += 25;
      flags.push("Look-alike characters");
      reasons.push({ tag: "Spoofing", severity: "high", msg: "The website name uses look-alike characters to copy a real one." });
    }
    if ((host.match(/-/g) || []).length >= 2) {
      s += 14;
      flags.push("Many hyphens");
      reasons.push({ tag: "Suspicious name", severity: "warn", msg: "The website name has many dashes, which is common in fake sites." });
    }
    if (SHORTENERS.test(host)) {
      s += 18;
      flags.push("Shortened URL");
      reasons.push({ tag: "Hidden target", severity: "warn", msg: "The link is shortened, so you can’t see where it really goes." });
    }
    if (/@/.test(parsed.href.split("?")[0].replace(/^https?:\/\//, "").split("/")[0])) {
      s += 25;
      flags.push("@ redirect");
      reasons.push({ tag: "Hidden target", severity: "high", msg: "The link hides its real destination using an @ sign." });
    }
    if (/login|verify|secure|update|kyc|reward|claim|account|confirm/.test(host + parsed.pathname)) {
      s += 16;
      flags.push("Lure keyword");
      reasons.push({ tag: "Phishing lure", severity: "warn", msg: "The link contains words like “login” or “verify” to look official." });
    }
    if (BRANDS.some(b => host.includes(b)) && !OFFICIAL_DOMAINS.test(host)) {
      s += 26;
      flags.push("Brand impersonation");
      reasons.push({ tag: "Impersonation", severity: "high", msg: "The website name looks like a well-known brand, but it isn’t their official address." });
    }
    if (host.length > 35 || parsed.href.length > 110) {
      s += 8;
      flags.push("Unusually long");
      reasons.push({ tag: "Obfuscation", severity: "warn", msg: "The link is unusually long." });
    }

    inspected.push({
      raw,
      host,
      protocol: parsed.protocol.replace(":", "").toUpperCase(),
      official: OFFICIAL_DOMAINS.test(host),
      flags,
      score: s
    });
    maxScore = Math.max(maxScore, s);
  });

  return { sc: Math.min(maxScore, 80), n: rawUrls.length, inspected };
}

function buildHighlightedHtml(text, matches) {
  if (!matches.length) return { html: escapeHtml(text), count: 0 };

  // Merge overlapping match ranges
  matches.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
  const merged = [];
  for (const m of matches) {
    if (!merged.length || m.start >= merged[merged.length - 1].end) {
      merged.push({ ...m });
    } else if (m.end > merged[merged.length - 1].end) {
      merged[merged.length - 1].end = m.end;
      if (m.severity === "high") merged[merged.length - 1].severity = "high";
    }
  }

  let out = "";
  let cursor = 0;
  for (const m of merged) {
    if (m.start > cursor) out += escapeHtml(text.slice(cursor, m.start));
    const cls = m.severity === "high" ? "flag-mark" : "flag-mark-warn";
    out += `<mark class="${cls}">${escapeHtml(text.slice(m.start, m.end))}</mark>`;
    cursor = m.end;
  }
  if (cursor < text.length) out += escapeHtml(text.slice(cursor));
  return { html: out, count: merged.length };
}

function inferCategory(reasons, tabType, score) {
  if (score < 30) return "Low Risk";
  const tags = reasons.map(r => r.tag);
  if (tags.includes("Credential") || tags.includes("Impersonation")) return "Phishing / Impersonation";
  if (tags.includes("Fee trap") || tags.includes("Fake offer")) return "Job / Advance-Fee Scam";
  if (tags.includes("Bait")) return "Prize / Lottery Bait";
  if (tabType === "web") return "Suspicious Link";
  return "Social Engineering";
}

function renderHistory() {
  const sec = $("history-section");
  const list = $("history-list");
  $("nav-history-count").textContent = String(sessionHistory.length);

  if (!sessionHistory.length) {
    sec.classList.add("hidden");
    list.innerHTML = "";
    return;
  }

  sec.classList.remove("hidden");
  list.innerHTML = "";

  sessionHistory.forEach((item, idx) => {
    const li = document.createElement("li");
    li.className = "rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-sm flex items-center justify-between gap-gutter-md";

    const badgeCls = item.score >= 60
      ? "bg-danger-container text-on-danger-container"
      : item.score >= 30
        ? "bg-warning-container text-on-warning-container"
        : "bg-safe-container text-on-safe-container";

    const left = document.createElement("div");
    left.className = "flex flex-col min-w-0";
    const preview = document.createElement("span");
    preview.className = "font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate";
    preview.textContent = item.snippet;
    const meta = document.createElement("span");
    meta.className = "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant";
    meta.textContent = `${item.tabLabel} · ${item.category} · ${item.time}`;
    left.append(preview, meta);

    const right = document.createElement("div");
    right.className = "flex items-center gap-gutter-sm shrink-0";
    const scoreBadge = document.createElement("span");
    scoreBadge.className = `px-2 py-0.5 rounded font-mono text-label-sm tabular-nums ${badgeCls}`;
    scoreBadge.textContent = `${item.score}/100`;

    const reloadBtn = document.createElement("button");
    reloadBtn.type = "button";
    reloadBtn.className = "font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline underline-offset-4";
    reloadBtn.textContent = "Reload";
    reloadBtn.onclick = () => {
      setTab(item.tab);
      $("inp").value = item.fullText;
      updateCharCount();
      run({ skipHistory: true });
      $("checker-section").scrollIntoView({ behavior: "smooth", block: "start" });
    };

    right.append(scoreBadge, reloadBtn);
    li.append(left, right);
    list.appendChild(li);
  });
}

function run(opts = {}) {
  const txt = $("inp").value.trim();
  if (!txt) {
    $("inp").focus();
    return;
  }

  let score = 0;
  const reasons = [];
  const matches = [];

  if (tab !== "web") {
    TEXT_RULES.forEach(rule => {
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

  const L = inspectLinks(txt, reasons, tab === "web");
  L.inspected.forEach(item => {
    if (item.score > 0) {
      let idx = txt.indexOf(item.raw);
      while (idx !== -1) {
        matches.push({ start: idx, end: idx + item.raw.length, severity: item.score >= 25 ? "high" : "warn" });
        idx = txt.indexOf(item.raw, idx + item.raw.length);
      }
    }
  });

  if (tab === "web" && L.n === 0) {
    reasons.push({ tag: "Format", severity: "warn", msg: "This doesn’t look like a website link. Check that you pasted the full address." });
  }

  score = Math.min(100, tab === "web" ? L.sc : score + L.sc * 0.6);

  if (tab === "mail") {
    const m = txt.match(/from:\s*[^\n<]*<?([^\s>@]+@([^\s>]+))/i);
    if (m && /free|mail\.|alert|support|secure|bank/.test(m[2]) && BRANDS.some(b => txt.toLowerCase().includes(b) || m[2].includes(b)) && !OFFICIAL_DOMAINS.test(m[2])) {
      score += 15;
      reasons.push({ tag: "Sender mismatch", severity: "high", msg: "The sender’s address doesn’t match the company it claims to be from." });
    }
    if (/attachment|\.zip|\.exe|\.apk|invoice attached/i.test(txt)) {
      score += 15;
      reasons.push({ tag: "Attachment", severity: "high", msg: "It mentions an attachment. Don’t open attachments you didn’t expect." });
    }
  }

  score = Math.round(Math.min(100, score));

  let lvl, icon, title, sub, boxClasses, barClass, iconColor;
  if (score >= 60) {
    lvl = 3;
    icon = "gpp_bad";
    title = "Very likely a scam";
    sub = "Several warning signs found. Don’t respond or click anything.";
    boxClasses = [
      "border-danger", "bg-danger-container", "text-on-danger-container",
      "dark:border-dark-tertiary", "dark:bg-dark-tertiary-container", "dark:text-dark-on-tertiary-container"
    ];
    barClass = "bg-danger dark:bg-dark-tertiary";
    iconColor = "text-danger dark:text-dark-tertiary";
  } else if (score >= 30) {
    lvl = 2;
    icon = "warning";
    title = "Be careful";
    sub = "Some warning signs found. Check with the real company before you act.";
    boxClasses = [
      "border-warning", "bg-warning-container", "text-on-warning-container",
      "dark:border-amber-500/50", "dark:bg-warning/20", "dark:text-amber-100"
    ];
    barClass = "bg-warning dark:bg-amber-400";
    iconColor = "text-warning dark:text-amber-300";
  } else {
    lvl = 1;
    icon = "verified_user";
    title = "No major warning signs found";
    sub = "This doesn’t look risky, but stay careful. We can’t catch everything.";
    boxClasses = [
      "border-safe", "bg-safe-container", "text-on-safe-container",
      "dark:border-emerald-500/50", "dark:bg-safe/20", "dark:text-emerald-100"
    ];
    barClass = "bg-safe dark:bg-emerald-400";
    iconColor = "text-safe dark:text-emerald-300";
  }

  if (!reasons.length && lvl === 1) {
    reasons.push({ tag: "Clean", severity: "safe", msg: "We didn’t find rushing, threats, payment requests or odd links." });
  }

  const category = inferCategory(reasons, tab, score);

  const v = $("v");
  v.className = "rounded-lg border p-gutter-lg flex flex-col gap-gutter-md " + boxClasses.join(" ");
  $("v-icon").textContent = icon;
  $("v-icon").className = "material-symbols-outlined text-headline-lg shrink-0 " + iconColor;
  $("vt").textContent = title;
  $("v-category").textContent = category;
  $("vs").textContent = sub;
  $("v-score").textContent = score + "/100";
  $("vb").className = "h-full rounded-full transition-all duration-surface-enter ease-surface-enter " + barClass;
  $("vb").style.width = Math.max(score, 6) + "%";

  // Flagged evidence preview
  const evidenceCard = $("evidence-card");
  if (matches.length > 0 && tab !== "web") {
    const { html, count } = buildHighlightedHtml(txt, matches);
    $("highlighted-text").innerHTML = html;
    $("flag-count").textContent = count === 1 ? "1 flag" : `${count} flags`;
    evidenceCard.classList.remove("hidden");
  } else {
    evidenceCard.classList.add("hidden");
  }

  // Link anatomy card
  const linkCard = $("link-card");
  const linkList = $("link-list");
  if (L.inspected.length > 0) {
    linkList.innerHTML = "";
    L.inspected.forEach(item => {
      const row = document.createElement("div");
      row.className = "rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-sm flex flex-col gap-gutter-xs";

      const top = document.createElement("div");
      top.className = "flex flex-wrap items-center justify-between gap-gutter-sm";
      const hostEl = document.createElement("span");
      hostEl.className = "font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface break-all";
      hostEl.textContent = item.host;

      const protoEl = document.createElement("span");
      protoEl.className = `px-2 py-0.5 rounded font-mono text-label-sm ${item.protocol === "HTTPS" ? "bg-safe-container text-on-safe-container" : "bg-danger-container text-on-danger-container"}`;
      protoEl.textContent = item.protocol;
      top.append(hostEl, protoEl);

      const flagsWrap = document.createElement("div");
      flagsWrap.className = "flex flex-wrap gap-1.5";
      if (item.flags.length) {
        item.flags.forEach(f => {
          const pill = document.createElement("span");
          pill.className = "px-2 py-0.5 rounded bg-warning-container text-on-warning-container font-label text-label-sm";
          pill.textContent = f;
          flagsWrap.appendChild(pill);
        });
      } else {
        const pill = document.createElement("span");
        pill.className = "px-2 py-0.5 rounded bg-safe-container text-on-safe-container font-label text-label-sm";
        pill.textContent = item.official ? "Recognized official domain" : "No URL red flags detected";
        flagsWrap.appendChild(pill);
      }

      row.append(top, flagsWrap);
      linkList.appendChild(row);
    });
    linkCard.classList.remove("hidden");
  } else {
    linkCard.classList.add("hidden");
  }

  // Deduplicated reasons with category badges
  const seenMsgs = new Set();
  const w = $("why");
  w.innerHTML = "";
  reasons.forEach(r => {
    if (seenMsgs.has(r.msg)) return;
    seenMsgs.add(r.msg);
    const li = document.createElement("li");
    li.className = "flex items-start gap-gutter-sm";

    const badge = document.createElement("span");
    const badgeTone = r.severity === "high"
      ? "bg-danger-container text-on-danger-container"
      : r.severity === "warn"
        ? "bg-warning-container text-on-warning-container"
        : "bg-safe-container text-on-safe-container";
    badge.className = `px-2 py-0.5 rounded font-label text-label-sm shrink-0 mt-0.5 ${badgeTone}`;
    badge.textContent = r.tag;

    const textSpan = document.createElement("span");
    textSpan.textContent = r.msg;

    li.append(badge, textSpan);
    w.appendChild(li);
  });

  const todo = lvl === 1
    ? [
        "Still, only click links from people you know and trust.",
        "Never share an OTP, PIN or password.",
        "When unsure, call the company using the number on its official website."
      ]
    : [
        "Don’t click the link or open any attachment.",
        "Never share your OTP, PIN or password.",
        "Don’t pay anything to “unlock” a job, prize or account.",
        "Contact the company using the number on its official website or card.",
        "Block the sender and report it at cybercrime.gov.in or call 1930."
      ];

  if (tab === "web" && lvl > 1) {
    todo.unshift("Don’t enter any personal or bank details on this website.");
  }

  const t = $("todo");
  t.innerHTML = "";
  todo.forEach(x => {
    const li = document.createElement("li");
    li.textContent = x;
    t.appendChild(li);
  });

  $("ready-state").classList.add("hidden");
  const res = $("result");
  res.classList.remove("hidden", "result-enter");
  void res.offsetWidth;
  res.classList.add("result-enter");

  if (!opts.skipHistory) {
    const tabLabels = { msg: "Message", web: "Website link", mail: "Email", offer: "Offer or job" };
    sessionHistory.unshift({
      tab,
      tabLabel: tabLabels[tab],
      score,
      category,
      fullText: txt,
      snippet: txt.length > 64 ? txt.slice(0, 64) + "…" : txt,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    });
    if (sessionHistory.length > 5) sessionHistory.pop();
    renderHistory();
  }
}

function setTheme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  document.querySelectorAll(".theme-icon").forEach(el => {
    el.textContent = dark ? "light_mode" : "dark_mode";
  });
  if ($("theme-state")) $("theme-state").textContent = dark ? "ON" : "OFF";
  if ($("theme-label")) $("theme-label").textContent = dark ? "Light appearance" : "Dark appearance";
}

// Event wiring
document.querySelectorAll(".tab-btn").forEach(b => {
  b.onclick = () => setTab(b.dataset.t);
});

$("ex").onclick = () => {
  const list = T[tab].examples;
  const idx = exampleIndex[tab] % list.length;
  $("inp").value = list[idx];
  exampleIndex[tab] = (idx + 1) % list.length;
  updateCharCount();
  run();
};

$("clr").onclick = () => {
  $("inp").value = "";
  updateCharCount();
  $("result").classList.add("hidden");
  $("ready-state").classList.remove("hidden");
  $("inp").focus();
};

$("go").onclick = () => run();

$("inp").addEventListener("input", updateCharCount);
$("inp").addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    run();
  }
});

document.querySelectorAll(".trick-test-btn").forEach(btn => {
  btn.onclick = () => {
    const sample = TRICK_EXAMPLES[btn.dataset.trick];
    if (!sample) return;
    setTab(sample.tab);
    $("inp").value = sample.text;
    updateCharCount();
    run();
    $("checker-section").scrollIntoView({ behavior: "smooth", block: "start" });
  };
});

$("clear-history").onclick = () => {
  sessionHistory.length = 0;
  renderHistory();
};

$("copy-1930").onclick = async () => {
  try {
    await navigator.clipboard.writeText("1930");
    const span = $("copy-1930").querySelector("span");
    const orig = span.textContent;
    span.textContent = "Copied 1930";
    setTimeout(() => { span.textContent = orig; }, 1400);
  } catch {
    // Clipboard unavailable
  }
};

let isDark = false;
[$("theme-toggle"), $("theme-toggle-mobile")].forEach(btn => {
  if (btn) {
    btn.onclick = () => {
      isDark = !isDark;
      setTheme(isDark);
    };
  }
});

// Active state for left rail nav links
const navActive = ["bg-light-primary-container", "dark:bg-dark-primary-container", "text-light-on-primary", "dark:text-dark-on-primary-container"];
const navInactive = ["text-light-on-primary-container", "dark:text-dark-on-surface-variant", "hover:bg-light-primary-container", "dark:hover:bg-dark-surface-container", "hover:text-light-on-primary", "dark:hover:text-dark-on-surface"];

document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach(other => {
      other.classList.remove(...navActive);
      other.classList.add(...navInactive);
    });
    link.classList.remove(...navInactive);
    link.classList.add(...navActive);
  });
});

setTab("msg");
updateCharCount();
