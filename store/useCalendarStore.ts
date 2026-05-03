import { create } from 'zustand';
import { startOfWeek, addDays, format } from 'date-fns';

export interface MealSlot {
  id: string;
  date: string;
  mealType: 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';
  recipeId: string;
  recipe: {
    id: string;
    title: string;
    imageUrl: string | null;
    ingredients: {
      id: string;
      name: string;
      quantityTotal: number | null;
      quantityPortion: number | null;
      unit: string | null;
    }[];
  };
}

export interface CalendarStore {
  currentWeekStart: Date;
  mealSlots: MealSlot[];
  isLoading: boolean;
  setCurrentWeekStart: (date: Date) => void;
  goToPreviousWeek: () => void;
  goToNextWeek: () => void;
  goToCurrentWeek: () => void;
  setMealSlots: (slots: MealSlot[]) => void;
  addMealSlot: (slot: MealSlot) => void;
  removeMealSlot: (id: string) => void;
  setLoading: (loading: boolean) => void;
  getWeekDays: () => Date[];
  getSlotsForDay: (date: Date) => MealSlot[];
  getWeekDateRange: () => { start: string; end: string };
}

export const useCalendarStore = create<CalendarStore>((set, get) => ({
  currentWeekStart: startOfWeek(new Date(), { weekStartsOn: 1 }), // Monday
  mealSlots: [],
  isLoading: false,

  setCurrentWeekStart: (date) => set({ currentWeekStart: startOfWeek(date, { weekStartsOn: 1 }) }),
  
  goToPreviousWeek: () =>
    set((state) => ({
      currentWeekStart: addDays(state.currentWeekStart, -7),
    })),

  goToNextWeek: () =>
    set((state) => ({
      currentWeekStart: addDays(state.currentWeekStart, 7),
    })),

  goToCurrentWeek: () =>
    set({ currentWeekStart: startOfWeek(new Date(), { weekStartsOn: 1 }) }),

  setMealSlots: (slots) => set({ mealSlots: slots }),
  addMealSlot: (slot) => set((state) => ({ mealSlots: [...state.mealSlots, slot] })),
  removeMealSlot: (id) => set((state) => ({ mealSlots: state.mealSlots.filter((s) => s.id !== id) })),
  setLoading: (loading) => set({ isLoading: loading }),

  getWeekDays: () => {
    const { currentWeekStart } = get();
    return Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i));
  },

  getSlotsForDay: (date) => {
    const { mealSlots } = get();
    const dateKey = format(date, 'yyyy-MM-dd');
    return mealSlots.filter((slot) => slot.date.startsWith(dateKey));
  },

  getWeekDateRange: () => {
    const { currentWeekStart } = get();
    return {
      start: format(currentWeekStart, 'yyyy-MM-dd'),
      end: format(addDays(currentWeekStart, 6), 'yyyy-MM-dd'),
    };
  },
}));
