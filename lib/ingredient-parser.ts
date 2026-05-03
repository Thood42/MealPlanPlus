import Fraction from 'fraction.js';

export interface ParsedIngredient {
  rawText: string;
  name: string;
  quantityTotal: number | null;
  quantityPortion: number | null;
  unit: string | null;
  notes: string | null;
}

/**
 * Parse a raw ingredient string into structured data.
 * 
 * Handles formats like:
 * - "2½ cups plain flour"
 * - "1 tablespoon olive oil"
 * - "3 large eggs"
 * - "salt and pepper to taste"
 * - "1/2 cup sugar"
 */
export function parseIngredientString(
  rawText: string,
  servingsCount: number | null
): ParsedIngredient {
  const trimmed = rawText.trim();
  
  // Try to extract quantity, unit, and name using regex
  const parsed = extractComponents(trimmed);

  // Calculate per-portion quantity
  let quantityPortion: number | null = null;
  if (parsed.quantity !== null && servingsCount && servingsCount > 0) {
    quantityPortion = parsed.quantity / servingsCount;
  }

  return {
    rawText: trimmed,
    name: parsed.name,
    quantityTotal: parsed.quantity,
    quantityPortion,
    unit: parsed.unit,
    notes: parsed.notes,
  };
}

/**
 * Convert a decimal quantity to a human-readable fraction string.
 * e.g. 0.333 → "⅓", 0.5 → "½", 2.5 → "2 ½"
 */
export function quantityToFraction(value: number): string {
  if (value === 0) return '0';
  
  try {
    const frac = new Fraction(value);
    const result = frac.toFraction(true); // mixed fraction
    
    // Replace common fractions with unicode symbols
    return result
      .replace('1/2', '½')
      .replace('1/3', '⅓')
      .replace('2/3', '⅔')
      .replace('1/4', '¼')
      .replace('3/4', '¾')
      .replace('1/8', '⅛')
      .replace('3/8', '⅜')
      .replace('5/8', '⅝')
      .replace('7/8', '⅞');
  } catch {
    return value.toFixed(2).replace(/\.?0+$/, '');
  }
}

/**
 * Format a parsed ingredient for display, with optional per-portion mode.
 */
export function formatIngredient(
  ingredient: ParsedIngredient,
  perPortion: boolean = false
): string {
  const qty = perPortion ? ingredient.quantityPortion : ingredient.quantityTotal;
  
  const parts: string[] = [];
  
  if (qty !== null) {
    parts.push(quantityToFraction(qty));
  }
  
  if (ingredient.unit) {
    parts.push(ingredient.unit);
  }
  
  parts.push(ingredient.name);
  
  if (ingredient.notes) {
    parts.push(`(${ingredient.notes})`);
  }
  
  return parts.join(' ');
}

// ─── Internal Parsing Helpers ───────────────────────────────────────

const UNITS = [
  'cups?', 'tablespoons?', 'tbsp', 'teaspoons?', 'tsp',
  'ounces?', 'oz', 'pounds?', 'lbs?', 'grams?', 'g',
  'kilograms?', 'kg', 'ml', 'milliliters?', 'liters?', 'l',
  'pinch(?:es)?', 'dash(?:es)?', 'cloves?', 'cans?',
  'packages?', 'bunche?s?', 'slices?', 'pieces?',
  'stalks?', 'sprigs?', 'heads?',
];

const UNIT_PATTERN = new RegExp(`^(${UNITS.join('|')})\\b\\.?`, 'i');

// Unicode fraction map
const UNICODE_FRACS: Record<string, number> = {
  '½': 0.5, '⅓': 1/3, '⅔': 2/3, '¼': 0.25, '¾': 0.75,
  '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875,
  '⅕': 0.2, '⅖': 0.4, '⅗': 0.6, '⅘': 0.8, '⅙': 1/6, '⅚': 5/6,
};

interface ExtractedComponents {
  quantity: number | null;
  unit: string | null;
  name: string;
  notes: string | null;
}

function extractComponents(text: string): ExtractedComponents {
  let remaining = text;
  let quantity: number | null = null;

  // Extract notes in parentheses
  let notes: string | null = null;
  const parenMatch = remaining.match(/\(([^)]+)\)/);
  if (parenMatch) {
    notes = parenMatch[1].trim();
    remaining = remaining.replace(parenMatch[0], '').trim();
  }

  // Extract quantity (handles "2½", "2 1/2", "1/2", "2.5", unicode fractions, ranges)
  const qtyResult = extractQuantity(remaining);
  if (qtyResult) {
    quantity = qtyResult.value;
    remaining = qtyResult.rest.trim();
  }

  // Handle "to" ranges like "2 to 3" — take the first number
  // (already handled by extractQuantity taking the first match)

  // Extract unit
  let unit: string | null = null;
  const unitMatch = remaining.match(UNIT_PATTERN);
  if (unitMatch) {
    unit = unitMatch[1].toLowerCase();
    remaining = remaining.slice(unitMatch[0].length).trim();
    // Normalize units
    unit = normalizeUnit(unit);
  }

  // Clean up the name
  let name = remaining
    .replace(/^of\s+/i, '')  // remove leading "of"
    .replace(/,\s*$/, '')     // remove trailing comma
    .trim();

  if (!name) {
    name = text; // fallback to original text
  }

  return { quantity, unit, name, notes };
}

