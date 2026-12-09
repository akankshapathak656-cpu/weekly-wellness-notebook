export const moods = [
  { value: 1, label: 'Rough', emoji: '😔', color: 'rough' },
  { value: 2, label: 'Low', emoji: '🙁', color: 'low' },
  { value: 3, label: 'Okay', emoji: '😐', color: 'okay' },
  { value: 4, label: 'Good', emoji: '🙂', color: 'good' },
  { value: 5, label: 'Great', emoji: '😄', color: 'great' },
];
export const tags = ['Exam', 'Studies', 'Family', 'Friends', 'Health', 'Personal'];
export type Entry = { id: string; date: string; mood: number; note: string; tags: string[]; demo?: boolean };
export function dateKey(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; }
export function sampleEntries(): Entry[] {
  return [4,3,5,4,2,4].map((mood, i) => { const d = new Date(); d.setDate(d.getDate()-i-1); return { id: `demo-${i}`, date: dateKey(d), mood, note: ['A little fresh air and a good conversation made all the difference today.', 'Taking things one step at a time. Giving myself permission to slow down.', 'Finished what I set out to do and made time for the people I love.', 'A quiet morning, a clear mind. Feeling grateful for the small things.', 'A lot on my mind today. Tomorrow is a chance to start again.', 'Found a little balance between being productive and taking care of myself.'][i] ?? '', tags: i % 2 ? ['Studies', 'Personal'] : ['Friends', 'Health'], demo: true }; });
}
export function stats(entries: Entry[]) {
 const counts = moods.map(m => entries.filter(e => e.mood === m.value).length);
 const total = entries.reduce((sum,e)=>sum+e.mood,0);
 const max = Math.max(...counts);
 return { average: entries.length ? total / entries.length : 0, counts, frequent: max ? moods[counts.indexOf(max)] : undefined };
}
export function filterEntries(entries: Entry[], q: string, mood: string) { return entries.filter(e => (!mood || String(e.mood) === mood) && `${e.note} ${e.tags.join(' ')} ${e.date}`.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>b.date.localeCompare(a.date)); }
export function weekEntries(entries: Entry[]) { const d = new Date(); d.setDate(d.getDate()-6); const start = dateKey(d); return entries.filter(e => e.date >= start && e.date <= dateKey()); }
