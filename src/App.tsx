import {App as CapacitorApp} from '@capacitor/app';
import {Capacitor} from '@capacitor/core';
import {StatusBar, Style} from '@capacitor/status-bar';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  History,
  Lock,
  LockOpen,
  Minus,
  Moon,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AboutDbtModal} from './components/AboutDbtModal';
import {HistorySheet} from './components/HistorySheet';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {TransparentShellJar} from './components/TransparentShellJar';
import {
  DBT_ATTRIBUTION,
  DBT_QUESTIONS,
  getAssessmentForCents,
} from './data/dbtDimeGame';
import {
  playShellCollisionSound,
  playShellDropSound,
  playShellPourOutSound,
  playShellShakeSound,
  playShellSupercutSound,
  playSoftGlassTap,
  setWaveAmbience,
} from './utils/shellSound';
import {
  ActiveSessionState,
  createDefaultSession,
  loadHistory,
  loadJarLocked,
  loadSession,
  loadSoundEnabled,
  loadThemeMode,
  loadWaveEnabled,
  loadWaveVolume,
  ReflectionEntry,
  saveHistory,
  saveJarLocked,
  saveSession,
  saveSoundEnabled,
  saveThemeMode,
  saveWaveEnabled,
  saveWaveVolume,
  ThemeMode,
} from './utils/storage';

