export type AnswerChoice = 'yes' | 'no' | null;

export interface ReflectionEntry {
  id: string;
  createdAt: string;
  targetQuestion: string;
  recipient: string;
  answers: Array<'yes' | 'no'>;
  totalCents: number;
  assessmentTitle: string;
}

export interface ActiveSessionState {
  stage: 'setup' | 'questionnaire' | 'result';
  targetQuestion: string;
  recipient: string;
  answers: AnswerChoice[];
  currentIndex: number;
  savedEntryId: string | null;
}

const HISTORY_KEY = 'seashell_dime_game_history_v1';
const SESSION_KEY = 'seashell_dime_game_session_v1';
const SOUND_KEY = 'seashell_dime_game_sound_v1';

export function loadHistory(): ReflectionEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(entries: ReflectionEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
  } catch {
    // Ignore quota errors
  }
}

export function createDefaultSession(): ActiveSessionState {
  return {
    stage: 'setup',
    targetQuestion: '',
    recipient: '',
    answers: Array(10).fill(null),
    currentIndex: 0,
    savedEntryId: null,
  };
}

export function loadSession(): ActiveSessionState {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return createDefaultSession();
    const parsed = JSON.parse(raw) as Partial<ActiveSessionState>;
    if (
      !parsed ||
      !Array.isArray(parsed.answers) ||
      parsed.answers.length !== 10
    ) {
      return createDefaultSession();
    }
    return {
      stage:
        parsed.stage === 'questionnaire' || parsed.stage === 'result'
          ? parsed.stage
          : 'setup',
      targetQuestion:
        typeof parsed.targetQuestion === 'string' ? parsed.targetQuestion : '',
      recipient: typeof parsed.recipient === 'string' ? parsed.recipient : '',
      answers: parsed.answers.map((a) =>
        a === 'yes' || a === 'no' ? a : null,
      ),
      currentIndex:
        typeof parsed.currentIndex === 'number'
          ? Math.max(0, Math.min(9, parsed.currentIndex))
          : 0,
      savedEntryId:
        typeof parsed.savedEntryId === 'string' ? parsed.savedEntryId : null,
    };
  } catch {
    return createDefaultSession();
  }
}

export function saveSession(session: ActiveSessionState): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore quota errors
  }
}

export function loadSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, String(enabled));
  } catch {
    // Ignore quota errors
  }
}

export type ThemeMode = 'light' | 'dark';
const THEME_KEY = 'seashell_dime_game_theme_v1';

export function loadThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === 'light' || raw === 'dark') return raw;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Ignore quota errors
  }
}

const WAVE_ENABLED_KEY = 'seashell_dime_game_wave_enabled_v1';
const WAVE_VOLUME_KEY = 'seashell_dime_game_wave_volume_v1';

export function loadWaveEnabled(): boolean {
  try {
    return localStorage.getItem(WAVE_ENABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveWaveEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(WAVE_ENABLED_KEY, String(enabled));
  } catch {
    // Ignore quota errors
  }
}

export function loadWaveVolume(): number {
  try {
    const raw = localStorage.getItem(WAVE_VOLUME_KEY);
    if (raw === null) return 0.35;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return 0.35;
    return Math.max(0, Math.min(1, parsed));
  } catch {
    return 0.35;
  }
}

export function saveWaveVolume(volume: number): void {
  try {
    localStorage.setItem(WAVE_VOLUME_KEY, String(Math.max(0, Math.min(1, volume))));
  } catch {
    // Ignore quota errors
  }
}

const JAR_LOCKED_KEY = 'seashell_dime_game_jar_locked_v1';

export function loadJarLocked(): boolean {
  try {
    return localStorage.getItem(JAR_LOCKED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveJarLocked(locked: boolean): void {
  try {
    localStorage.setItem(JAR_LOCKED_KEY, String(locked));
  } catch {
    // Ignore quota errors
  }
}

