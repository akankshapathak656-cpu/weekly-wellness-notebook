import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { ShieldCheck, Bell, Trash2, LockKeyhole, Sparkles, Download } from 'lucide-react';
import { Heading, PageMeta } from '@/components/mindspace';
import { useJournal } from '@/components/journal-provider';

export const Route = createFileRoute('/settings')({
  component: Settings,
  head: () => PageMeta('Privacy & settings', 'Your journal, your choices. Manage your personal wellness space.'),
});

function Settings() {
  const {
    entries,
    clear,
    clearSamples,
    reminder,
    setReminder,
    time,
    setTime,
    privacy,
    setPrivacy,
  } = useJournal();
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState('');

  const sampleCount = entries.filter((e) => e.demo).length;

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mindspace-journal-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage('Journal exported as a private JSON file.');
  };

  return (
    <>
      <Heading
        eyebrow="YOUR SPACE. YOUR CHOICES."
        title="Privacy & settings"
        description="Feel at home here. You’re in control of your story."
      />

      <section className="privacy-banner">
        <span className="privacy-icon">
          <ShieldCheck size={30} />
        </span>
        <div>
          <h2>Local-first privacy by design</h2>
          <p>
            Your journal entries are saved locally in your browser—not in a public database.
            <br />
            You control exactly what gets shared when generating an AI weekly reflection.
          </p>
        </div>
        <span className="sage-pill">
          <LockKeyhole size={14} /> Saved on device
        </span>
      </section>

      <div className="settings-stack">
        <section className="card settings-card">
          <h2>
            <Sparkles size={20} /> AI Weekly Reflection privacy
          </h2>
          <p>Choose how Gemini generates your weekly wellness insights.</p>

          <div className="settings-row">
            <div>
              <h3>Local-only mode (Disable AI)</h3>
              <p>Keep everything 100% offline on this device. Turns off AI reflections.</p>
            </div>
            <button
              role="switch"
              aria-checked={privacy.localOnlyMode}
              aria-label="Local-only mode"
              className={`switch ${privacy.localOnlyMode ? 'on' : ''}`}
              onClick={() => setPrivacy({ localOnlyMode: !privacy.localOnlyMode })}
            >
              <span />
            </button>
          </div>

          <div className="settings-row">
            <div>
              <h3>Include written journal notes in AI analysis</h3>
              <p>
                When off, only your 1–5 mood scores and tags are sent—never your written text.
              </p>
            </div>
            <button
              role="switch"
              aria-checked={privacy.aiIncludeNotes && !privacy.localOnlyMode}
              aria-label="Include written journal notes"
              disabled={privacy.localOnlyMode}
              className={`switch ${privacy.aiIncludeNotes && !privacy.localOnlyMode ? 'on' : ''}`}
              onClick={() => setPrivacy({ aiIncludeNotes: !privacy.aiIncludeNotes })}
            >
              <span />
            </button>
          </div>

          <div className="settings-row">
            <div>
              <h3>Redact personal names &amp; identifiers</h3>
              <p>Scrubs capitalized names, emails, and phone numbers before sending to Gemini.</p>
            </div>
            <button
              role="switch"
              aria-checked={privacy.anonymizeNotes && !privacy.localOnlyMode}
              aria-label="Redact personal identifiers"
              disabled={privacy.localOnlyMode || !privacy.aiIncludeNotes}
              className={`switch ${
                privacy.anonymizeNotes && !privacy.localOnlyMode && privacy.aiIncludeNotes ? 'on' : ''
              }`}
              onClick={() => setPrivacy({ anonymizeNotes: !privacy.anonymizeNotes })}
            >
              <span />
            </button>
          </div>
        </section>

        <section className="card settings-card">
          <h2>
            <Bell size={20} /> A moment for yourself
          </h2>
          <p>Choose a gentle daily check-in reminder.</p>
          <div className="settings-row">
            <div>
              <h3>Daily reminder preference</h3>
              <p>Keep a little space for reflection.</p>
            </div>
            <button
              role="switch"
              aria-checked={reminder}
              aria-label="Daily reminder"
              className={`switch ${reminder ? 'on' : ''}`}
              onClick={() => setReminder(!reminder)}
            >
              <span />
            </button>
          </div>
          {reminder && (
            <label className="reminder-time">
              Your preferred time
              <input
                aria-label="Reminder time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
          )}
        </section>

        <section className="card settings-card">
          <h2>
            <ShieldCheck size={20} /> Your journal data
          </h2>
          <p>Your thoughts should always be yours to manage.</p>

          <div className="settings-row">
            <div>
              <h3>Saved entries on this device</h3>
              <p>
                {sampleCount > 0
                  ? `Includes ${sampleCount} sample entries and ${entries.length - sampleCount} personal entries.`
                  : 'All entries stored locally on your device.'}
              </p>
            </div>
            <span className="count-badge">{entries.length} entries</span>
          </div>

          <div className="settings-row">
            <div>
              <h3>Download backup (JSON)</h3>
              <p>Export a personal copy of all your mood check-ins and notes.</p>
            </div>
            <button
              className="secondary-button"
              disabled={!entries.length}
              onClick={exportJson}
            >
              <Download size={15} /> Export JSON
            </button>
          </div>

          {sampleCount > 0 && (
            <div className="settings-row">
              <div>
                <h3>Remove sample entries</h3>
                <p>Clear starter demo entries while keeping your own check-ins.</p>
              </div>
              <button
                className="secondary-button"
                onClick={() => {
                  clearSamples();
                  setMessage('Sample entries removed.');
                }}
              >
                Clear samples ({sampleCount})
              </button>
            </div>
          )}

          <div className="settings-row danger-row">
            <div>
              <h3>Delete all entries</h3>
              <p>Permanently wipe all journal entries from this browser.</p>
            </div>
            <button
              className="danger-outline"
              disabled={!entries.length}
              onClick={() => setConfirm(true)}
            >
              <Trash2 size={15} /> Delete all entries
            </button>
          </div>

          {message && (
            <p role="status" className="success-message">
              {message}
            </p>
          )}
        </section>
      </div>

      {confirm && (
        <div className="modal-backdrop">
          <section
            className="card modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="clear-title"
          >
            <h2 id="clear-title">Clear your journal?</h2>
            <p>
              All {entries.length} entries will be permanently deleted from this device. This cannot be undone.
            </p>
            <div className="modal-actions">
              <button className="secondary-button" onClick={() => setConfirm(false)}>
                Keep my entries
              </button>
              <button
                className="danger-button"
                onClick={() => {
                  clear();
                  setConfirm(false);
                  setMessage('All entries have been permanently deleted.');
                }}
              >
                Yes, delete all entries
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
