import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = (import.meta.env?.VITE_SUPABASE_URL || '').trim();
const SUPABASE_KEY = (import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

export const supabase = isSupabaseConfigured ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const TAB_TO_CHANNEL = {
  msg: 'message',
  web: 'website',
  mail: 'email',
  offer: 'offer',
  voice: 'voice',
};

const CHANNEL_TO_TAB = {
  message: 'msg',
  website: 'web',
  email: 'mail',
  offer: 'offer',
  voice: 'voice',
};

export async function fetchProfile(userId) {
  if (!supabase || !userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, preferred_language, dont_save_scans, retention_days')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateProfileSettings(userId, updates) {
  if (!supabase || !userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, ...updates }, { onConflict: 'id' })
    .select('id, display_name, preferred_language, dont_save_scans, retention_days')
    .single();
  if (error) throw error;
  return data;
}

export async function saveScanWithIndicators(userId, analysis, retentionDays = 30) {
  if (!supabase || !userId || !analysis) return null;

  const expiresAt = new Date(Date.now() + retentionDays * 24 * 60 * 60 * 1000).toISOString();
  const channel = TAB_TO_CHANNEL[analysis.tab] || 'message';

  const { data: scanRow, error: scanError } = await supabase
    .from('scans')
    .insert({
      user_id: userId,
      channel,
      input_preview: analysis.fullText.slice(0, 1800),
      score: analysis.score,
      level: analysis.level,
      category: analysis.category,
      explanation_summary: analysis.explanation?.summary || null,
      language: analysis.explanation?.language || 'en',
      signals: analysis.signals || [],
      expires_at: expiresAt,
    })
    .select('id, channel, input_preview, score, level, category, expires_at, created_at')
    .single();

  if (scanError) throw scanError;

  const indicators = [
    ...(analysis.reasons || []).map((r) => ({
      scan_id: scanRow.id,
      user_id: userId,
      indicator_type: 'reason',
      tag: r.tag,
      severity: r.severity,
      detail: r.msg,
    })),
    ...(analysis.links || []).flatMap((link) =>
      (link.flags || []).map((flag) => ({
        scan_id: scanRow.id,
        user_id: userId,
        indicator_type: 'url',
        tag: flag,
        severity: link.score >= 25 ? 'high' : 'warn',
        detail: `${link.host} (${link.protocol})`,
      }))
    ),
  ];

  if (indicators.length > 0) {
    const { error: indError } = await supabase.from('threat_indicators').insert(indicators);
    if (indError) throw indError;
  }

  return scanRow;
}

export async function fetchOwnScans() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('scans')
    .select('id, channel, input_preview, score, level, category, expires_at, created_at')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;

  const tabLabels = { msg: 'Message', web: 'Website link', mail: 'Email', offer: 'Offer or job', voice: 'Voice call' };
  return (data || []).map((row) => {
    const tab = CHANNEL_TO_TAB[row.channel] || 'msg';
    return {
      id: row.id,
      dbId: row.id,
      tab,
      tabLabel: tabLabels[tab],
      score: row.score,
      level: row.level,
      category: row.category,
      fullText: row.input_preview,
      snippet: row.input_preview.length > 64 ? `${row.input_preview.slice(0, 64)}…` : row.input_preview,
      time: new Date(row.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      expiresAt: row.expires_at,
      savedToCloud: true,
    };
  });
}

export async function deleteOwnScan(scanId) {
  if (!supabase || !scanId) return;
  const { error } = await supabase.from('scans').delete().eq('id', scanId);
  if (error) throw error;
}

export async function clearOwnScans(userId) {
  if (!supabase || !userId) return;
  const { error } = await supabase.from('scans').delete().eq('user_id', userId);
  if (error) throw error;
}

export async function submitScanFeedback(userId, scanId, verdict, comment = '') {
  if (!supabase || !userId) return null;
  const { data, error } = await supabase
    .from('feedback')
    .insert({
      user_id: userId,
      scan_id: scanId || null,
      verdict,
      comment: comment.trim() || null,
    })
    .select('id, verdict, created_at')
    .single();
  if (error) throw error;
  return data;
}

export async function fetchCommunityReports() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('community_reports')
    .select('id, reporter_id, scam_type, channel, indicator, summary, region, created_at')
    .order('created_at', { ascending: false })
    .limit(40);
  if (error) throw error;
  return data || [];
}

export async function submitCommunityReport(userId, payload) {
  if (!supabase || !userId) throw new Error('Please sign in first to post a community report.');
  const { data, error } = await supabase
    .from('community_reports')
    .insert({
      reporter_id: userId,
      scam_type: payload.scamType,
      channel: payload.channel,
      indicator: payload.indicator.trim(),
      summary: payload.summary.trim(),
      region: (payload.region || 'India').trim(),
    })
    .select('id, reporter_id, scam_type, channel, indicator, summary, region, created_at')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteCommunityReport(reportId) {
  if (!supabase || !reportId) return;
  const { error } = await supabase.from('community_reports').delete().eq('id', reportId);
  if (error) throw error;
}
