import { useCallback, useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { ExternalLink, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  createProblem,
  deleteProblem,
  listProblems,
  updateProblem,
} from '../api/problemApi';
import { getApiError } from '../api/client';
import DifficultyBadge from '../components/DifficultyBadge';
import ProblemFormModal from '../components/ProblemFormModal';
import { formatShortDate, getDueLabel } from '../utils/date';

const PLATFORMS = ['', 'LeetCode', 'Codeforces', 'GFG', 'HackerRank', 'Other'];
const DIFFICULTIES = ['', 'Easy', 'Medium', 'Hard'];

export default function ProblemsPage() {
  const [problems, setProblems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [platform, setPlatform] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalProblem, setModalProblem] = useState(null); // null = closed, {} = new, obj = edit
  const [showAdd, setShowAdd] = useState(false);
  const [selectedProblem, setSelectedProblem] = useState(null);

  // Debounce search input by 300ms to avoid firing an API call on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchProblems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listProblems({
        q: debouncedQuery,
        topic: topic.trim().toLowerCase(),
        difficulty,
        platform,
        page,
        limit: 10,
      });
      setProblems(data.problems);
      setPagination(data.pagination);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, topic, difficulty, platform, page]);

  useEffect(() => {
    fetchProblems();
  }, [fetchProblems]);

  const handleCreate = async (payload) => {
    await createProblem(payload);
    setPage(1);
    await fetchProblems();
  };

  const handleUpdate = async (payload) => {
    await updateProblem(modalProblem._id, payload);
    await fetchProblems();
  };

  const handleDelete = async (problem) => {
    if (!window.confirm(`Delete "${problem.title}"?`)) return;
    try {
      await deleteProblem(problem._id);
      if (selectedProblem?._id === problem._id) setSelectedProblem(null);
      await fetchProblems();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Problem Library</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {pagination.total} tracked problems
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Problem
        </button>
      </div>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search title or topic..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <input
          type="text"
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by exact topic (e.g. dp)"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
        />

        <select
          value={difficulty}
          onChange={(e) => {
            setDifficulty(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="">All Difficulties</option>
          {DIFFICULTIES.filter(Boolean).map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        <select
          value={platform}
          onChange={(e) => {
            setPlatform(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="">All Platforms</option>
          {PLATFORMS.filter(Boolean).map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Loading problems...
        </div>
      ) : problems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No matching problems found. Try adjusting your filters or adding a new problem.
        </div>
      ) : (
        <div className="space-y-3">
          {problems.map((problem) => {
            const isOpen = selectedProblem?._id === problem._id;
            return (
              <div
                key={problem._id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedProblem(isOpen ? null : problem)}
                        className="text-left text-base font-semibold hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        {problem.title}
                      </button>
                      <DifficultyBadge difficulty={problem.difficulty} />
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {problem.platform}
                      </span>
                      {problem.link && (
                        <a
                          href={problem.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          Link <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>Confidence: {problem.confidence}/5</span>
                      <span>•</span>
                      <span>
                        Next review: {formatShortDate(problem.nextRevisionAt)} ({getDueLabel(problem.nextRevisionAt)})
                      </span>
                      {problem.topics?.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setModalProblem(problem)}
                      aria-label={`Edit ${problem.title}`}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(problem)}
                      aria-label={`Delete ${problem.title}`}
                      className="rounded-lg border border-slate-200 p-2 text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div>
                      <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Notes
                      </h4>
                      <div className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
                        {problem.notes?.trim() ? (
                          <div className="prose prose-sm max-w-none dark:prose-invert">
                            <ReactMarkdown>{problem.notes}</ReactMarkdown>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400">No notes added.</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Revision History ({problem.revisionHistory?.length || 0})
                      </h4>
                      {problem.revisionHistory?.length ? (
                        <div className="flex flex-wrap gap-2">
                          {problem.revisionHistory.map((rev, idx) => (
                            <span
                              key={idx}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700"
                            >
                              {formatShortDate(rev.revisedAt)} — <strong>{rev.outcome}</strong> ({rev.intervalDaysUsed}d)
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">Not revised yet.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium disabled:opacity-40 dark:border-slate-700"
          >
            Previous
          </button>
          <span className="text-slate-600 dark:text-slate-300">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium disabled:opacity-40 dark:border-slate-700"
          >
            Next
          </button>
        </div>
      )}

      {showAdd && (
        <ProblemFormModal onClose={() => setShowAdd(false)} onSave={handleCreate} />
      )}
      {modalProblem && (
        <ProblemFormModal
          initialProblem={modalProblem}
          onClose={() => setModalProblem(null)}
          onSave={handleUpdate}
        />
      )}
    </div>
  );
}
