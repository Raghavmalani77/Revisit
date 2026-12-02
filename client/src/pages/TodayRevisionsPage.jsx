import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { CheckCircle2, ChevronDown, ChevronUp, ExternalLink, Plus } from 'lucide-react';
import { getDueProblems, reviseProblem, createProblem } from '../api/problemApi';
import { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import DifficultyBadge from '../components/DifficultyBadge';
import ProblemFormModal from '../components/ProblemFormModal';
import { formatShortDate } from '../utils/date';

export default function TodayRevisionsPage() {
  const { syncStreak } = useAuth();
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [revisingId, setRevisingId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const loadDue = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDueProblems();
      setProblems(data.problems);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDue();
  }, []);

  const handleRevise = async (problem, outcome) => {
    setRevisingId(problem._id);
    setError('');
    try {
      const res = await reviseProblem(problem._id, outcome);
      syncStreak(res.streak);
      setProblems((prev) => prev.filter((item) => item._id !== problem._id));
      setFeedback(
        `"${problem.title}" rescheduled for ${formatShortDate(res.problem.nextRevisionAt)}.`
      );
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setRevisingId(null);
    }
  };

  const handleCreate = async (payload) => {
    await createProblem(payload);
    await loadDue();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Today&apos;s Revisions</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Review due problems and rate recall to schedule the next interval.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Problem
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-300">
          {feedback}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Loading due revisions...
        </div>
      ) : problems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h2 className="mt-3 text-lg font-semibold">All caught up for today!</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            No problems are due right now. Add a new problem or browse your library.
          </p>
          <Link
            to="/problems"
            className="mt-4 inline-block rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Browse All Problems
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {problems.map((problem) => {
            const isExpanded = expandedId === problem._id;
            const busy = revisingId === problem._id;

            return (
              <div
                key={problem._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold">{problem.title}</h3>
                      <DifficultyBadge difficulty={problem.difficulty} />
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {problem.platform}
                      </span>
                      {problem.link && (
                        <a
                          href={problem.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <span>Confidence: {problem.confidence}/5</span>
                      <span>•</span>
                      <span>Revisions: {problem.revisionHistory?.length || 0}</span>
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

                  {/* Mark-done spaced repetition buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRevise(problem, 'forgot')}
                      className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                    >
                      Forgot (1d)
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRevise(problem, 'hard')}
                      className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    >
                      Hard
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRevise(problem, 'easy')}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Easy
                    </button>
                  </div>
                </div>

                {/* Collapsible Markdown notes */}
                <div className="mt-3 border-t border-slate-100 pt-2 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : problem._id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400"
                  >
                    {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    {isExpanded ? 'Hide notes' : 'Show notes'}
                  </button>

                  {isExpanded && (
                    <div className="mt-2 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
                      {problem.notes?.trim() ? (
                        <div className="prose prose-sm max-w-none dark:prose-invert">
                          <ReactMarkdown>{problem.notes}</ReactMarkdown>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">No notes saved for this problem.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showAddModal && (
        <ProblemFormModal
          onClose={() => setShowAddModal(false)}
          onSave={handleCreate}
        />
      )}
    </div>
  );
}
