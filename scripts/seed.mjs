// Seed script: run inside the container with `node scripts/seed.mjs`
// Creates test recipes and meal slots for evaluating shopping list functionality

const BASE = 'http://localhost:3000';

async function api(path, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, opts);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${method} ${path} failed: ${res.status} ${text}`);
  }
  return res.json();
}

async function main() {
  // 1. Delete all existing recipes
  console.log('--- Cleaning up ---');
  const existing = await api('/api/recipes');
  for (const r of existing) {
    await api(`/api/recipes?id=${r.id}`, 'DELETE');
    console.log(`  Deleted: ${r.title}`);
  }

  // 2. Create recipes
  console.log('\n--- Creating recipes ---');

  const pasta = await api('/api/recipes', 'POST', {
    title: 'Garlic Butter Pasta',
    servingsCount: 4,
    servingsRaw: '4 servings',
    ingredients: [
      '2 cups pasta',
      '1 tablespoon olive oil',
      '3 cloves garlic',
      '1/2 cup parmesan cheese',
      '1 teaspoon salt',
      '1/4 teaspoon black pepper',
    ],
    tags: ['Italian', 'Quick'],
  });
  console.log(`  Created: ${pasta.title} (${pasta.id})`);
  console.log(`    Ingredients parsed:`);
  for (const ing of pasta.ingredients) {
    console.log(`      ${ing.rawText} → qty=${ing.quantityTotal}, unit=${ing.unit}, name="${ing.name}", per-portion=${ing.quantityPortion}`);
  }

  const salad = await api('/api/recipes', 'POST', {
    title: 'Simple Green Salad',
    servingsCount: 2,
    servingsRaw: '2 servings',
    ingredients: [
      '4 cups mixed greens',
      '1/2 cup cherry tomatoes',
      '1/4 cup cucumber',
      '2 tablespoons olive oil',
      '1 tablespoon lemon juice',
      '1/2 teaspoon salt',
    ],
    tags: ['Healthy', 'Quick'],
  });
  console.log(`  Created: ${salad.title} (${salad.id})`);

  const stirfry = await api('/api/recipes', 'POST', {
    title: 'Chicken Stir Fry',
    servingsCount: 3,
    servingsRaw: '3 servings',
    ingredients: [
      '1 pound chicken breast',
      '2 cups broccoli florets',
      '1 cup bell pepper',
      '3 tablespoons soy sauce',
      '1 tablespoon sesame oil',
      '2 cloves garlic',
      '1 tablespoon ginger',
      '2 cups rice',
    ],
    tags: ['Asian', 'Dinner'],
  });
  console.log(`  Created: ${stirfry.title} (${stirfry.id})`);

  // 3. Create meal slots for the current week
  console.log('\n--- Creating meal slots ---');
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7)); // Find Monday

  const slotDefs = [
    { dayOffset: 0, mealType: 'DINNER', recipeId: pasta.id },  // Monday Dinner
    { dayOffset: 1, mealType: 'LUNCH', recipeId: salad.id },   // Tuesday Lunch
    { dayOffset: 1, mealType: 'DINNER', recipeId: stirfry.id },// Tuesday Dinner
    { dayOffset: 2, mealType: 'DINNER', recipeId: pasta.id },  // Wednesday Dinner
    { dayOffset: 3, mealType: 'LUNCH', recipeId: salad.id },   // Thursday Lunch
    { dayOffset: 4, mealType: 'DINNER', recipeId: stirfry.id },// Friday Dinner
  ];

  for (const def of slotDefs) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + def.dayOffset);
    const dateStr = date.toISOString().split('T')[0];
    const slot = await api('/api/meal-slots', 'POST', {
      date: dateStr,
      mealType: def.mealType,
      recipeId: def.recipeId,
    });
    console.log(`  ${dateStr} ${def.mealType}: ${slot.recipe.title}`);
  }

  // 4. Test the shopping list query
  console.log('\n--- Testing shopping list (fetching meal slots for this week) ---');
  const startDate = monday.toISOString().split('T')[0];
  const endDate = new Date(monday);
  endDate.setDate(monday.getDate() + 6);
  const endStr = endDate.toISOString().split('T')[0];
  
  const slots = await api(`/api/meal-slots?start=${startDate}&end=${endStr}`);
  console.log(`  Found ${slots.length} meal slots`);

  // Aggregate ingredients (same logic as shopping list page)
  const map = new Map();
  for (const slot of slots) {
    for (const ing of slot.recipe.ingredients) {
      const key = `${ing.name.toLowerCase()}::${ing.unit || ''}`;
      const existing = map.get(key);
      if (existing) {
        if (existing.quantity !== null && ing.quantityPortion !== null) {
          existing.quantity += ing.quantityPortion;
        }
      } else {
        map.set(key, { name: ing.name, quantity: ing.quantityPortion, unit: ing.unit });
      }
    }
  }

  const aggregated = Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  console.log(`\n--- Aggregated Shopping List (${aggregated.length} items) ---`);
  for (const ing of aggregated) {
    const qty = ing.quantity !== null ? ing.quantity.toFixed(3) : 'n/a';
    console.log(`  ${qty} ${ing.unit || ''} ${ing.name}`);
  }

  console.log('\n=== DONE ===');
}

main().catch(console.error);
