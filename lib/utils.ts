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
  BREAKFAST: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
  LUNCH: 'bg-green-500/10 text-green-500 border-green-500/20',
  DINNER: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20',
  SNACK: 'bg-pink-500/10 text-pink-500 border-pink-500/20',
};
