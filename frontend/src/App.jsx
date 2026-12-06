import { useEffect, useRef, useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import InputBox from './components/InputBox';
import ResultCard from './components/ResultCard';
import Reasons from './components/Reasons';
import Actions from './components/Actions';
import History from './components/History';
import Learn from './components/Learn';
import { TAB_CONFIG, analyzeInput } from './utils/analyzer';

export default function App() {
  const [activeTab, setActiveTab] = useState('msg');
  const [inputText, setInputText] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [isDark, setIsDark] = useState(false);
  const [activeNav, setActiveNav] = useState('checker-section');
  const [exampleIdx, setExampleIdx] = useState({ msg: 0, web: 0, mail: 0, offer: 0 });
  const inputRef = useRef(null);
  const checkerRef = useRef(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const runAnalysis = (textToScan, tabToScan, { skipHistory = false } = {}) => {
    const trimmed = textToScan.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }

    const analysis = analyzeInput(trimmed, tabToScan);
    if (!analysis) return;

    setResult(analysis);

    if (!skipHistory) {
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        tab: tabToScan,
        tabLabel: TAB_CONFIG[tabToScan].shortLabel,
        score: analysis.score,
        category: analysis.category,
        fullText: trimmed,
        snippet: trimmed.length > 64 ? `${trimmed.slice(0, 64)}…` : trimmed,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 5));
    }
  };

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setResult(null);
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
    inputRef.current?.focus();
  };

  const handleTestTrick = (trick) => {
    setActiveTab(trick.sampleTab);
    setInputText(trick.sampleText);
    runAnalysis(trick.sampleText, trick.sampleTab);
    checkerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleReloadHistory = (item) => {
    setActiveTab(item.tab);
    setInputText(item.fullText);
    runAnalysis(item.fullText, item.tab, { skipHistory: true });
    checkerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-[248px_1fr]">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        historyCount={history.length}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      />

      <div className="flex flex-col min-w-0">
        <Header
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onTryExample={handleTryExample}
          onCheckNow={() => runAnalysis(inputText, activeTab)}
        />

        <main className="flex-1 p-page-margin md:p-gutter-xl grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_272px] xl:grid-cols-[minmax(0,1fr)_296px] gap-gutter-lg items-start">
          <div id="checker-section" ref={checkerRef} className="min-w-0 flex flex-col gap-gutter-lg">
            <InputBox
              activeTab={activeTab}
              value={inputText}
              onChange={setInputText}
              onClear={handleClear}
              onSubmit={() => runAnalysis(inputText, activeTab)}
              inputRef={inputRef}
              showReadyState={!result}
            />

            {result && (
              <div aria-live="polite" className="flex flex-col gap-gutter-md result-enter">
                <ResultCard result={result} />
                <Reasons reasons={result.reasons} />
                <Actions actions={result.actions} />
              </div>
            )}

            <History items={history} onReload={handleReloadHistory} onClear={() => setHistory([])} />
          </div>

          <Learn onTestTrick={handleTestTrick} />
        </main>
      </div>
    </div>
  );
}
