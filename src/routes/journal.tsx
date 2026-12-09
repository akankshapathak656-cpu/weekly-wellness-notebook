import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { z } from 'zod';
import { Search, Pencil, Trash2, BookOpen, X } from 'lucide-react';
import { Heading, PageMeta } from '@/components/mindspace';
import { useJournal } from '@/components/journal-provider';
import { filterEntries, moods, tags, type Entry } from '@/lib/journal';

export const Route = createFileRoute('/journal')({
  validateSearch: z.object({ q: z.string().optional(), mood: z.string().optional() }),
  component: Journal,
  head: () => PageMeta('My journal', 'Look back on your daily reflections and the moments that shape you.'),
});

function Journal() {
  const { entries, save, remove } = useJournal();
  const { q = '', mood = '' } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [editing, setEditing] = useState<Entry | null>(null);
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const filtered = filterEntries(entries, q, mood);

  return (
    <>
      <Heading
        eyebrow="YOUR STORY, ONE DAY AT A TIME"
        title="My journal"
        description="A collection of moments, feelings, and little discoveries."
      />

      <div className="journal-toolbar card">
        <label className="search-box">
          <Search size={18} />
          <input
            aria-label="Search journal"
            placeholder="Search your thoughts or tags…"
            value={q}
            onChange={(e) => navigate({ search: (p) => ({ ...p, q: e.target.value || undefined }) })}
          />
        </label>
        <select
          aria-label="Filter by mood"
          value={mood}
          onChange={(e) => navigate({ search: (p) => ({ ...p, mood: e.target.value || undefined }) })}
        >
          <option value="">All moods</option>
          {moods.map((m) => (
            <option key={m.value} value={m.value}>
              {m.emoji} {m.label}
            </option>
          ))}
        </select>
      </div>

      <div className="list-caption">
        {filtered.length} {filtered.length === 1 ? 'reflection' : 'reflections'}{' '}
        <span>Every feeling is part of your story.</span>
      </div>

      <div className="entry-list">
        {filtered.map((e) => (
          <article className="card journal-entry" key={e.id}>
            <div className="entry-header">
              <span className={`mood-mini ${moods.find((m) => m.value === e.mood)?.color}`}>
                {moods.find((m) => m.value === e.mood)?.emoji}
              </span>
              <div>
                <h2>
                  {new Date(e.date + 'T12:00:00').toLocaleDateString('en', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  })}
                </h2>
                <span className="caption">
                  Feeling {moods.find((m) => m.value === e.mood)?.label.toLowerCase()}{' '}
                  {e.demo ? '· Sample entry' : ''}
                </span>
              </div>
              <div className="entry-actions">
                <button aria-label={`Edit entry ${e.date}`} onClick={() => setEditing({ ...e })}>
                  <Pencil size={17} />
                </button>
                <button aria-label={`Delete entry ${e.date}`} onClick={() => setDeleting(e)}>
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
            <p>{e.note || 'A quiet check-in. Sometimes a feeling is enough.'}</p>
            <div className="tag-row">
              {e.tags.map((t) => (
                <span key={t} className="entry-tag">
                  {t}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>

      {!filtered.length && (
        <div className="card empty-state">
          <BookOpen size={35} />
          <h2>{entries.length ? 'No reflections found' : 'A fresh page awaits'}</h2>
          <p>
            {entries.length
              ? 'Try a different search or mood.'
              : 'Make your first check-in on the Today page.'}
          </p>
        </div>
      )}

      {editing && (
        <div className="modal-backdrop">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-title"
            className="card modal"
          >
            <div className="card-title">
              <h2 id="edit-title">Edit your reflection</h2>
              <button aria-label="Close editor" onClick={() => setEditing(null)}>
                <X size={19} />
              </button>
            </div>
            <label htmlFor="edit-mood">
              Mood
              <select
                id="edit-mood"
                value={editing.mood}
                onChange={(e) => setEditing({ ...editing, mood: Number(e.target.value) })}
              >
                {moods.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.emoji} {m.label}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="edit-note">
              Your reflection
              <textarea
                id="edit-note"
                value={editing.note}
                onChange={(e) => setEditing({ ...editing, note: e.target.value })}
              />
            </label>
            <div className="tag-selector">
              {tags.map((t) => (
                <button
                  key={t}
                  aria-pressed={editing.tags.includes(t)}
                  className={editing.tags.includes(t) ? 'selected' : ''}
                  onClick={() =>
                    setEditing({
                      ...editing,
                      tags: editing.tags.includes(t)
                        ? editing.tags.filter((x) => x !== t)
                        : [...editing.tags, t],
                    })
                  }
                >
                  {t}
                </button>
              ))}
            </div>
            <button
              className="primary-button"
              onClick={() => {
                save({ ...editing, demo: false });
                setEditing(null);
              }}
            >
              Save changes
            </button>
          </section>
        </div>
      )}

      {deleting && (
        <div className="modal-backdrop">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            className="card modal"
          >
            <h2 id="delete-title">Delete this reflection?</h2>
            <p>This entry will be permanently removed from your device.</p>
            <div className="modal-actions">
              <button className="secondary-button" onClick={() => setDeleting(null)}>
                Keep entry
              </button>
              <button
                className="danger-button"
                onClick={() => {
                  remove(deleting.id);
                  setDeleting(null);
                }}
              >
                Delete entry
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
