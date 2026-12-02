import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Globe, Lock } from 'lucide-react';
import { getDashboardStats } from '../api/dashboardApi';
import { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatsView from '../components/StatsView';

export default function DashboardPage() {
  const { user, updateProfile } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingShare, setTogglingShare] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    getDashboardStats()
      .then((res) => {
        if (active) setStats(res.stats);
      })
      .catch((err) => {
        if (active) setError(getApiError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleTogglePublic = async () => {
    setTogglingShare(true);
    setError('');
    try {
      await updateProfile({ isPublicProfile: !user.isPublicProfile });
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setTogglingShare(false);
    }
  };

  const publicUrl = `${window.location.origin}/u/${user.username}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Progress Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track weak topics, weekly momentum, and revision consistency.
          </p>
        </div>

        {/* Opt-in Public Shareable Profile Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={togglingShare}
            onClick={handleTogglePublic}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              user.isPublicProfile
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {user.isPublicProfile ? <Globe className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            {user.isPublicProfile ? 'Public Profile: ON' : 'Public Profile: OFF'}
          </button>

          {user.isPublicProfile && (
            <>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy Share Link'}
              </button>
              <Link
                to={`/u/${user.username}`}
                className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Preview
              </Link>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Loading analytics...
        </div>
      ) : (
        stats && <StatsView stats={stats} />
      )}
    </div>
  );
}
