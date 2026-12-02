import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Flame, Layers, Target } from 'lucide-react';

export default function StatsView({ stats }) {
  const { streak, summary, difficultyBreakdown, topicWeakness, weeklySolved } = stats;

  const cards = [
    {
      label: 'Current Streak',
      value: `${streak.currentStreak}d`,
      sub: `Longest: ${streak.longestStreak}d`,
      icon: Flame,
      accent: 'text-amber-500',
    },
    {
      label: 'Total Problems',
      value: summary.totalProblems,
      sub: `E ${difficultyBreakdown.Easy} · M ${difficultyBreakdown.Medium} · H ${difficultyBreakdown.Hard}`,
      icon: Layers,
      accent: 'text-indigo-500',
    },
    {
      label: 'Completed Revisions',
      value: summary.totalRevisions,
      sub: `${summary.dueToday} due today`,
      icon: CheckCircle2,
      accent: 'text-emerald-500',
    },
    {
      label: 'Completion Rate',
      value: `${summary.revisionCompletionRate}%`,
      sub: 'Completed vs. remaining due',
      icon: Target,
      accent: 'text-violet-500',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <Icon className={`h-5 w-5 ${card.accent}`} />
              </div>
              <p className="mt-2 text-2xl font-bold">{card.value}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Topic-Wise Weakness Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4">
            <h2 className="text-base font-semibold">Topic-Wise Weakness</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Higher score = lower confidence or more &ldquo;forgot&rdquo; reviews
            </p>
          </div>

          {topicWeakness.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              Add problems with topic tags to see weak areas.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topicWeakness} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                  <XAxis dataKey="topic" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value, _name, item) => [
                      `Score ${value} (Avg conf: ${item.payload.avgConfidence}/5, Forgot: ${item.payload.forgotCount})`,
                      'Weakness',
                    ]}
                  />
                  <Bar dataKey="weaknessScore" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Problems Solved Per Week Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4">
            <h2 className="text-base font-semibold">Problems Added Per Week</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Last 8 weeks of consistent practice
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklySolved} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="solved"
                  stroke="#4f46e5"
                  fill="#6366f1"
                  fillOpacity={0.25}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
