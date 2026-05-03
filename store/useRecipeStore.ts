import { create } from 'zustand';

export interface RecipeStore {
  recipes: Recipe[];
  searchQuery: string;
  selectedTags: string[];
  viewMode: 'grid' | 'list';
  isLoading: boolean;
  setRecipes: (recipes: Recipe[]) => void;
  addRecipe: (recipe: Recipe) => void;
  removeRecipe: (id: string) => void;
  setSearchQuery: (query: string) => void;
  setSelectedTags: (tags: string[]) => void;
  toggleViewMode: () => void;
  setLoading: (loading: boolean) => void;
  filteredRecipes: () => Recipe[];
}

export interface Recipe {
  id: string;
  title: string;
  sourceUrl: string | null;
  description: string | null;
  imageUrl: string | null;
  servingsRaw: string | null;
  servingsCount: number | null;
  tags: { id: string; name: string }[];
  ingredients: Ingredient[];
  notes: string | null;
  createdAt: string;
}

export interface Ingredient {
  id: string;
  rawText: string;
  name: string;
  quantityTotal: number | null;
  quantityPortion: number | null;
  unit: string | null;
  notes: string | null;
}

export const useRecipeStore = create<RecipeStore>((set, get) => ({
  recipes: [],
  searchQuery: '',
  selectedTags: [],
  viewMode: 'grid',
  isLoading: false,

  setRecipes: (recipes) => set({ recipes }),
  addRecipe: (recipe) => set((state) => ({ recipes: [recipe, ...state.recipes] })),
  removeRecipe: (id) => set((state) => ({ recipes: state.recipes.filter((r) => r.id !== id) })),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSelectedTags: (tags) => set({ selectedTags: tags }),
  toggleViewMode: () => set((state) => ({ viewMode: state.viewMode === 'grid' ? 'list' : 'grid' })),
  setLoading: (loading) => set({ isLoading: loading }),

  filteredRecipes: () => {
    const { recipes, searchQuery, selectedTags } = get();
    let filtered = recipes;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.description?.toLowerCase().includes(q) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(q))
      );
    }

    if (selectedTags.length > 0) {
      filtered = filtered.filter((r) =>
        selectedTags.every((tag) => r.tags.some((t) => t.name === tag))
      );
    }

    return filtered;
  },
}));
