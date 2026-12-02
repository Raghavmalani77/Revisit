import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { X } from 'lucide-react';
import { getApiError } from '../api/client';

const PLATFORMS = ['LeetCode', 'Codeforces', 'GFG', 'HackerRank', 'Other'];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export default function ProblemFormModal({ initialProblem, onClose, onSave }) {
  const isEditing = Boolean(initialProblem);

  const [title, setTitle] = useState(initialProblem?.title || '');
  const [link, setLink] = useState(initialProblem?.link || '');
  const [platform, setPlatform] = useState(initialProblem?.platform || 'LeetCode');
  const [difficulty, setDifficulty] = useState(initialProblem?.difficulty || 'Medium');
  const [topicsInput, setTopicsInput] = useState(
    initialProblem?.topics ? initialProblem.topics.join(', ') : ''
  );
  const [confidence, setConfidence] = useState(initialProblem?.confidence || 3);
  const [notes, setNotes] = useState(initialProblem?.notes || '');
  const [previewNotes, setPreviewNotes] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const topics = topicsInput
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    try {
      await onSave({
        title: title.trim(),
        link: link.trim(),
        platform,
        difficulty,
        topics,
        confidence: Number(confidence),
        notes,
      });
      onClose();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {isEditing ? 'Edit Problem' : 'Add Solved Problem'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Problem Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. LRU Cache"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Difficulty *</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Confidence (1–5) *</label>
              <select
                value={confidence}
                onChange={(e) => setConfidence(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value={1}>1 — Struggled</option>
                <option value={2}>2 — Needed hints</option>
                <option value={3}>3 — Solved slowly</option>
                <option value={4}>4 — Solid</option>
                <option value={5}>5 — Effortless</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Problem URL</label>
              <input
                type="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://leetcode.com/problems/..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Topic Tags (comma-separated)</label>
              <input
                type="text"
                value={topicsInput}
                onChange={(e) => setTopicsInput(e.target.value)}
                placeholder="arrays, sliding-window, dp"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-sm font-medium">Notes (Markdown supported)</label>
              <div className="flex rounded-lg border border-slate-200 text-xs dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setPreviewNotes(false)}
                  className={`px-2.5 py-1 ${!previewNotes ? 'bg-indigo-600 text-white rounded-l-md' : ''}`}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewNotes(true)}
                  className={`px-2.5 py-1 ${previewNotes ? 'bg-indigo-600 text-white rounded-r-md' : ''}`}
                >
                  Preview
                </button>
              </div>
            </div>

            {previewNotes ? (
              <div className="min-h-[120px] rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800/60">
                {notes.trim() ? (
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    <ReactMarkdown>{notes}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="text-slate-400">Nothing to preview yet.</p>
                )}
              </div>
            ) : (
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key intuition, edge cases, time/space complexity..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Problem'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
