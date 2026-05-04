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
  BREAKFAST: '249, 115, 22', // Orange
  LUNCH: '34, 197, 94',    // Green
  DINNER: '99, 102, 241',  // Indigo
  SNACK: '236, 72, 153',   // Pink
};
