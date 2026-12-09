import { createFileRoute } from '@tanstack/react-router';
import { useState, useEffect } from 'react';
import { CalendarDays, Check, Feather, LockKeyhole, Plus } from 'lucide-react';
import { Heading, PageMeta, WeeklyCard, GentleCard, RecentEntries } from '@/components/mindspace';
import { useJournal } from '@/components/journal-provider';
import { dateKey, moods, tags } from '@/lib/journal';

export const Route = createFileRoute('/')({
  component: Today,
  head: () => PageMeta('Today check-in', 'A little space to check in, reflect, and care for yourself.'),
});

function Today() {
  const { entries, save, ready } = useJournal();
  const [mood, setMood] = useState<number>(4);
  const [note, setNote] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const today = entries.find((e) => e.date === dateKey());

  useEffect(() => {
    if (today) {
      setMood(today.mood);
      setNote(today.note);
      setSelected(today.tags);
    }
  }, [today]);

  const submit = () => {
    save({
      id: today?.id ?? crypto.randomUUID(),
      date: dateKey(),
      mood,
      note: note.trim(),
      tags: selected,
    });
    setMessage('Your check-in has been saved safely to your device.');
  };

  return (
    <>
      <Heading
        eyebrow="LET’S MAKE ROOM FOR YOU"
        title="How are you, really?"
        description="Take a breath. Check in with yourself. This moment is yours."
      >
        <span className="date-pill">
          <CalendarDays size={16} />
          {new Date().toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}
        </span>
      </Heading>

      <section className="welcome-banner">
        <div className="welcome-icon">
          <SunIllustration />
        </div>
        <div>
          <h2>A small pause. A fresh perspective.</h2>
          <p>You don’t need the perfect words. Just start with how you feel.</p>
        </div>
        <span className="banner-spark">✧</span>
      </section>

      <div className="dashboard-grid">
        <section className="card checkin-card">
          <div className="card-title">
            <h2>
              <span className="icon-chip">
                <Feather size={18} />
              </span>
              Your daily check-in
            </h2>
            <span className="small-label">{today ? 'CHECKED IN' : 'A MOMENT FOR YOU'}</span>
          </div>

          <div className="field-heading">
            <h3>What’s your mood today?</h3>
            <p>All feelings are welcome here.</p>
          </div>

          <div className="mood-selector" role="group" aria-label="Select your mood">
            {moods.map((m) => (
              <button
                key={m.value}
                onClick={() => {
                  setMood(m.value);
                  setMessage('');
                }}
                aria-label={`${m.value} - ${m.label}`}
                aria-pressed={mood === m.value}
                className={`mood-option ${m.color} ${mood === m.value ? 'selected' : ''}`}
              >
                <span className="emoji">{m.emoji}</span>
                <span>{m.label}</span>
                {mood === m.value && (
                  <span className="mood-check">
                    <Check size={11} />
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="note-label">
            <label htmlFor="journal-note">What’s on your mind?</label>
            <span>Optional, but always welcome</span>
          </div>
          <textarea
            id="journal-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={3000}
            placeholder="The little wins, the heavy thoughts, or anything in between…"
          />
          <div className="textarea-caption">
            <span>This is your space to let it out.</span>
            <span>{note.length} / 3,000</span>
          </div>

          <div className="tag-heading">
            <h3>What’s shaping your day?</h3>
            <span>Pick what feels right</span>
          </div>
          <div className="tag-selector">
            {tags.map((t) => (
              <button
                key={t}
                className={selected.includes(t) ? 'selected' : ''}
                aria-pressed={selected.includes(t)}
                onClick={() =>
                  setSelected((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]))
                }
              >
                {selected.includes(t) ? <Check size={12} /> : <Plus size={12} />} {t}
              </button>
            ))}
          </div>

          <div className="save-row">
            <span>
              <LockKeyhole size={14} /> Saved locally on your device.
            </span>
            <button className="primary-button" disabled={!ready} onClick={submit}>
              {today ? 'Update check-in' : 'Save check-in'} <ArrowIcon />
            </button>
          </div>

          {message && (
            <div role="status" className="success-message">
              <Check size={16} />
              {message}
            </div>
          )}

          {today && (
            <div className="today-summary">
              <strong>
                Today: {moods.find((m) => m.value === today.mood)?.emoji}{' '}
                {moods.find((m) => m.value === today.mood)?.label}
              </strong>
              <span>{today.note || 'You made a little space for yourself today.'}</span>
            </div>
          )}
        </section>

        <div className="right-column">
          <WeeklyCard />
          <GentleCard />
        </div>
      </div>

      <RecentEntries />
    </>
  );
}

function ArrowIcon() {
  return <span aria-hidden="true">↗</span>;
}

function SunIllustration() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="15" fill="var(--sun-fill)" />
      <circle cx="32" cy="32" r="11" fill="none" stroke="var(--sun-stroke)" strokeWidth="1.4" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <path
          key={a}
          d="M32 7v6"
          transform={`rotate(${a} 32 32)`}
          stroke="var(--sun-stroke)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      ))}
      <path d="M27 34q5 5 10 0" fill="none" stroke="var(--sun-stroke)" strokeLinecap="round" />
    </svg>
  );
}
