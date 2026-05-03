import * as cheerio from 'cheerio';

export interface ScrapedRecipe {
  title: string;
  description: string | null;
  imageUrl: string | null;
  servingsRaw: string | null;
  servingsCount: number | null;
  ingredients: string[];
  sourceUrl: string;
}

/**
 * Scrape recipe data from a URL.
 * 
 * Strategy:
 * 1. Try JSON-LD (Schema.org Recipe) — most reliable
 * 2. Fallback to Open Graph tags + heuristic selectors
 * 3. Return partial data with whatever was found
 */
export async function scrapeRecipe(url: string): Promise<ScrapedRecipe> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'MealPlanPlus/1.0 (Recipe Scraper)',
      'Accept': 'text/html',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch URL: ${response.status} ${response.statusText}`);
  }

  const html = await response.text();
  const $ = cheerio.load(html);

  // Strategy 1: JSON-LD
  const jsonLdResult = extractFromJsonLd($);
  if (jsonLdResult) {
    return { ...jsonLdResult, sourceUrl: url };
  }

  // Strategy 2: Open Graph + heuristic selectors
  const fallbackResult = extractFallback($);
  return { ...fallbackResult, sourceUrl: url };
}

/**
 * Extract recipe data from JSON-LD script tags.
 */
function extractFromJsonLd($: cheerio.CheerioAPI): Omit<ScrapedRecipe, 'sourceUrl'> | null {
  const scripts = $('script[type="application/ld+json"]');
  
  for (let i = 0; i < scripts.length; i++) {
    try {
      const content = $(scripts[i]).html();
      if (!content) continue;

      const json = JSON.parse(content);
      const recipe = findRecipeInJsonLd(json);
      if (recipe) {
        return parseSchemaRecipe(recipe);
      }
    } catch {
      continue;
    }
  }

  return null;
}

/**
 * Recursively find a Recipe object in JSON-LD data.
 */
function findRecipeInJsonLd(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== 'object') return null;

  if (Array.isArray(data)) {
    for (const item of data) {
      const result = findRecipeInJsonLd(item);
      if (result) return result;
    }
    return null;
  }

  const obj = data as Record<string, unknown>;

  if (obj['@type'] === 'Recipe' || 
      (Array.isArray(obj['@type']) && (obj['@type'] as string[]).includes('Recipe'))) {
    return obj;
  }

  // Check @graph for Schema.org structured data
  if (obj['@graph'] && Array.isArray(obj['@graph'])) {
    for (const item of obj['@graph'] as unknown[]) {
      const result = findRecipeInJsonLd(item);
      if (result) return result;
    }
  }

  return null;
}

/**
 * Parse a Schema.org Recipe object into our format.
 */
function parseSchemaRecipe(recipe: Record<string, unknown>): Omit<ScrapedRecipe, 'sourceUrl'> {
  const title = String(recipe.name || 'Untitled Recipe');
  const description = recipe.description ? String(recipe.description) : null;

  // Image can be a string, array of strings, or ImageObject
  let imageUrl: string | null = null;
  if (recipe.image) {
    if (typeof recipe.image === 'string') {
      imageUrl = recipe.image;
    } else if (Array.isArray(recipe.image)) {
      const first = recipe.image[0];
      imageUrl = typeof first === 'string' ? first : (first as Record<string, unknown>)?.url as string || null;
    } else if (typeof recipe.image === 'object') {
      imageUrl = (recipe.image as Record<string, unknown>).url as string || null;
    }
  }

  // Servings
  const servingsRaw = recipe.recipeYield 
    ? (Array.isArray(recipe.recipeYield) ? String(recipe.recipeYield[0]) : String(recipe.recipeYield))
    : null;
  const servingsCount = servingsRaw ? parseServingsCount(servingsRaw) : null;

  // Ingredients
  const ingredients: string[] = [];
  if (Array.isArray(recipe.recipeIngredient)) {
    for (const ing of recipe.recipeIngredient) {
      if (typeof ing === 'string' && ing.trim()) {
        ingredients.push(ing.trim());
      }
    }
  }

  return { title, description, imageUrl, servingsRaw, servingsCount, ingredients };
}

/**
 * Extract a numeric serving count from a yield string.
 * e.g. "4 servings" → 4, "Serves 6" → 6, "8" → 8
 */
function parseServingsCount(raw: string): number | null {
  const match = raw.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * Fallback extraction using Open Graph tags and common recipe selectors.
 */
function extractFallback($: cheerio.CheerioAPI): Omit<ScrapedRecipe, 'sourceUrl'> {
  const title = $('meta[property="og:title"]').attr('content') 
    || $('title').text() 
    || 'Untitled Recipe';

  const description = $('meta[property="og:description"]').attr('content') 
    || $('meta[name="description"]').attr('content') 
    || null;

  const imageUrl = $('meta[property="og:image"]').attr('content') || null;

  // Try common ingredient selectors
  const ingredients: string[] = [];
  const ingredientSelectors = [
    '.wprm-recipe-ingredient',
    '[itemprop="recipeIngredient"]',
    '.recipe-ingredient',
    '.ingredient-list li',
    '.ingredients li',
  ];

  for (const selector of ingredientSelectors) {
    $(selector).each((_, el) => {
      const text = $(el).text().trim();
      if (text) ingredients.push(text);
    });
    if (ingredients.length > 0) break;
  }

  // Try to find servings
  let servingsRaw: string | null = null;
  const yieldEl = $('[itemprop="recipeYield"]');
  if (yieldEl.length) {
    servingsRaw = yieldEl.text().trim() || yieldEl.attr('content') || null;
  }
  const servingsCount = servingsRaw ? parseServingsCount(servingsRaw) : null;

  return { title, description, imageUrl, servingsRaw, servingsCount, ingredients };
}
