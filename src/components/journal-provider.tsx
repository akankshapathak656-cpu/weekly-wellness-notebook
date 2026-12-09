import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { sampleEntries, type Entry } from '@/lib/journal';
type JournalState = { entries: Entry[]; save: (entry: Entry) => void; remove: (id: string) => void; clear: () => void; ready: boolean; reminder: boolean; setReminder: (value: boolean) => void; time: string; setTime: (value: string) => void };
const JournalContext = createContext<JournalState | null>(null);
export function JournalProvider({children}: {children: ReactNode}) {
 const [entries,setEntries] = useState<Entry[]>([]); const [ready,setReady] = useState(false); const [reminder,setReminder] = useState(false); const [time,setTime] = useState('20:00');
 useEffect(()=>{setEntries(sampleEntries());setReady(true);},[]);
 const save = (entry: Entry) => setEntries(prev => [entry,...prev.filter(e=>e.id!==entry.id && e.date!==entry.date)]);
 return <JournalContext.Provider value={{entries,save,remove: id=>setEntries(p=>p.filter(e=>e.id!==id)),clear:()=>setEntries([]),ready,reminder,setReminder,time,setTime}}>{children}</JournalContext.Provider>;
}
export function useJournal() { const ctx=useContext(JournalContext); if(!ctx) throw new Error('Journal provider missing'); return ctx; }
