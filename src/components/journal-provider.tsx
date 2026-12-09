import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { sampleEntries, type Entry } from '@/lib/journal';
import { supabase } from '@/lib/supabase';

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
  user: User | null;
  authLoading: boolean;
  syncing: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
};

const ENTRIES_KEY = 'mindspace_entries_v1';
const SETTINGS_KEY = 'mindspace_settings_v1';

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
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [syncing, setSyncing] = useState(false);

  const upsertCloudEntry = useCallback(async (userId: string, entry: Entry) => {
    if (!supabase || entry.demo) return;
    const { data: savedRow, error } = await supabase
      .from('entries')
      .upsert(
        {
          user_id: userId,
          entry_date: entry.date,
          mood: entry.mood,
          note: entry.note,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,entry_date' }
      )
      .select('id')
      .single();

    if (error || !savedRow) {
      console.error('Supabase entry save error:', error);
      return;
    }

    await supabase.from('entry_tags').delete().eq('entry_id', savedRow.id);
    if (entry.tags.length > 0) {
      await supabase.from('entry_tags').insert(
        entry.tags.map((tag) => ({
          entry_id: savedRow.id,
          user_id: userId,
          tag,
        }))
      );
    }
  }, []);

  const syncPreferencesToCloud = useCallback(
    async (userId: string, nextReminder: boolean, nextTime: string, nextPrivacy: PrivacySettings) => {
      if (!supabase) return;
      await supabase.from('preferences').upsert({
        user_id: userId,
        reminder_enabled: nextReminder,
        reminder_time: nextTime,
        ai_include_notes: nextPrivacy.aiIncludeNotes,
        anonymize_notes: nextPrivacy.anonymizeNotes,
        local_only_mode: nextPrivacy.localOnlyMode,
        updated_at: new Date().toISOString(),
      });
    },
    []
  );

  const loadCloudData = useCallback(
    async (currentUser: User) => {
      if (!supabase) return;
      setSyncing(true);
      try {
        // 1. Load user's private entries + relational tags
        const { data: rows, error } = await supabase
          .from('entries')
          .select('id, entry_date, mood, note, entry_tags(tag)')
          .eq('user_id', currentUser.id)
          .order('entry_date', { ascending: false });

        if (!error && rows) {
          if (rows.length > 0) {
            const mapped: Entry[] = rows.map((r: any) => ({
              id: r.id,
              date: r.entry_date,
              mood: r.mood,
              note: r.note || '',
              tags: Array.isArray(r.entry_tags) ? r.entry_tags.map((t: any) => t.tag) : [],
              demo: false,
            }));
            setEntries(mapped);
          } else {
            // Migrate any real local entries created before sign-in
            const localReal = loadLocalEntries().filter((e) => !e.demo);
            if (localReal.length > 0) {
              for (const item of localReal) {
                await upsertCloudEntry(currentUser.id, item);
              }
              setEntries(localReal);
            } else {
              setEntries([]);
            }
          }
        }

        // 2. Load user's preferences
        const { data: pref } = await supabase
          .from('preferences')
          .select('*')
          .eq('user_id', currentUser.id)
          .maybeSingle();

        if (pref) {
          setReminderState(Boolean(pref.reminder_enabled));
          if (pref.reminder_time) setTimeState(pref.reminder_time);
          setPrivacyState({
            aiIncludeNotes: pref.ai_include_notes ?? true,
            anonymizeNotes: pref.anonymize_notes ?? false,
            localOnlyMode: pref.local_only_mode ?? false,
          });
        } else {
          await syncPreferencesToCloud(currentUser.id, reminder, time, privacy);
        }
      } finally {
        setSyncing(false);
      }
    },
    [privacy, reminder, syncPreferencesToCloud, time, upsertCloudEntry]
  );

  // Initial local hydration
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
      // Ignore malformed local settings
    }
    setReady(true);
  }, []);

  // Listen to Supabase Auth session
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      setAuthLoading(false);
      if (sessionUser) {
        loadCloudData(sessionUser);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      if (sessionUser) {
        loadCloudData(sessionUser);
      } else {
        setEntries(loadLocalEntries());
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadCloudData]);

  // Mirror guest mode entries to localStorage
  useEffect(() => {
    if (!ready || user) return;
    try {
      localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
    } catch {
      // Ignore quota errors
    }
  }, [entries, ready, user]);

  // Mirror settings to localStorage
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ reminder, time, privacy }));
    } catch {
      // Ignore quota errors
    }
  }, [reminder, time, privacy, ready]);

  const save = (entry: Entry) => {
    const cleanEntry: Entry = { ...entry, demo: false };
    setEntries((prev) => {
      const existsById = prev.some((e) => e.id === cleanEntry.id);
      if (existsById) {
        return prev.map((e) => (e.id === cleanEntry.id ? cleanEntry : e));
      }
      return [cleanEntry, ...prev.filter((e) => e.date !== cleanEntry.date)];
    });

    if (user && !privacy.localOnlyMode) {
      upsertCloudEntry(user.id, cleanEntry);
    }
  };

  const remove = (id: string) => {
    const target = entries.find((e) => e.id === id);
    setEntries((prev) => prev.filter((e) => e.id !== id));

    if (user && supabase && target && !target.demo) {
      supabase
        .from('entries')
        .delete()
        .eq('user_id', user.id)
        .eq('entry_date', target.date)
        .then();
    }
  };

  const clear = () => {
    setEntries([]);
    if (user && supabase) {
      supabase.from('entries').delete().eq('user_id', user.id).then();
    }
  };

  const clearSamples = () => {
    setEntries((prev) => prev.filter((e) => !e.demo));
  };

  const setReminder = (value: boolean) => {
    setReminderState(value);
    if (user) syncPreferencesToCloud(user.id, value, time, privacy);
  };

  const setTime = (value: string) => {
    setTimeState(value);
    if (user) syncPreferencesToCloud(user.id, reminder, value, privacy);
  };

  const setPrivacy = (updater: Partial<PrivacySettings>) => {
    setPrivacyState((prev) => {
      const next = { ...prev, ...updater };
      if (user) syncPreferencesToCloud(user.id, reminder, time, next);
      return next;
    });
  };

  const signIn = async (email: string, password: string) => {
    if (!supabase) return { error: 'Cloud database is not configured.' };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? error.message : null };
  };

  const signUp = async (email: string, password: string) => {
    if (!supabase) return { error: 'Cloud database is not configured.' };
    const { error } = await supabase.auth.signUp({ email, password });
    return { error: error ? error.message : null };
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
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
        authLoading,
        syncing,
        signIn,
        signUp,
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
