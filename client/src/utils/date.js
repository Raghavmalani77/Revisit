export function formatShortDate(dateValue) {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getDueLabel(nextRevisionAt) {
  if (!nextRevisionAt) return '';
  const due = new Date(nextRevisionAt);
  const now = new Date();
  const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Due today';
  if (diffDays === 1) return 'In 1 day';
  return `In ${diffDays} days`;
}
