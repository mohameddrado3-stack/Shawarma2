/** The New Year, in Egyptian Arabic.
 *
 *  Used by the home screen to show how long is left, and to switch to a greeting
 *  once it has actually arrived.
 */

function plural(count: number, one: string, two: string, few: string, many: string): string {
  if (count === 1) return one;
  if (count === 2) return two;
  if (count >= 3 && count <= 10) return `${count} ${few}`;
  return `${count} ${many}`;
}

export const daysLabel = (n: number): string => plural(n, 'يوم', 'يومين', 'أيام', 'يوم');
export const hoursLabel = (n: number): string => plural(n, 'ساعة', 'ساعتين', 'ساعات', 'ساعة');
export const minutesLabel = (n: number): string => plural(n, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة');
export const secondsLabel = (n: number): string => plural(n, 'ثانية', 'ثانيتين', 'ثواني', 'ثانية');

/** How far ahead New Year has to be for a countdown to still make sense. */
const WINDOW_DAYS = 60;

/**
 * The New Year we are counting down to, or null when we should be celebrating
 * instead of counting. Null covers the first days of January, and any time of
 * year nowhere near New Year, where a counter would be noise rather than
 * anticipation.
 */
export function newYearMoment(now: Date = new Date()): Date | null {
  if (now.getMonth() === 0 && now.getDate() <= 2) return null;
  const target = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
  const daysAway = (target.getTime() - now.getTime()) / 86_400_000;
  return daysAway <= WINDOW_DAYS ? target : null;
}

export type Countdown = { done: boolean; label: string; value: string };

export function countdownTo(target: Date, now: Date = new Date()): Countdown {
  const ms = target.getTime() - now.getTime();
  if (ms <= 0) return { done: true, label: 'رأس السنة', value: 'وصل' };

  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days >= 1) {
    return { done: false, label: 'فاضل على رأس السنة', value: `${daysLabel(days)} و ${hoursLabel(hours)}` };
  }
  if (hours >= 1) {
    return { done: false, label: 'فاضل على رأس السنة', value: `${hoursLabel(hours)} و ${minutesLabel(minutes)}` };
  }
  return {
    done: false,
    label: 'فاضل على رأس السنة',
    value: `${minutesLabel(minutes)} و ${secondsLabel(seconds)}`,
  };
}
