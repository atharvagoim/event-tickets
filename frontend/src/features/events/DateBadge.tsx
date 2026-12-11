import { dayAndMonth, weekday } from '../../lib/format';

/** Boxed date in the style of a ticket: weekday, day number, month. */
export function DateBadge({
  iso,
  tone = 'light',
  className = '',
}: {
  iso: string;
  tone?: 'light' | 'dark';
  className?: string;
}) {
  const { day, month } = dayAndMonth(iso);
  const colours = tone === 'dark' ? 'border-white text-white' : 'border-ink text-ink';
  return (
    <time
      dateTime={iso}
      className={`flex w-14 shrink-0 flex-col self-start items-center rounded-lg border-2 px-1 py-1.5 text-center leading-none ${colours} ${className}`}
    >
      <span className="text-[0.65rem] font-bold uppercase">{weekday(iso)}</span>
      <span className="poster my-0.5 text-3xl">{day}</span>
      <span className="text-[0.65rem] font-bold uppercase">{month}</span>
    </time>
  );
}