function extractQuantity(text: string): { value: number; rest: string } | null {
  let value = 0;
  let matched = '';

  // Check for standalone unicode fraction at start (before any digit matching)
  for (const [char, frac] of Object.entries(UNICODE_FRACS)) {
    if (text.startsWith(char)) {
      return { value: frac, rest: text.slice(char.length) };
    }
  }

  // Check for leading whole number
  const wholeMatch = text.match(/^(\d+)\s*/);
  if (wholeMatch) {
    const afterWholeRaw = text.slice(wholeMatch[0].length);

    // Check for unicode fraction immediately after whole number (e.g. "2½")
    for (const [char, frac] of Object.entries(UNICODE_FRACS)) {
      if (afterWholeRaw.startsWith(char)) {
        value = parseInt(wholeMatch[1], 10) + frac;
        matched = wholeMatch[0] + char;
        return { value, rest: text.slice(matched.length) };
      }
    }

    // Check if this whole number is actually the numerator of a fraction (e.g. "1/2")
    // Look at the raw text after the digits (ignoring trailing spaces from wholeMatch)
    const afterDigits = text.slice(wholeMatch[1].length);
    const directFracMatch = afterDigits.match(/^\s*\/\s*(\d+)\s*/);
    if (directFracMatch) {
      // This is a standalone fraction like "1/2"
      const num = parseInt(wholeMatch[1], 10);
      const den = parseInt(directFracMatch[1], 10);
      if (den !== 0) {
        value = num / den;
        matched = wholeMatch[1] + directFracMatch[0];
        return { value, rest: text.slice(matched.length) };
      }
    }

    // Check for a space-separated fraction after the whole number (e.g. "2 1/2")
    const spaceFracMatch = afterWholeRaw.match(/^(\d+)\s*\/\s*(\d+)\s*/);
    if (spaceFracMatch) {
      const num = parseInt(spaceFracMatch[1], 10);
      const den = parseInt(spaceFracMatch[2], 10);
      if (den !== 0) {
        value = parseInt(wholeMatch[1], 10) + num / den;
        matched = wholeMatch[0] + spaceFracMatch[0];
        return { value, rest: text.slice(matched.length) };
      }
    }

    // Plain whole number
    value = parseInt(wholeMatch[1], 10);
    matched = wholeMatch[0];
  }

  // Check for decimal (e.g. "0.5", "2.5")
  if (!wholeMatch) {
    const decMatch = text.match(/^(\d+\.?\d*)\s*/);
    if (decMatch) {
      value = parseFloat(decMatch[1]);
      matched = decMatch[0];
    }
  }

  if (matched) {
    return { value, rest: text.slice(matched.length) };
  }

  return null;
}

function normalizeUnit(unit: string): string {
  const map: Record<string, string> = {
    cup: 'cup', cups: 'cup',
    tablespoon: 'tbsp', tablespoons: 'tbsp', tbsp: 'tbsp',
    teaspoon: 'tsp', teaspoons: 'tsp', tsp: 'tsp',
    ounce: 'oz', ounces: 'oz', oz: 'oz',
    pound: 'lb', pounds: 'lb', lb: 'lb', lbs: 'lb',
    gram: 'g', grams: 'g', g: 'g',
    kilogram: 'kg', kilograms: 'kg', kg: 'kg',
    milliliter: 'ml', milliliters: 'ml', ml: 'ml',
    liter: 'L', liters: 'L', l: 'L',
    pinch: 'pinch', pinches: 'pinch',
    dash: 'dash', dashes: 'dash',
    clove: 'clove', cloves: 'clove',
    can: 'can', cans: 'can',
    package: 'package', packages: 'package',
    bunch: 'bunch', bunches: 'bunch',
    slice: 'slice', slices: 'slice',
    piece: 'piece', pieces: 'piece',
    stalk: 'stalk', stalks: 'stalk',
    sprig: 'sprig', sprigs: 'sprig',
    head: 'head', heads: 'head',
  };
  return map[unit] || unit;
}
