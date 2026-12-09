import {describe,it,expect} from 'vitest';
import {stats,filterEntries,moods,type Entry} from '@/lib/journal';
const entries:Entry[]=[{id:'1',date:'2026-12-08',mood:4,note:'Exam went well',tags:['Exam']},{id:'2',date:'2026-12-09',mood:2,note:'Resting',tags:['Health']},{id:'3',date:'2026-12-07',mood:4,note:'Walk with friends',tags:['Friends']}];
describe('Journal rules',()=>{
 it('offers five mood values from 1 to 5',()=>expect(moods.map(m=>m.value)).toEqual([1,2,3,4,5]));
 it('averages mood scores and counts the most frequent mood',()=>{const s=stats(entries);expect(s.average).toBeCloseTo(10/3);expect(s.frequent?.value).toBe(4);expect(s.counts).toEqual([0,1,0,2,0]);});
 it('searches notes and tags without case sensitivity',()=>expect(filterEntries(entries,'HEALTH','').map(e=>e.id)).toEqual(['2']));
 it('filters by mood and returns newest entries first',()=>expect(filterEntries(entries,'','4').map(e=>e.id)).toEqual(['1','3']));
 it('handles an empty journal without invented statistics',()=>{expect(stats([]).average).toBe(0);expect(stats([]).frequent).toBeUndefined();});
});
