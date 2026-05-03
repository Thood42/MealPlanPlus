#!/bin/sh
# Cleanup and reseed script for evaluating shopping list

# Get all recipe IDs and delete them
echo "=== Cleaning up old recipes ==="
RECIPES=$(wget -qO- http://localhost:3000/api/recipes)
echo "$RECIPES" | grep -o '"id":"[^"]*"' | sed 's/"id":"//;s/"//' | while read id; do
  echo "Deleting recipe $id..."
  wget -qO- --method=DELETE "http://localhost:3000/api/recipes?id=$id"
done

echo ""
echo "=== Creating test recipes with fixed parser ==="

# Create Recipe 1: Test Pasta (4 servings)
echo "Creating Test Pasta..."
wget -qO- --post-data='{"title":"Test Pasta","servingsCount":4,"servingsRaw":"4 servings","ingredients":["2 cups pasta","1 tablespoon olive oil","3 cloves garlic","1/2 cup parmesan cheese","1 teaspoon salt","1/4 teaspoon black pepper"],"tags":["Italian","Quick"]}' --header='Content-Type: application/json' http://localhost:3000/api/recipes
echo ""

# Create Recipe 2: Simple Salad (2 servings)
echo "Creating Simple Green Salad..."
wget -qO- --post-data='{"title":"Simple Green Salad","servingsCount":2,"servingsRaw":"2 servings","ingredients":["4 cups mixed greens","1/2 cup cherry tomatoes","1/4 cup cucumber","2 tablespoons olive oil","1 tablespoon lemon juice","1/2 teaspoon salt"],"tags":["Healthy","Quick"]}' --header='Content-Type: application/json' http://localhost:3000/api/recipes
echo ""

# Create Recipe 3: Chicken Stir Fry (3 servings)
echo "Creating Chicken Stir Fry..."
wget -qO- --post-data='{"title":"Chicken Stir Fry","servingsCount":3,"servingsRaw":"3 servings","ingredients":["1 pound chicken breast","2 cups broccoli florets","1 cup bell pepper","3 tablespoons soy sauce","1 tablespoon sesame oil","2 cloves garlic","1 tablespoon ginger","2 cups rice"],"tags":["Asian","Dinner"]}' --header='Content-Type: application/json' http://localhost:3000/api/recipes
echo ""

echo "=== Done creating recipes ==="

# List all recipes to get IDs
echo "=== Recipe IDs ==="
wget -qO- http://localhost:3000/api/recipes | grep -o '"id":"[^"]*"' | head -6
