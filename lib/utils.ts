import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind classes with clsx for conditional class names.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a date for display (e.g. "Mon, May 5")
 */
export function formatDateShort(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Format a date as ISO date string (YYYY-MM-DD)
 */
export function toDateKey(date: Date): string {
  return date.toISOString().split('T')[0];
}

/**
 * Meal type labels for display
 */
export const MEAL_TYPE_LABELS: Record<string, string> = {
  BREAKFAST: 'Breakfast',
  LUNCH: 'Lunch',
  DINNER: 'Dinner',
  SNACK: 'Snack',
};

/**
 * Meal type colors for the calendar
 */
export const MEAL_TYPE_COLORS: Record<string, string> = {
  BREAKFAST: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  LUNCH: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  DINNER: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  SNACK: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
};
