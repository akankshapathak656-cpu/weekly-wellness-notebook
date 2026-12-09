      import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { sampleEntries, type Entry } from '@/lib/journal';
import {
  findOrCreateSpreadsheet,
  loadSheetData,
  saveEntriesToSheet,
  savePreferencesToSheet,
} from '@/lib/google-sheets';

export type PrivacySettings = {
  aiIncludeNotes: boolean;
  anonymizeNotes: boolean;
  localOnlyMode: boolean;
};

export type GoogleUser = {
  email: string;
  name: string;
  picture?: string;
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
  user: GoogleUser | null;
  spreadsheetUrl: string | null;
  syncing: boolean;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
};

const ENTRIES_KEY = 'mindspace_entries_v1';
const SETTINGS_KEY = 'mindspace_settings_v1';
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

const defaultPrivacy: PrivacySettings = {
  aiIncludeNotes: true,
  anonymizeNotes: false,
  localOnlyMode: false,
};

const JournalContext = createContext<JournalState | null>(null);

function loadLocalEntries(): Entry[] {
  try {
    const raw = localStorage.getItem(ENTRIES_KEY);
    if (raw !== null) return JSON.parse(raw);
    const initial = sampleEntries();
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(initial));
    return initial;
  } catch {
    return sampleEntries();
  }
}

export function JournalProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [ready, setReady] = useState(false);
  const [reminder, setReminderState] = useState(false);
  const [time, setTimeState] = useState('20:00');
  const [privacy, setPrivacyState] = useState<PrivacySettings>(defaultPrivacy);
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [spreadsheetId, setSpreadsheetId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setEntries(loadLocalEntries());
    try {
      const rawSettings = localStorage.getItem(SETTINGS_KEY);
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        if (typeof parsed.reminder === 'boolean') setReminderState(parsed.reminder);
        if (typeof parsed.time === 'string') setTimeState(parsed.time);
        if (parsed.privacy) {
          setPrivacyState({ ...defaultPrivacy, ...parsed.privacy });
        }
      }
    } catch {
      // Ignore malformed settings
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || user) return;
    try {
      localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
    } catch {
      // Ignore quota errors
    }
  }, [entries, ready, user]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ reminder, time, privacy }));
    } catch {
      // Ignore quota errors
    }
  }, [reminder, time, privacy, ready]);

  const hydrateFromGoogle = useCallback(
    async (token: string) => {
      setSyncing(true);
      try {
        const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (profileRes.ok) {
          const profile = await profileRes.json();
          setUser({
            email: profile.email,
            name: profile.name || profile.email?.split('@')[0] || 'MindSpace User',
            picture: profile.picture,
          });
        }

        const sheetId = await findOrCreateSpreadsheet(token);
        setSpreadsheetId(sheetId);

        const { entries: sheetEntries, preferences } = await loadSheetData(token, sheetId);

        if (sheetEntries.length > 0) {
          setEntries(sheetEntries);
        } else {
          const localReal = loadLocalEntries().filter((e) => !e.demo);
          if (localReal.length > 0) {
            await saveEntriesToSheet(token, sheetId, localReal);
            setEntries(localReal);
          } else {
            setEntries([]);
          }
        }

        if (preferences) {
          setReminderState(preferences.reminder);
          setTimeState(preferences.time);
          setPrivacyState({
            aiIncludeNotes: preferences.aiIncludeNotes,
            anonymizeNotes: preferences.anonymizeNotes,
            localOnlyMode: preferences.localOnlyMode,
          });
        } else {
          await savePreferencesToSheet(token, sheetId, {
            reminder,
            time,
            ...privacy,
          });
        }
      } finally {
        setSyncing(false);
      }
    },
    [privacy, reminder, time]
  );

  const syncEntries = useCallback(
    async (nextEntries: Entry[]) => {
      if (!accessToken || !spreadsheetId || privacy.localOnlyMode) return;
      setSyncing(true);
      try {
        await saveEntriesToSheet(accessToken, spreadsheetId, nextEntries);
      } finally {
        setSyncing(false);
      }
    },
    [accessToken, privacy.localOnlyMode, spreadsheetId]
  );

  const syncPrefs = useCallback(
    async (nextReminder: boolean, nextTime: string, nextPrivacy: PrivacySettings) => {
      if (!accessToken || !spreadsheetId) return;
      await savePreferencesToSheet(accessToken, spreadsheetId, {
        reminder: nextReminder,
        time: nextTime,
        ...nextPrivacy,
      });
    },
    [accessToken, spreadsheetId]
  );

  const save = (entry: Entry) => {
    const cleanEntry: Entry = { ...entry, demo: false };
    setEntries((prev) => {
      const existsById = prev.some((e) => e.id === cleanEntry.id);
      const next = existsById
        ? prev.map((e) => (e.id === cleanEntry.id ? cleanEntry : e))
        : [cleanEntry, ...prev.filter((e) => e.date !== cleanEntry.date)];
      syncEntries(next);
      return next;
    });
  };

  const remove = (id: string) => {
    setEntries((prev) => {
      const next = prev.filter((e) => e.id !== id);
      syncEntries(next);
      return next;
    });
  };

  const clear = () => {
    setEntries([]);
    syncEntries([]);
  };

  const clearSamples = () => {
    setEntries((prev) => prev.filter((e) => !e.demo));
  };

  const setReminder = (value: boolean) => {
    setReminderState(value);
    syncPrefs(value, time, privacy);
  };

  const setTime = (value: string) => {
    setTimeState(value);
    syncPrefs(reminder, value, privacy);
  };

  const setPrivacy = (updater: Partial<PrivacySettings>) => {
    setPrivacyState((prev) => {
      const next = { ...prev, ...updater };
      syncPrefs(reminder, time, next);
      return next;
    });
  };

  const signInWithGoogle = (): Promise<{ error: string | null }> => {
    if (!GOOGLE_CLIENT_ID) {
      return Promise.resolve({ error: 'Google Client ID is not configured in Vercel yet.' });
    }
    const googleObj = (window as any).google;
    if (!googleObj?.accounts?.oauth2) {
      return Promise.resolve({ error: 'Google sign-in script is still loading. Try again in a moment.' });
    }

    return new Promise((resolve) => {
      const client = googleObj.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope:
          'openid email profile https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/spreadsheets',
        callback: async (response: any) => {
          if (response?.error || !response?.access_token) {
            resolve({ error: response?.error_description || 'Google sign-in was cancelled.' });
            return;
          }
          try {
            setAccessToken(response.access_token);
            await hydrateFromGoogle(response.access_token);
            resolve({ error: null });
          } catch (err: any) {
            resolve({ error: err?.message || 'Could not sync with Google Sheets.' });
          }
        },
      });
      client.requestAccessToken({ prompt: 'consent' });
    });
  };

  const signOut = async () => {
    const googleObj = (window as any).google;
    if (accessToken && googleObj?.accounts?.oauth2) {
      googleObj.accounts.oauth2.revoke(accessToken, () => {});
    }
    setAccessToken(null);
    setSpreadsheetId(null);
    setUser(null);
    setEntries(loadLocalEntries());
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
        user,
        spreadsheetUrl: spreadsheetId
          ? `https://docs.google.com/spreadsheets/d/${spreadsheetId}`
          : null,
        syncing,
        signInWithGoogle,
        signOut,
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
