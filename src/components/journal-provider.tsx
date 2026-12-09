import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { sampleEntries, type Entry } from '@/lib/journal';

export type PrivacySettings = {
  aiIncludeNotes: boolean;
  anonymizeNotes: boolean;
  localOnlyMode: boolean;
};

type JournalState = {
  entries: Entry[];
  save: (entry: Entry) => void;
  remove: (id: string) => void;
  clear: () => void;
  clearSamples: () => void;
  ready: boolean;
  reminder: boolean;
  setReminder: (value: boolean) => void;
  time: string;
  setTime: (value: string) => void;
  privacy: PrivacySettings;
  setPrivacy: (updater: Partial<PrivacySettings>) => void;
};

const ENTRIES_KEY = 'mindspace_entries_v1';
const SETTINGS_KEY = 'mindspace_settings_v1';

const defaultPrivacy: PrivacySettings = {
  aiIncludeNotes: true,
  anonymizeNotes: false,
  localOnlyMode: false,
};

const JournalContext = createContext<JournalState | null>(null);

export function JournalProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [ready, setReady] = useState(false);
  const [reminder, setReminder] = useState(false);
  const [time, setTime] = useState('20:00');
  const [privacy, setPrivacyState] = useState<PrivacySettings>(defaultPrivacy);

  // Load saved entries & settings on startup
  useEffect(() => {
    try {
      const rawEntries = localStorage.getItem(ENTRIES_KEY);
      if (rawEntries !== null) {
        setEntries(JSON.parse(rawEntries));
      } else {
        const initial = sampleEntries();
        setEntries(initial);
        localStorage.setItem(ENTRIES_KEY, JSON.stringify(initial));
      }

      const rawSettings = localStorage.getItem(SETTINGS_KEY);
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        if (typeof parsed.reminder === 'boolean') setReminder(parsed.reminder);
        if (typeof parsed.time === 'string') setTime(parsed.time);
        if (parsed.privacy) {
          setPrivacyState({ ...defaultPrivacy, ...parsed.privacy });
        }
      }
    } catch {
      setEntries(sampleEntries());
    }
    setReady(true);
  }, []);

  // Sync entries to localStorage whenever they change
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors
    }
  }, [entries, ready]);

  // Sync settings to localStorage whenever they change
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ reminder, time, privacy }));
    } catch {
      // Ignore storage quota errors
    }
  }, [reminder, time, privacy, ready]);

  const save = (entry: Entry) => {
    setEntries((prev) => {
      const existsById = prev.some((e) => e.id === entry.id);
      if (existsById) {
        return prev.map((e) => (e.id === entry.id ? { ...entry, demo: false } : e));
      }
      return [{ ...entry, demo: false }, ...prev.filter((e) => e.date !== entry.date)];
    });
  };

  const remove = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const clear = () => {
    setEntries([]);
  };

  const clearSamples = () => {
    setEntries((prev) => prev.filter((e) => !e.demo));
  };

  const setPrivacy = (updater: Partial<PrivacySettings>) => {
    setPrivacyState((prev) => ({ ...prev, ...updater }));
  };

  return (
    <JournalContext.Provider
      value={{
        entries,
        save,
        remove,
        clear,
        clearSamples,
        ready,
        reminder,
        setReminder,
        time,
        setTime,
        privacy,
        setPrivacy,
      }}
    >
      {children}
    </JournalContext.Provider>
  );
}

export function useJournal() {
  const ctx = useContext(JournalContext);
  if (!ctx) throw new Error('Journal provider missing');
  return ctx;
}
