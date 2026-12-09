import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { TrendingUp, Heart, CalendarDays, Sparkles, Loader2 } from 'lucide-react';
import { Heading, PageMeta, WeekChart } from '@/components/mindspace';
import { useJournal } from '@/components/journal-provider';
import { moods, stats, weekEntries } from '@/lib/journal';

export const Route = createFileRoute('/trends')({
  component: Trends,
  head: () => PageMeta('Mood trends', 'Find gentle perspective in your weekly mood patterns.'),
});

function Trends() {
  const { entries, privacy } = useJournal();
  const week = weekEntries(entries);
  const s = stats(week);

  const [aiText, setAiText] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  const generateInsight = async () => {
    if (privacy.localOnlyMode) {
      setError('Local-only privacy mode is turned on. Disable it in Privacy & settings to use Gemini AI.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const sanitizedEntries = week.map((e) => ({
        date: e.date,
        mood: e.mood,
        tags: e.tags,
        note: privacy.aiIncludeNotes ? e.note : '[Note hidden by privacy setting]',
      }));

      const res = await fetch('/api/reflect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries: sanitizedEntries }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate reflection');
      setAiText(data.insight);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Heading
        eyebrow="NOTICE THE LITTLE PATTERNS"
        title="Your emotional landscape"
        description="Not a scorecard. Just a little perspective on how you’ve been feeling."
      />
      <div className="stat-grid">
        <section className="card stat-card">
          <TrendingUp size={20} />
          <span>Average weekly mood</span>
          <strong>
            {s.average.toFixed(1)}
            <small> / 5</small>
          </strong>
          <p>A snapshot of your week</p>
        </section>
        <section className="card stat-card">
          <Heart size={20} />
          <span>Most frequent mood</span>
          <strong>
            {s.frequent?.emoji} {s.frequent?.label ?? 'No entries'}
          </strong>
          <p>Your most familiar feeling</p>
        </section>
        <section className="card stat-card">
          <CalendarDays size={20} />
          <span>Days you checked in</span>
          <strong>
            {new Set(week.map((e) => e.date)).size}
            <small> / 7</small>
          </strong>
          <p>Each check-in is an act of care</p>
        </section>
      </div>

      <div className="trends-grid">
        <section className="card trend-chart-card">
          <div className="card-title">
            <h2>Your week in feelings</h2>
            <span className="small-label">LAST 7 DAYS</span>
          </div>
          <WeekChart large />
          <p className="caption">Some days are brighter. Some are heavier. Both belong.</p>
        </section>
        <section className="card distribution">
          <h2>A little mix of emotions</h2>
          <p className="caption">Mood distribution this week</p>
          {moods.map((m, i) => (
            <div className="distribution-row" key={m.value}>
              <span>
                {m.emoji} {m.label}
              </span>
              <div>
                <span style={{ width: `${week.length ? ((s.counts[i] ?? 0) / week.length) * 100 : 0}%` }} />
              </div>
              <strong>{s.counts[i] ?? 0}</strong>
            </div>
          ))}
        </section>
      </div>

      <section className="reflection-card">
        <Sparkles size={26} />
        <div style={{ flex: 1 }}>
          <span className="eyebrow">AI WEEKLY REFLECTION · POWERED BY GEMINI</span>
          <h2>
            {!week.length
              ? 'Every journey starts with a check-in.'
              : s.average >= 3.5
                ? 'There’s a little light in your week.'
                : 'Make space for the softer days.'}
          </h2>

          {aiText ? (
            <div style={{ whiteSpace: 'pre-line', marginTop: '0.75rem', lineHeight: 1.6 }}>
              {aiText}
            </div>
          ) : (
            <p>
              {!week.length
                ? 'Start by noticing how you feel today. Your patterns will grow with you.'
                : `You checked in on ${new Set(week.map((e) => e.date)).size} days this week. Generate a personalized Gemini reflection based on your check-ins.`}
            </p>
          )}

          {error && (
            <p style={{ color: '#c0392b', marginTop: '0.5rem', fontSize: '0.9rem' }}>{error}</p>
          )}

          {week.length > 0 && (
            <button
              className="primary-button"
              onClick={generateInsight}
              disabled={loading}
              style={{ marginTop: '1rem' }}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Reflecting with Gemini...
                </>
              ) : (
                <>
                  <Sparkles size={16} /> {aiText ? 'Refresh AI Reflection' : 'Generate AI Weekly Reflection'}
                </>
              )}
            </button>
          )}

          <span className="caption" style={{ display: 'block', marginTop: '0.75rem' }}>
            {privacy.localOnlyMode
              ? 'Local-only mode active: AI requests are paused.'
              : privacy.aiIncludeNotes
                ? 'Includes journal notes · Respects your Privacy & settings.'
                : 'Moods & tags only (notes excluded per your Privacy settings).'}
          </span>
        </div>
      </section>

      <p className="preview-notice">Sample entries are included in these trends until you remove them.</p>
    </>
  );
}
