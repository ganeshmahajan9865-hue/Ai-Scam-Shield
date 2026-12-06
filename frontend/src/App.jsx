import { useEffect, useRef, useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import InputBox from './components/InputBox';
import ResultCard from './components/ResultCard';
import Reasons from './components/Reasons';
import Actions from './components/Actions';
import History from './components/History';
import Learn from './components/Learn';
import DashboardPage from './components/DashboardPage';
import HistoryPage from './components/HistoryPage';
import LearnPage from './components/LearnPage';
import CommunityPage from './components/CommunityPage';
import {
  API_BASE_URL,
  TAB_CONFIG,
  scanFileWithApi,
  scanScreenshotWithApi,
  scanVoiceAudioWithApi,
  scanWithApi,
} from './utils/analyzer';
import {
  clearOwnScans,
  deleteCommunityReport,
  deleteOwnScan,
  fetchCommunityReports,
  fetchOwnScans,
  fetchProfile,
  isSupabaseConfigured,
  saveScanWithIndicators,
  submitCommunityReport,
  submitScanFeedback,
  supabase,
  updateProfileSettings,
} from './utils/supabaseClient';

export default function App() {
  const [activePage, setActivePage] = useState('checker');
  const [activeTab, setActiveTab] = useState('msg');
  const [inputText, setInputText] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [communityReports, setCommunityReports] = useState([]);
  const [isDark, setIsDark] = useState(false);
  const [language, setLanguage] = useState('en');
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [exampleIdx, setExampleIdx] = useState({ msg: 0, web: 0, mail: 0, offer: 0, voice: 0 });

  // Supabase Auth & Privacy state
  const [user, setUser] = useState(null);
  const [dontSaveScans, setDontSaveScans] = useState(false);
  const [retentionDays, setRetentionDays] = useState(30);

  const inputRef = useRef(null);
  const checkerRef = useRef(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    if (!supabase) return undefined;

    fetchCommunityReports()
      .then((rows) => setCommunityReports(rows))
      .catch(() => {});

    const loadUserContext = async (sessionUser) => {
      if (!sessionUser) {
        setHistory([]);
        return;
      }
      try {
        const profile = await fetchProfile(sessionUser.id);
        if (profile) {
          setDontSaveScans(Boolean(profile.dont_save_scans));
          setRetentionDays(Number(profile.retention_days || 30));
          if (profile.preferred_language) setLanguage(profile.preferred_language);
        }
        const saved = await fetchOwnScans();
        setHistory(saved);
      } catch {
        // Ignore transient profile/history load errors
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data?.session?.user ?? null;
      setUser(sessionUser);
      if (sessionUser) loadUserContext(sessionUser);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      loadUserContext(sessionUser);
    });

    return () => listener?.subscription?.unsubscribe();
  }, []);

  const recordAnalysisOutcome = async (analysis, tabToRecord, { skipHistory = false } = {}) => {
    let savedRow = null;

    if (!skipHistory && user && !dontSaveScans) {
      try {
        savedRow = await saveScanWithIndicators(user.id, analysis, retentionDays);
      } catch {
        // Ignore privacy trigger / offline failure
      }
    }

    setResult({ ...analysis, dbScanId: savedRow?.id || null });

    if (!skipHistory) {
      const textVal = analysis.fullText || '';
      const entry = {
        id: savedRow?.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        dbId: savedRow?.id || null,
        tab: tabToRecord,
        tabLabel: TAB_CONFIG[tabToRecord].shortLabel,
        score: analysis.score,
        level: analysis.level,
        category: analysis.category,
        fullText: textVal,
        snippet: textVal.length > 64 ? `${textVal.slice(0, 64)}…` : textVal,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        savedToCloud: Boolean(savedRow?.id),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 50));
    }
  };

  const runAnalysis = async (textToScan, tabToScan, { skipHistory = false, langOverride } = {}) => {
    const trimmed = textToScan.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }

    const activeLang = langOverride || language;
    setIsLoading(true);
    setApiError('');

    try {
      const analysis = await scanWithApi(trimmed, tabToScan, activeLang);
      await recordAnalysisOutcome(analysis, tabToScan, { skipHistory });
    } catch (err) {
      setResult(null);
      setApiError(
        `Could not reach ScamShield API at ${API_BASE_URL} (${err.message}). Make sure the FastAPI server is running.`
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleUploadAction = async (asyncScanFn, tabOverride) => {
    setIsLoading(true);
    setApiError('');
    try {
      const analysis = await asyncScanFn();
      if (analysis.fullText) setInputText(analysis.fullText);
      await recordAnalysisOutcome(analysis, tabOverride || activeTab);
    } catch (err) {
      setResult(null);
      setApiError(err.message || 'Upload scan failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setResult(null);
    setApiError('');
  };

  const handleTryExample = () => {
    const list = TAB_CONFIG[activeTab].examples;
    const idx = exampleIdx[activeTab] % list.length;
    const sample = list[idx];
    setExampleIdx((prev) => ({ ...prev, [activeTab]: (idx + 1) % list.length }));
    setInputText(sample);
    runAnalysis(sample, activeTab);
  };

  const handleClear = () => {
    setInputText('');
    setResult(null);
    setApiError('');
    inputRef.current?.focus();
  };

  const handleTestTrick = (trick) => {
    setActivePage('checker');
    setActiveTab(trick.sampleTab);
    setInputText(trick.sampleText);
    runAnalysis(trick.sampleText, trick.sampleTab);
    setTimeout(() => checkerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
  };

  const handleReloadHistory = (item) => {
    setActivePage('checker');
    setActiveTab(item.tab);
    setInputText(item.fullText);
    runAnalysis(item.fullText, item.tab, { skipHistory: true });
    setTimeout(() => checkerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
  };

  const handleDeleteHistoryItem = async (item) => {
    if (item.dbId && user) {
      try {
        await deleteOwnScan(item.dbId);
      } catch {
        return;
      }
    }
    setHistory((prev) => prev.filter((x) => x.id !== item.id));
  };

  const handleClearAllHistory = async () => {
    if (user) {
      try {
        await clearOwnScans(user.id);
      } catch {
        return;
      }
    }
    setHistory([]);
  };

  const handleToggleDontSave = async (checked) => {
    setDontSaveScans(checked);
    if (user) {
      try {
        await updateProfileSettings(user.id, { dont_save_scans: checked });
      } catch {
        // Keep local toggle active
      }
    }
  };

  const handleChangeRetention = async (days) => {
    setRetentionDays(days);
    if (user) {
      try {
        await updateProfileSettings(user.id, { retention_days: days });
      } catch {
        // Keep local retention active
      }
    }
  };

  const handleChangeLanguage = (nextLang) => {
    setLanguage(nextLang);
    if (user) {
      updateProfileSettings(user.id, { preferred_language: nextLang }).catch(() => {});
    }
    if (result && inputText.trim()) {
      runAnalysis(inputText, activeTab, { skipHistory: true, langOverride: nextLang });
    }
  };

  const handleSignIn = async (email, password) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const handleSignUp = async (email, password) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setHistory([]);
  };

  const handleSubmitFeedback = async (verdict, comment) => {
    if (!user) throw new Error('Please sign in first.');
    await submitScanFeedback(user.id, result?.dbScanId || null, verdict, comment);
  };

  const handleSubmitCommunityReport = async (payload) => {
    const created = await submitCommunityReport(user?.id, payload);
    setCommunityReports((prev) => [created, ...prev]);
  };

  const handleDeleteCommunityReport = async (reportId) => {
    await deleteCommunityReport(reportId);
    setCommunityReports((prev) => prev.filter((r) => r.id !== reportId));
  };

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-[248px_1fr]">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        historyCount={history.length}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        user={user}
        authEnabled={isSupabaseConfigured}
        dontSaveScans={dontSaveScans}
        retentionDays={retentionDays}
        onToggleDontSave={handleToggleDontSave}
        onChangeRetention={handleChangeRetention}
        onSignIn={handleSignIn}
        onSignUp={handleSignUp}
        onSignOut={handleSignOut}
      />

      <div className="flex flex-col min-w-0">
        {activePage === 'checker' && (
          <>
            <Header
              activeTab={activeTab}
              onSelectTab={handleSelectTab}
              onTryExample={handleTryExample}
              onCheckNow={() => runAnalysis(inputText, activeTab)}
              isLoading={isLoading}
              language={language}
              onChangeLanguage={handleChangeLanguage}
            />

            <main className="flex-1 p-page-margin md:p-gutter-xl grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_272px] xl:grid-cols-[minmax(0,1fr)_296px] gap-gutter-lg items-start">
              <div id="checker-section" ref={checkerRef} className="min-w-0 flex flex-col gap-gutter-lg">
                <InputBox
                  activeTab={activeTab}
                  value={inputText}
                  onChange={setInputText}
                  onClear={handleClear}
                  onSubmit={() => runAnalysis(inputText, activeTab)}
                  onUploadFile={(file) => handleUploadAction(() => scanFileWithApi(file, activeTab, language))}
                  onUploadScreenshot={(file) =>
                    handleUploadAction(() => scanScreenshotWithApi(file, activeTab, language))
                  }
                  onUploadVoiceAudio={(file) => handleUploadAction(() => scanVoiceAudioWithApi(file, language), 'voice')}
                  isLoading={isLoading}
                  inputRef={inputRef}
                  showReadyState={!result && !apiError}
                />

                {apiError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-danger bg-danger-container text-on-danger-container dark:border-dark-tertiary dark:bg-dark-tertiary-container dark:text-dark-on-tertiary-container p-gutter-md flex items-start gap-gutter-sm"
                  >
                    <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                      cloud_off
                    </span>
                    <p className="font-body text-body-md">{apiError}</p>
                  </div>
                )}

                {result && (
                  <div aria-live="polite" className="flex flex-col gap-gutter-md result-enter">
                    <ResultCard result={result} />
                    <Reasons reasons={result.reasons} />
                    <Actions
                      key={result.dbScanId || result.fullText}
                      actions={result.actions}
                      isSignedIn={Boolean(user)}
                      onSubmitFeedback={handleSubmitFeedback}
                    />
                  </div>
                )}

                <History
                  items={history.slice(0, 5)}
                  onReload={handleReloadHistory}
                  onDelete={handleDeleteHistoryItem}
                  onClear={handleClearAllHistory}
                  isSignedIn={Boolean(user)}
                  dontSaveScans={dontSaveScans}
                  retentionDays={retentionDays}
                />
              </div>

              <Learn onTestTrick={handleTestTrick} />
            </main>
          </>
        )}

        {activePage === 'dashboard' && (
          <main className="flex-1 p-page-margin md:p-gutter-xl">
            <DashboardPage
              items={history}
              onOpenChecker={() => setActivePage('checker')}
              onOpenHistory={() => setActivePage('history')}
              isSignedIn={Boolean(user)}
              dontSaveScans={dontSaveScans}
            />
          </main>
        )}

        {activePage === 'history' && (
          <main className="flex-1 p-page-margin md:p-gutter-xl">
            <HistoryPage
              items={history}
              onReload={handleReloadHistory}
              onDelete={handleDeleteHistoryItem}
              onClear={handleClearAllHistory}
              onOpenChecker={() => setActivePage('checker')}
              isSignedIn={Boolean(user)}
              dontSaveScans={dontSaveScans}
              retentionDays={retentionDays}
            />
          </main>
        )}

        {activePage === 'learn' && (
          <main className="flex-1 p-page-margin md:p-gutter-xl">
            <LearnPage onTestTrick={handleTestTrick} onOpenChecker={() => setActivePage('checker')} />
          </main>
        )}

        {activePage === 'community' && (
          <main className="flex-1 p-page-margin md:p-gutter-xl">
            <CommunityPage
              reports={communityReports}
              user={user}
              onSubmitReport={handleSubmitCommunityReport}
              onDeleteReport={handleDeleteCommunityReport}
              onTestIndicator={handleTestTrick}
              onOpenChecker={() => setActivePage('checker')}
            />
          </main>
        )}
      </div>
    </div>
  );
}
