import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { importProblems } from '../api/problemApi';
import { getApiError } from '../api/client';

const SAMPLE_CSV = `title,link,platform,topics,difficulty,notes,confidence
Two Sum,https://leetcode.com/problems/two-sum/,LeetCode,"arrays;hash-map",Easy,"Store seen values in a Map",4
Merge Intervals,https://leetcode.com/problems/merge-intervals/,LeetCode,"arrays;sorting",Medium,"Sort by start time first",3`;

export default function ImportPage() {
  const [format, setFormat] = useState('csv');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [resultCount, setResultCount] = useState(null);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.name.endsWith('.json')) {
      setFormat('json');
    } else if (file.name.endsWith('.csv')) {
      setFormat('csv');
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      setContent(String(evt.target?.result || ''));
    };
    reader.readAsText(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResultCount(null);
    setSubmitting(true);

    try {
      const res = await importProblems({ format, content });
      setResultCount(res.importedCount);
      setContent('');
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Import Problems</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Bulk-import your existing DSA sheet from a CSV or JSON file (up to 200 rows per upload).
        </p>
      </div>

      {resultCount !== null && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-300">
          Successfully imported <strong>{resultCount}</strong> problems!{' '}
          <Link to="/problems" className="font-semibold underline">
            View Problem Library
          </Link>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium">Format:</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
            </select>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">
            <Upload className="h-4 w-4" />
            Choose .csv or .json file
            <input
              type="file"
              accept=".csv,.json,text/csv,application/json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-sm font-medium">File Content</label>
            <button
              type="button"
              onClick={() => {
                setFormat('csv');
                setContent(SAMPLE_CSV);
              }}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Load sample CSV
            </button>
          </div>
          <textarea
            rows={9}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Paste CSV or JSON here, or choose a file above..."
            className="w-full rounded-lg border border-slate-300 bg-white p-3 font-mono text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !content.trim()}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {submitting ? 'Importing...' : 'Import Problems'}
        </button>
      </form>
    </div>
  );
}
