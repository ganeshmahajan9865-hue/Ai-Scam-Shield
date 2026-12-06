const $ = (id) => document.getElementById(id);

const ENDPOINTS = {
  website: '/scan/website',
  message: '/scan/message',
  email: '/scan/email',
  offer: '/scan/offer',
  voice: '/scan/voice',
};

function showStatus(msg) {
  const el = $('status');
  el.textContent = msg;
  el.classList.remove('hidden');
}

function clearStatus() {
  $('status').classList.add('hidden');
}

async function loadActiveTabUrl() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url && /^https?:/i.test(tab.url)) {
      $('channel').value = 'website';
      $('input-text').value = tab.url;
    }
  } catch {
    // Ignore tab permission errors
  }
}

async function runScan() {
  clearStatus();
  const text = $('input-text').value.trim();
  const channel = $('channel').value;
  const apiUrl = ($('api-url').value || 'http://127.0.0.1:8000').trim().replace(/\/+$/, '');

  if (!text) {
    showStatus('Paste a URL or message first.');
    return;
  }

  await chrome.storage.local.set({ apiUrl });
  $('scan-btn').disabled = true;
  $('scan-btn').textContent = 'Checking...';

  try {
    const res = await fetch(`${apiUrl}${ENDPOINTS[channel] || '/scan/message'}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language: 'en' }),
    });
    if (!res.ok) {
      throw new Error(`API returned ${res.status}`);
    }
    const data = await res.json();

    const vbox = $('verdict-box');
    vbox.className = `verdict ${data.level}`;
    $('verdict-title').textContent = data.title;
    $('verdict-sub').textContent = data.subtitle;
    $('verdict-score').textContent = `${data.score}/100`;
    $('explanation').textContent = data.explanation?.summary || '';

    const rlist = $('reasons');
    rlist.innerHTML = '';
    (data.reasons || []).forEach((r) => {
      const li = document.createElement('li');
      li.textContent = `${r.tag}: ${r.msg}`;
      rlist.appendChild(li);
    });

    $('result').classList.remove('hidden');
  } catch (err) {
    $('result').classList.add('hidden');
    showStatus(`Could not connect to ScamShield API (${err.message}).`);
  } finally {
    $('scan-btn').disabled = false;
    $('scan-btn').textContent = 'Check now';
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const stored = await chrome.storage.local.get(['apiUrl', 'pendingScan']);
  if (stored.apiUrl) $('api-url').value = stored.apiUrl;

  if (stored.pendingScan && Date.now() - stored.pendingScan.createdAt < 60_000) {
    $('channel').value = stored.pendingScan.channel || 'message';
    $('input-text').value = stored.pendingScan.text || '';
    await chrome.storage.local.remove('pendingScan');
    runScan();
  } else {
    loadActiveTabUrl();
  }

  $('use-tab-btn').addEventListener('click', loadActiveTabUrl);
  $('scan-btn').addEventListener('click', runScan);
});