export default function App() {
  const prefersReducedMotion = useReducedMotion();

  const [session, setSession] = useState<ActiveSessionState>(() =>
    loadSession(),
  );
  const [history, setHistory] = useState<ReflectionEntry[]>(() =>
    loadHistory(),
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    loadSoundEnabled(),
  );
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadThemeMode());
  const [waveEnabled, setWaveEnabled] = useState<boolean>(() =>
    loadWaveEnabled(),
  );
  const [waveVolume, setWaveVolume] = useState<number>(() => loadWaveVolume());
  const [jarLocked, setJarLocked] = useState<boolean>(() => loadJarLocked());
  const [shakeSignal, setShakeSignal] = useState<{
    nonce: number;
    x: number;
    y: number;
  }>({nonce: 0, x: 0, y: 0});

  const [inputError, setInputError] = useState<string>('');
  const [aboutOpen, setAboutOpen] = useState<boolean>(false);
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [showBreakdown, setShowBreakdown] = useState<boolean>(false);
  const [audioMenuOpen, setAudioMenuOpen] = useState<boolean>(false);
  const audioMenuRef = useRef<HTMLDivElement | null>(null);
  const lastShakeAtRef = useRef<number>(0);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    saveSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    saveJarLocked(jarLocked);
  }, [jarLocked]);

  useEffect(() => {
    saveWaveEnabled(waveEnabled);
  }, [waveEnabled]);

  useEffect(() => {
    saveWaveVolume(waveVolume);
  }, [waveVolume]);

  useEffect(() => {
    if (!waveEnabled) return;
    const unlock = () => {
      setWaveAmbience(true, waveVolume);
    };
    window.addEventListener('pointerdown', unlock, {once: true});
    return () => {
      window.removeEventListener('pointerdown', unlock);
    };
  }, [waveEnabled, waveVolume]);

  useEffect(() => {
    return () => {
      setWaveAmbience(false, 0);
    };
  }, []);

  useEffect(() => {
    const isDark = themeMode === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0F1513' : '#1F6B60');
    }
    saveThemeMode(themeMode);

    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({
        style: isDark ? Style.Dark : Style.Light,
      }).catch(() => {});
      StatusBar.setBackgroundColor({
        color: isDark ? '#0F1513' : '#F6F8F6',
      }).catch(() => {});
    }
  }, [themeMode]);

  const navStateRef = useRef({
    audioMenuOpen,
    aboutOpen,
    historyOpen,
    stage: session.stage,
    currentIndex: session.currentIndex,
    waveEnabled,
    waveVolume,
  });
  navStateRef.current = {
    audioMenuOpen,
    aboutOpen,
    historyOpen,
    stage: session.stage,
    currentIndex: session.currentIndex,
    waveEnabled,
    waveVolume,
  };

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const backPromise = CapacitorApp.addListener('backButton', () => {
      const current = navStateRef.current;
      if (current.audioMenuOpen) {
        setAudioMenuOpen(false);
        return;
      }
      if (current.aboutOpen) {
        setAboutOpen(false);
        return;
      }
      if (current.historyOpen) {
        setHistoryOpen(false);
        return;
      }
      if (current.stage === 'questionnaire') {
        if (current.currentIndex > 0) {
          setSession((prev) => {
            const prevIdx = prev.currentIndex - 1;
            const updated = [...prev.answers];
            updated[prevIdx] = null;
            return {
              ...prev,
              answers: updated,
              currentIndex: prevIdx,
            };
          });
        } else {
          setInputError('');
          setShowBreakdown(false);
          setSession(createDefaultSession());
        }
        return;
      }
      if (current.stage === 'result') {
        setInputError('');
        setShowBreakdown(false);
        setSession(createDefaultSession());
        return;
      }
      CapacitorApp.minimizeApp().catch(() => {});
    });

    const statePromise = CapacitorApp.addListener(
      'appStateChange',
      ({isActive}) => {
        const current = navStateRef.current;
        if (!isActive) {
          setWaveAmbience(false, 0);
        } else if (current.waveEnabled) {
          setWaveAmbience(true, current.waveVolume);
        }
      },
    );

    return () => {
      backPromise.then((handle) => handle.remove()).catch(() => {});
      statePromise.then((handle) => handle.remove()).catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (!audioMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        audioMenuRef.current &&
        !audioMenuRef.current.contains(event.target as Node)
      ) {
        setAudioMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAudioMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [audioMenuOpen]);

  useEffect(() => {
    const handleButtonTap = (event: MouseEvent) => {
      if (!soundEnabled) return;
      const target = event.target as Element | null;
      const button = target?.closest('button');
      if (!button || button.disabled) return;
      if (button.getAttribute('data-mute-toggle') === 'true') return;
      playSoftGlassTap();
    };
    document.addEventListener('click', handleButtonTap, true);
    return () => {
      document.removeEventListener('click', handleButtonTap, true);
    };
  }, [soundEnabled]);

  // Count shells from completed answers up to current progress (or all 10 on result)
  const shellCount = useMemo(() => {
    if (session.stage === 'setup') return 0;
    if (session.stage === 'result') {
      return session.answers.filter((a) => a === 'yes').length;
    }
    return session.answers
      .slice(0, session.currentIndex)
      .filter((a) => a === 'yes').length;
  }, [session.stage, session.answers, session.currentIndex]);

  const canShakeJar = shellCount > 0 && !jarLocked;

  const triggerJarShake = useCallback(
    (intensity = 1, dirX = 1, dirY = -0.35) => {
      if (shellCount <= 0 || jarLocked) return;
      const now = performance.now();
      if (now - lastShakeAtRef.current < 140) return;
      lastShakeAtRef.current = now;

      setShakeSignal((prev) => ({
        nonce: prev.nonce + 1,
        x: Math.max(-1.2, Math.min(1.2, dirX)),
        y: Math.max(-1.2, Math.min(1.2, dirY)),
      }));

      if (soundEnabled) {
        playShellShakeSound(shellCount, intensity);
      }
    },
    [shellCount, jarLocked, soundEnabled],
  );

  const handleShellCollision = useCallback(
    (kind: 'wall' | 'shell', shellIndex: number, intensity: number) => {
      if (!soundEnabled) return;
      playShellCollisionSound(kind, shellIndex, intensity);
    },
    [soundEnabled],
  );

  const handleToggleJarLock = () => {
    setJarLocked((prev) => !prev);
  };

  const totalCents = shellCount * 10;
  const currentQuestion = DBT_QUESTIONS[session.currentIndex] ?? DBT_QUESTIONS[0];
  const assessment = useMemo(
    () => getAssessmentForCents(totalCents),
    [totalCents],
  );

  const handleStartCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = session.targetQuestion.trim();
    if (!trimmed) {
      setInputError('Enter the question you are thinking about asking.');
      return;
    }
    setInputError('');
    setShowBreakdown(false);
    setSession({
      stage: 'questionnaire',
      targetQuestion: trimmed,
      recipient: session.recipient.trim(),
      answers: Array(10).fill(null),
      currentIndex: 0,
      savedEntryId: null,
    });
  };

  const handleFillSample = () => {
    setInputError('');
    setSession((prev) => ({
      ...prev,
      targetQuestion:
        'Could we talk tonight about splitting our shared weekend responsibilities more evenly?',
      recipient: 'Partner',
    }));
  };

  const handleAnswer = (choice: 'yes' | 'no') => {
    const idx = session.currentIndex;
    const updatedAnswers = [...session.answers];
    updatedAnswers[idx] = choice;

    const yesCountSoFar = updatedAnswers
      .slice(0, idx + 1)
      .filter((a) => a === 'yes').length;

    if (choice === 'yes' && soundEnabled) {
      playShellDropSound(yesCountSoFar);
    }

    if (idx < DBT_QUESTIONS.length - 1) {
      setSession((prev) => ({
        ...prev,
        answers: updatedAnswers,
        currentIndex: idx + 1,
      }));
      return;
    }

    // Completed all 10 questions — supercut of rising shell pips for the final tally
    if (soundEnabled && yesCountSoFar > 0) {
      playShellSupercutSound(yesCountSoFar, choice === 'yes' ? 0.36 : 0.1);
    }

    const finalAnswers = updatedAnswers.map((a) => (a === 'yes' ? 'yes' : 'no'));
    const finalCents =
      finalAnswers.filter((a) => a === 'yes').length * 10;
    const finalAssessment = getAssessmentForCents(finalCents);

    const entryId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const newEntry: ReflectionEntry = {
      id: entryId,
      createdAt: new Date().toISOString(),
      targetQuestion: session.targetQuestion.trim(),
      recipient: session.recipient.trim(),
      answers: finalAnswers,
      totalCents: finalCents,
      assessmentTitle: finalAssessment.title,
    };

    setHistory((prev) => [newEntry, ...prev]);
    setSession((prev) => ({
      ...prev,
      stage: 'result',
      answers: finalAnswers,
      savedEntryId: entryId,
    }));
  };

  const handleStepBack = () => {
    if (session.currentIndex <= 0) return;
    setSession((prev) => {
      const prevIdx = prev.currentIndex - 1;
      const updated = [...prev.answers];
      updated[prevIdx] = null;
      return {
        ...prev,
        answers: updated,
        currentIndex: prevIdx,
      };
    });
  };

  const handleResetToSetup = () => {
    if (soundEnabled && shellCount > 0) {
      playShellPourOutSound(shellCount);
    }
    setInputError('');
    setShowBreakdown(false);
    setSession(createDefaultSession());
  };

  const handleDeleteEntry = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAllHistory = () => {
    setHistory([]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      {/* Compact Material You Top App Bar (56px, <=15% viewport height) */}
      <header className="sticky top-0 z-30 pt-safe bg-[var(--md-surface)]/92 backdrop-blur-md border-b border-[var(--md-outline-variant)]">
        <div className="max-w-5xl mx-auto h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleResetToSetup}
            className="font-display text-base sm:text-lg font-semibold tracking-wider text-[var(--md-on-surface)] whitespace-nowrap shrink-0 cursor-pointer text-left"
          >
            SHELL ORACLE
          </button>

          <nav
            aria-label="App tools"
            className="flex items-center gap-1 sm:gap-2 shrink-0"
          >
            <button
              type="button"
              onClick={() =>
                setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'))
              }
              aria-pressed={themeMode === 'dark'}
              aria-label={
                themeMode === 'dark'
                  ? 'Switch to light mode'
                  : 'Switch to dark mode'
              }
              title={
                themeMode === 'dark'
                  ? 'Switch to light mode'
                  : 'Switch to dark mode'
              }
              className="min-h-[44px] min-w-[44px] px-2.5 flex items-center justify-center gap-1.5 rounded-full text-xs font-medium text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {themeMode === 'dark' ? (
                <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {themeMode === 'dark' ? 'Light' : 'Dark'}
              </span>
            </button>

            <div ref={audioMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setAudioMenuOpen((prev) => !prev)}
                aria-haspopup="true"
                aria-expanded={audioMenuOpen}
                aria-label="Audio settings"
                title="Audio settings"
                className={`min-h-[44px] min-w-[44px] px-2.5 flex items-center justify-center rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  audioMenuOpen
                    ? 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)]'
                    : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)]'
                }`}
              >
                {soundEnabled || waveEnabled ? (
                  <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
              </button>

              {audioMenuOpen && (
                <div
                  role="dialog"
                  aria-label="Audio settings"
                  className="absolute right-0 mt-2 w-72 rounded-3xl bg-[var(--md-surface)] border border-[var(--md-outline-variant)] shadow-xl p-4 space-y-4 z-50"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-4 h-4 text-[var(--md-primary)] shrink-0"
                        aria-hidden="true"
                      >
                        <path d="M3.5 13C2.5 7.5 6.8 4 12 4s9.5 3.5 8.5 9c-.8 3.2-3.4 4.5-5.3 6H8.8C6.9 17.5 4.3 16.2 3.5 13Z" />
                        <path d="M12 4.5V19M7.8 5.8 10 19M16.2 5.8 14 19" />
                      </svg>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--md-on-surface)]">
                          Shell audio
                        </p>
                        <p className="text-xs text-[var(--md-on-surface-variant)]">
                          Drop clink &amp; ending rattle
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={soundEnabled}
                      aria-label="Toggle shell audio"
                      data-mute-toggle="true"
                      onClick={() => {
                        const next = !soundEnabled;
                        setSoundEnabled(next);
                        if (next) {
                          playSoftGlassTap();
                        }
                      }}
                      className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                        soundEnabled
                          ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                          : 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface-variant)]'
                      }`}
                    >
                      {soundEnabled ? 'On' : 'Off'}
                    </button>
                  </div>

                  <div className="pt-3 border-t border-[var(--md-outline-variant)] space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <Waves
                          className="w-4 h-4 text-[var(--md-primary)] shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--md-on-surface)]">
                            Wave ambience
                          </p>
                          <p className="text-xs text-[var(--md-on-surface-variant)]">
                            Soft crashing surf
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={waveEnabled}
                        aria-label="Toggle ocean wave ambience"
                        onClick={() => {
                          const next = !waveEnabled;
                          setWaveEnabled(next);
                          setWaveAmbience(next, waveVolume);
                        }}
                        className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                          waveEnabled
                            ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                            : 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface-variant)]'
                        }`}
                      >
                        {waveEnabled ? 'On' : 'Off'}
                      </button>
                    </div>

                    <div className="flex items-center gap-3 min-h-[44px]">
                      <label
                        htmlFor="wave-volume-slider"
                        className="text-xs text-[var(--md-on-surface-variant)] shrink-0"
                      >
                        Waves
                      </label>
                      <input
                        id="wave-volume-slider"
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={Math.round(waveVolume * 100)}
                        aria-label="Ocean wave ambience volume"
                        onChange={(e) => {
                          const nextVol = Number(e.target.value) / 100;
                          setWaveVolume(nextVol);
                          if (waveEnabled) {
                            setWaveAmbience(true, nextVol);
                          }
                        }}
                        className="flex-1 h-1.5 rounded-full cursor-pointer accent-[var(--md-primary)] bg-[var(--md-surface-container-high)]"
                      />
                      <span className="font-mono-tabular text-xs text-[var(--md-on-surface-variant)] w-9 text-right shrink-0">
                        {Math.round(waveVolume * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              aria-label="Acknowledgements"
              className="min-h-[44px] min-w-[44px] px-2.5 flex items-center justify-center gap-1.5 rounded-full text-xs font-medium text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Acknowledgements</span>
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              aria-label={`Saved reflections (${history.length})`}
              className="min-h-[44px] min-w-[44px] px-2.5 flex items-center justify-center gap-1.5 rounded-full text-xs font-medium text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">
                History{history.length > 0 ? ` (${history.length})` : ''}
              </span>
            </button>

            <PWAInstallButton />
          </nav>
        </div>
      </header>

      {/* Main Responsive Workspace */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 pb-safe">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Transparent Glass Jar & Live Progress Column (Top on Mobile, Right Anchor on Desktop) */}
          <aside className="lg:col-span-5 lg:order-2 lg:sticky lg:top-20 rounded-3xl bg-[var(--md-surface-container-low)] border border-[var(--md-outline-variant)] p-5 sm:p-7 flex flex-col items-center">
            <div className="w-full flex items-center justify-between text-xs text-[var(--md-on-surface-variant)] mb-2">
              <button
                type="button"
                onClick={handleToggleJarLock}
                aria-pressed={jarLocked}
                aria-label={
                  jarLocked
                    ? 'Unlock jar physics toy'
                    : 'Lock jar physics toy'
                }
                title={
                  jarLocked
                    ? 'Jar physics locked (tap to unlock)'
                    : 'Jar physics unlocked (tap to lock)'
                }
                className={`min-h-[44px] min-w-[44px] -my-2.5 -ml-3 inline-flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                  jarLocked
                    ? 'text-[var(--md-on-surface)] bg-[var(--md-surface-container-high)]'
                    : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)]'
                }`}
              >
                {jarLocked ? (
                  <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <LockOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
              </button>
              <span className="font-mono-tabular">
                {session.stage === 'setup'
                  ? 'Ready · 0 / 10'
                  : session.stage === 'result'
                    ? '10 / 10 complete'
                    : `Step ${String(session.currentIndex + 1).padStart(2, '0')} / 10`}
              </span>
            </div>

            <TransparentShellJar
              shellCount={shellCount}
              canShake={canShakeJar}
              isLocked={jarLocked}
              shakeSignal={shakeSignal}
              onShakeTrigger={triggerJarShake}
              onCollision={handleShellCollision}
            />

            {/* Clean 10-step progress bar (no pill clutter) */}
            <div
              className="w-full mt-5 pt-4 border-t border-[var(--md-outline-variant)]"
              aria-label="Question progress"
            >
              <div className="grid grid-cols-10 gap-1.5">
                {DBT_QUESTIONS.map((q, idx) => {
                  const ans =
                    session.stage === 'setup' ? null : session.answers[idx];
                  const isCurrent =
                    session.stage === 'questionnaire' &&
                    idx === session.currentIndex;

                  let barClass = 'bg-[var(--md-surface-container-high)]';
                  if (ans === 'yes') {
                    barClass = 'bg-[var(--md-primary)]';
                  } else if (ans === 'no') {
                    barClass = 'bg-[var(--md-on-surface-variant)]/35';
                  } else if (isCurrent) {
                    barClass = 'bg-[var(--md-primary)]/40';
                  }

                  return (
                    <div
                      key={q.id}
                      title={`Q${q.id}: ${q.factor}`}
                      className={`h-1.5 rounded-full transition-colors duration-200 ${barClass}`}
                    />
                  );
                })}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--md-on-surface-variant)] font-mono-tabular">
                <span>0 Wait</span>
                <span>5 Graceful</span>
                <span>10 Firm</span>
              </div>
            </div>
          </aside>

          {/* Interactive Flow Surface Column (Bottom Thumb-Zone Friendly on Mobile, Left on Desktop) */}
          <section className="lg:col-span-7 lg:order-1">
            {session.stage === 'setup' && (
              <div className="rounded-3xl bg-[var(--md-surface-container-low)] border border-[var(--md-outline-variant)] p-6 sm:p-8 space-y-6">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[var(--md-primary)]">
                    Interpersonal Effectiveness • DBT
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--md-on-surface)] [text-wrap:balance]">
                    Decide whether—and how strongly—to ask your question.
                  </h1>
                  <p className="text-sm sm:text-base text-[var(--md-on-surface-variant)] leading-relaxed">
                    Answer 10 questions. Each “Yes” drops a seashell into your jar; each “No” moves to the next step. At the end, your shell tally will reveal guidance informed by DBT.
                  </p>
                </div>

                <form onSubmit={handleStartCheckIn} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="target-question-input"
                      className="block text-sm font-medium text-[var(--md-on-surface)]"
                    >
                      What question are you considering asking?
                    </label>
                    <textarea
                      id="target-question-input"
                      rows={3}
                      value={session.targetQuestion}
                      onChange={(e) => {
                        if (inputError) setInputError('');
                        setSession((prev) => ({
                          ...prev,
                          targetQuestion: e.target.value,
                        }));
                      }}
                      placeholder="e.g., Could we pause before making big decisions without checking in with each other first?"
                      className="w-full rounded-2xl bg-[var(--md-surface)] border border-[var(--md-outline)] px-4 py-3 text-base text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/65 focus:outline-none focus:border-[var(--md-primary)] focus:ring-2 focus:ring-[var(--md-primary)]/20 transition"
                    />
                    {inputError && (
                      <p
                        role="alert"
                        className="text-xs font-medium text-[var(--md-danger)]"
                      >
                        {inputError}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="recipient-input"
                      className="block text-sm font-medium text-[var(--md-on-surface)]"
                    >
                      Who are you considering asking?{' '}
                      <span className="font-normal text-[var(--md-on-surface-variant)]">
                        (optional)
                      </span>
                    </label>
                    <input
                      id="recipient-input"
                      type="text"
                      value={session.recipient}
                      onChange={(e) =>
                        setSession((prev) => ({
                          ...prev,
                          recipient: e.target.value,
                        }))
                      }
                      placeholder="e.g., Partner, Manager, Sister, Friend"
                      className="w-full min-h-[48px] rounded-2xl bg-[var(--md-surface)] border border-[var(--md-outline)] px-4 py-2.5 text-base text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/65 focus:outline-none focus:border-[var(--md-primary)] focus:ring-2 focus:ring-[var(--md-primary)]/20 transition"
                    />
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3">
                    <button
                      type="submit"
                      className="w-full sm:w-auto flex-1 min-h-[52px] px-6 py-3 rounded-full bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] text-sm font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span className="tracking-wider">BEGIN</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={handleFillSample}
                      className="min-h-[44px] px-4 py-2 rounded-full text-xs font-medium text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)] transition whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Try sample question
                    </button>
                  </div>
                </form>

                <div className="pt-4 border-t border-[var(--md-outline-variant)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--md-on-surface-variant)]">
                  <span>
                    Grounded in {DBT_ATTRIBUTION.creator}’s DBT Interpersonal Effectiveness skills.
                  </span>
                  <button
                    type="button"
                    onClick={() => setAboutOpen(true)}
                    className="font-medium text-[var(--md-primary)] hover:underline whitespace-nowrap shrink-0 cursor-pointer py-1"
                  >
                    Acknowledgements &amp; Guidance Scale
                  </button>
                </div>
              </div>
            )}

            {session.stage === 'questionnaire' && (
              <div className="rounded-3xl bg-[var(--md-surface-container-low)] border border-[var(--md-outline-variant)] p-6 sm:p-8 flex flex-col justify-between min-h-[360px] space-y-6">
                {/* Target question recall */}
                <div className="rounded-2xl bg-[var(--md-surface-container)] border border-[var(--md-outline-variant)] px-4 py-3">
                  <p className="text-xs text-[var(--md-on-surface-variant)]">
                    {session.recipient
                      ? `Considering asking ${session.recipient}`
                      : 'Question you are considering'}
                  </p>
                  <p className="text-sm font-medium text-[var(--md-on-surface)] mt-0.5 line-clamp-2">
                    “{session.targetQuestion}”
                  </p>
                </div>

                {/* Current sequential DBT question */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentQuestion.id}
                    initial={
                      prefersReducedMotion ? {opacity: 1} : {opacity: 0, y: 8}
                    }
                    animate={{opacity: 1, y: 0}}
                    exit={
                      prefersReducedMotion ? {opacity: 1} : {opacity: 0, y: -8}
                    }
                    transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
                    className="space-y-3 py-2"
                  >
                    <div className="flex items-center gap-2 text-xs text-[var(--md-primary)] font-mono-tabular">
                      <span className="font-semibold">
                        Question {String(currentQuestion.id).padStart(2, '0')} of 10
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans font-medium">
                        {currentQuestion.factor}
                      </span>
                    </div>

                    <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--md-on-surface)] leading-snug [text-wrap:balance]">
                      {currentQuestion.prompt}
                    </h2>

                    <p className="text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
                      {currentQuestion.reflectionHint}
                    </p>
                  </motion.div>
                </AnimatePresence>

                {/* Primary Thumb-Zone Decision Controls */}
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleAnswer('no')}
                      className="min-h-[54px] px-5 py-3 rounded-2xl bg-[var(--md-secondary-container)] hover:brightness-95 text-[var(--md-on-secondary-container)] text-base font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>No</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAnswer('yes')}
                      className="min-h-[54px] px-5 py-3 rounded-2xl bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] text-base font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Yes</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular text-sm opacity-95">
                        +1 shell
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={handleStepBack}
                      disabled={session.currentIndex === 0}
                      className="min-h-[44px] px-3 py-2 -ml-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] disabled:opacity-35 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Previous</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetToSetup}
                      className="min-h-[44px] px-3 py-2 -mr-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Start over</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {session.stage === 'result' && (
              <motion.div
                initial={prefersReducedMotion ? {opacity: 1} : {opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                className="rounded-3xl bg-[var(--md-surface-container-low)] border border-[var(--md-outline-variant)] p-6 sm:p-8 space-y-6"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-[var(--md-primary)] font-mono-tabular">
                    <span className="font-semibold">
                      Final Tally: {shellCount} of 10 seashells
                    </span>
                  </div>

                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--md-on-surface)] [text-wrap:balance]">
                    {assessment.title}
                  </h1>
                  <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">
                    Recommended stance: {assessment.stance}
                  </p>
                  <p className="text-sm sm:text-base text-[var(--md-on-surface-variant)] leading-relaxed pt-1">
                    {assessment.guidance}
                  </p>
                </div>

                {/* Original Question Box */}
                <div className="rounded-2xl bg-[var(--md-surface)] border border-[var(--md-outline-variant)] p-4 space-y-1">
                  <p className="text-xs text-[var(--md-on-surface-variant)]">
                    {session.recipient
                      ? `Your question for ${session.recipient}`
                      : 'Your question'}
                  </p>
                  <p className="text-sm sm:text-base font-medium text-[var(--md-on-surface)]">
                    “{session.targetQuestion}”
                  </p>
                </div>

                {/* Wise Mind Check */}
                <div className="rounded-2xl bg-[var(--md-surface-container)] border border-[var(--md-outline-variant)] p-4 space-y-1.5">
                  <h2 className="font-display text-sm font-semibold text-[var(--md-on-surface)]">
                    Wise Mind Check
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
                    {DBT_ATTRIBUTION.wiseMindNote}
                  </p>
                </div>

                {/* Expandable 10-question breakdown */}
                <div className="border-t border-[var(--md-outline-variant)] pt-3">
                  <button
                    type="button"
                    onClick={() => setShowBreakdown((prev) => !prev)}
                    aria-expanded={showBreakdown}
                    className="w-full min-h-[44px] flex items-center justify-between text-sm font-medium text-[var(--md-on-surface)] hover:text-[var(--md-primary)] transition-colors cursor-pointer"
                  >
                    <span>Review your 10 answers</span>
                    {showBreakdown ? (
                      <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  {showBreakdown && (
                    <div className="mt-2 divide-y divide-[var(--md-outline-variant)] border-y border-[var(--md-outline-variant)]">
                      {DBT_QUESTIONS.map((q, idx) => {
                        const isYes = session.answers[idx] === 'yes';
                        return (
                          <div
                            key={q.id}
                            className="py-2.5 flex items-start justify-between gap-4"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-mono-tabular text-[var(--md-on-surface-variant)]">
                                {String(q.id).padStart(2, '0')} · {q.factor}
                              </p>
                              <p className="text-sm text-[var(--md-on-surface)] mt-0.5">
                                {q.prompt}
                              </p>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-mono-tabular shrink-0 mt-0.5 ${
                                isYes
                                  ? 'text-[var(--md-primary)] font-semibold'
                                  : 'text-[var(--md-on-surface-variant)]'
                              }`}
                            >
                              {isYes ? (
                                <Check
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Minus
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                              )}
                              {isYes ? 'Yes · +1 shell' : 'No'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Primary Next Actions */}
                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleResetToSetup}
                    className="flex-1 min-h-[52px] px-6 py-3 rounded-full bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] text-sm font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Reflect on Another Question</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHistoryOpen(true)}
                    className="min-h-[52px] px-5 py-3 rounded-full bg-[var(--md-secondary-container)] hover:brightness-95 text-[var(--md-on-secondary-container)] text-sm font-medium inline-flex items-center justify-center gap-2 active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <History className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>View History ({history.length})</span>
                  </button>
                </div>

                <p className="text-xs text-[var(--md-on-surface-variant)]">
                  Saved privately to this device · Grounded in {DBT_ATTRIBUTION.creator}’s DBT Interpersonal Effectiveness.
                </p>
              </motion.div>
            )}
          </section>
        </div>
      </main>

      <AboutDbtModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <HistorySheet
        open={historyOpen}
        entries={history}
        onClose={() => setHistoryOpen(false)}
        onDeleteEntry={handleDeleteEntry}
        onClearAll={handleClearAllHistory}
      />
      <OfflineIndicator />
    </div>
  );
}
