// Realistic, hand-curated seed data for PantryGraph.
// Small enough to fit comfortably in a CognoDB free (c0) instance,
// rich enough to make multi-hop substitution & pairing queries meaningful.

const ingredients = [
  // dairy
  { id: "butter", name: "Butter", category: "dairy" },
  { id: "buttermilk", name: "Buttermilk", category: "dairy" },
  { id: "milk", name: "Whole Milk", category: "dairy" },
  { id: "heavy-cream", name: "Heavy Cream", category: "dairy" },
  { id: "yogurt", name: "Plain Yogurt", category: "dairy" },
  { id: "parmesan", name: "Parmesan", category: "dairy" },
  { id: "mozzarella", name: "Mozzarella", category: "dairy" },
  { id: "cream-cheese", name: "Cream Cheese", category: "dairy" },
  { id: "sour-cream", name: "Sour Cream", category: "dairy" },
  // dairy-free / substitutes
  { id: "coconut-milk", name: "Coconut Milk", category: "dairy-free" },
  { id: "coconut-cream", name: "Coconut Cream", category: "dairy-free" },
  { id: "coconut-oil", name: "Coconut Oil", category: "fat" },
  { id: "margarine", name: "Margarine", category: "dairy-free" },
  { id: "olive-oil", name: "Olive Oil", category: "fat" },
  { id: "cashew-cream", name: "Cashew Cream", category: "dairy-free" },
  // eggs & binders
  { id: "egg", name: "Egg", category: "protein" },
  { id: "flax-egg", name: "Flax Egg", category: "dairy-free" },
  { id: "applesauce", name: "Applesauce", category: "produce" },
  { id: "aquafaba", name: "Aquafaba", category: "dairy-free" },
  // proteins
  { id: "chicken-thigh", name: "Chicken Thigh", category: "protein" },
  { id: "chicken-breast", name: "Chicken Breast", category: "protein" },
  { id: "ground-beef", name: "Ground Beef", category: "protein" },
  { id: "tofu", name: "Firm Tofu", category: "protein" },
  { id: "chickpeas", name: "Chickpeas", category: "protein" },
  { id: "shrimp", name: "Shrimp", category: "protein" },
  { id: "bacon", name: "Bacon", category: "protein" },
  // grains & starch
  { id: "rice", name: "Jasmine Rice", category: "grain" },
  { id: "spaghetti", name: "Spaghetti", category: "grain" },
  { id: "flour", name: "All-Purpose Flour", category: "grain" },
  { id: "breadcrumbs", name: "Breadcrumbs", category: "grain" },
  { id: "tortilla", name: "Flour Tortilla", category: "grain" },
  // produce
  { id: "garlic", name: "Garlic", category: "produce" },
  { id: "onion", name: "Onion", category: "produce" },
  { id: "tomato", name: "Tomato", category: "produce" },
  { id: "basil", name: "Basil", category: "produce" },
  { id: "lemon", name: "Lemon", category: "produce" },
  { id: "lime", name: "Lime", category: "produce" },
  { id: "cilantro", name: "Cilantro", category: "produce" },
  { id: "ginger", name: "Ginger", category: "produce" },
  { id: "chili", name: "Red Chili", category: "produce" },
  { id: "bell-pepper", name: "Bell Pepper", category: "produce" },
  { id: "spinach", name: "Spinach", category: "produce" },
  { id: "mushroom", name: "Mushroom", category: "produce" },
  { id: "potato", name: "Potato", category: "produce" },
  { id: "avocado", name: "Avocado", category: "produce" },
  { id: "thyme", name: "Thyme", category: "produce" },
  { id: "scallion", name: "Scallion", category: "produce" },
  // condiments & sauces
  { id: "soy-sauce", name: "Soy Sauce", category: "condiment" },
  { id: "tamari", name: "Tamari", category: "condiment" },
  { id: "coconut-aminos", name: "Coconut Aminos", category: "condiment" },
  { id: "fish-sauce", name: "Fish Sauce", category: "condiment" },
  { id: "sesame-oil", name: "Sesame Oil", category: "fat" },
  { id: "vinegar", name: "Rice Vinegar", category: "condiment" },
  { id: "tomato-paste", name: "Tomato Paste", category: "condiment" },
  { id: "chicken-stock", name: "Chicken Stock", category: "condiment" },
  { id: "vegetable-stock", name: "Vegetable Stock", category: "condiment" },
  // spice & sweetener
  { id: "cumin", name: "Cumin", category: "spice" },
  { id: "paprika", name: "Smoked Paprika", category: "spice" },
  { id: "cinnamon", name: "Cinnamon", category: "spice" },
  { id: "sugar", name: "Sugar", category: "sweetener" },
  { id: "honey", name: "Honey", category: "sweetener" },
  { id: "maple-syrup", name: "Maple Syrup", category: "sweetener" },
  { id: "chocolate", name: "Dark Chocolate", category: "sweetener" },
];

const cuisines = ["Italian", "Mexican", "Thai", "Indian", "American", "Mediterranean", "Japanese"];

const dietTags = ["vegetarian", "vegan", "gluten-free", "dairy-free", "pescatarian"];

// Directed A -> B means "A can substitute for B" (A stands in for B).
// Chains are intentionally 2-3 hops deep so pantry matching demonstrates
// variable-length traversal, not just a single lookup.
const substitutes = [
  { from: "margarine", to: "butter", ratio: "1:1", notes: "Same fat content, milder flavor.", confidence: 0.9 },
  { from: "coconut-oil", to: "margarine", ratio: "1:1", notes: "Solid at room temp, subtle coconut note.", confidence: 0.75 },
  { from: "olive-oil", to: "butter", ratio: "3:4", notes: "Works in savory bakes, not flaky pastry.", confidence: 0.6 },
  { from: "milk", to: "buttermilk", ratio: "1 cup + 1 tbsp lemon juice", notes: "Classic acidified-milk swap.", confidence: 0.85 },
  { from: "yogurt", to: "buttermilk", ratio: "3:4 thinned with water", notes: "Adds tang, thicker body.", confidence: 0.7 },
  { from: "coconut-milk", to: "milk", ratio: "1:1", notes: "Dairy-free, adds richness.", confidence: 0.8 },
  { from: "cashew-cream", to: "heavy-cream", ratio: "1:1", notes: "Blend soaked cashews with water.", confidence: 0.75 },
  { from: "coconut-cream", to: "heavy-cream", ratio: "1:1", notes: "Chill can overnight, use solid top layer.", confidence: 0.85 },
  { from: "coconut-cream", to: "sour-cream", ratio: "1:1 + splash vinegar", notes: "Add acid to mimic tang.", confidence: 0.65 },
  { from: "cream-cheese", to: "sour-cream", ratio: "1:1 thinned with milk", notes: "Richer, less tangy.", confidence: 0.6 },
  { from: "flax-egg", to: "egg", ratio: "1 tbsp flax + 3 tbsp water = 1 egg", notes: "Best in bakes, not omelets.", confidence: 0.8 },
  { from: "applesauce", to: "egg", ratio: "1/4 cup = 1 egg", notes: "Adds moisture & slight sweetness.", confidence: 0.65 },
  { from: "aquafaba", to: "egg", ratio: "3 tbsp = 1 egg", notes: "Whips like egg white; great for meringue.", confidence: 0.7 },
  { from: "tamari", to: "soy-sauce", ratio: "1:1", notes: "Gluten-free, slightly richer.", confidence: 0.95 },
  { from: "coconut-aminos", to: "soy-sauce", ratio: "1:1", notes: "Sweeter, lower sodium.", confidence: 0.7 },
  { from: "coconut-aminos", to: "tamari", ratio: "1:1", notes: "Soy-free option one hop from tamari.", confidence: 0.7 },
  { from: "chickpeas", to: "ground-beef", ratio: "1 cup mashed = 1/2 lb", notes: "Vegetarian bulk & protein swap.", confidence: 0.55 },
  { from: "tofu", to: "chicken-breast", ratio: "1:1", notes: "Press & marinate for texture.", confidence: 0.6 },
  { from: "chicken-thigh", to: "chicken-breast", ratio: "1:1", notes: "Juicier, slightly longer cook.", confidence: 0.9 },
  { from: "vegetable-stock", to: "chicken-stock", ratio: "1:1", notes: "Vegetarian, slightly lighter body.", confidence: 0.85 },
  { from: "lime", to: "lemon", ratio: "1:1", notes: "Sharper, more floral acidity.", confidence: 0.8 },
  { from: "maple-syrup", to: "honey", ratio: "1:1", notes: "Vegan, slightly thinner.", confidence: 0.85 },
  { from: "sugar", to: "honey", ratio: "3/4 cup honey = 1 cup sugar", notes: "Reduce other liquid slightly.", confidence: 0.6 },
  { from: "breadcrumbs", to: "flour", ratio: "3/4:1", notes: "For coating & thickening, not baking.", confidence: 0.4 },
];

// Undirected flavor-affinity edges (stored one direction, queried both ways).
const pairings = [
  ["tomato", "basil"], ["tomato", "garlic"], ["tomato", "onion"], ["garlic", "onion"],
  ["garlic", "ginger"], ["ginger", "scallion"], ["ginger", "lime"], ["chili", "lime"],
  ["chili", "cilantro"], ["cilantro", "lime"], ["basil", "parmesan"], ["lemon", "thyme"],
  ["lemon", "garlic"], ["soy-sauce", "ginger"], ["soy-sauce", "sesame-oil"], ["sesame-oil", "scallion"],
  ["cumin", "paprika"], ["cumin", "lime"], ["paprika", "garlic"], ["cinnamon", "honey"],
  ["chocolate", "chili"], ["chocolate", "cinnamon"], ["mushroom", "thyme"], ["mushroom", "garlic"],
  ["avocado", "lime"], ["avocado", "cilantro"], ["bacon", "onion"], ["spinach", "garlic"],
  ["ginger", "honey"], ["tomato-paste", "garlic"], ["fish-sauce", "lime"], ["fish-sauce", "chili"],
];

const recipes = [
  {
    id: "spaghetti-aglio-olio", name: "Spaghetti Aglio e Olio", cuisine: "Italian",
    description: "Garlic and chili-oil tossed pasta finished with parsley and parmesan.",
    prepTime: 10, cookTime: 15, servings: 2, difficulty: "easy",
    diets: ["vegetarian"],
    requires: [
      { id: "spaghetti", qty: 200, unit: "g" }, { id: "garlic", qty: 4, unit: "cloves" },
      { id: "olive-oil", qty: 60, unit: "ml" }, { id: "chili", qty: 1, unit: "piece", optional: true },
      { id: "parmesan", qty: 20, unit: "g", optional: true },
    ],
  },
  {
    id: "margherita-pizza", name: "Margherita Pizza", cuisine: "Italian",
    description: "Simple wood-fired-style pizza with tomato, mozzarella and basil.",
    prepTime: 90, cookTime: 12, servings: 2, difficulty: "medium",
    diets: ["vegetarian"],
    requires: [
      { id: "flour", qty: 300, unit: "g" }, { id: "tomato", qty: 3, unit: "pieces" },
      { id: "mozzarella", qty: 150, unit: "g" }, { id: "basil", qty: 10, unit: "leaves" },
      { id: "olive-oil", qty: 30, unit: "ml" },
    ],
  },
  {
    id: "creamy-mushroom-pasta", name: "Creamy Mushroom Pasta", cuisine: "Italian",
    description: "Weeknight pasta in a garlicky mushroom-thyme cream sauce.",
    prepTime: 10, cookTime: 20, servings: 3, difficulty: "easy",
    diets: ["vegetarian"],
    requires: [
      { id: "spaghetti", qty: 250, unit: "g" }, { id: "mushroom", qty: 250, unit: "g" },
      { id: "heavy-cream", qty: 150, unit: "ml" }, { id: "garlic", qty: 3, unit: "cloves" },
      { id: "thyme", qty: 2, unit: "sprigs" }, { id: "parmesan", qty: 30, unit: "g", optional: true },
    ],
  },
  {
    id: "chicken-tikka-masala", name: "Chicken Tikka Masala", cuisine: "Indian",
    description: "Charred marinated chicken simmered in a spiced tomato-cream gravy.",
    prepTime: 40, cookTime: 30, servings: 4, difficulty: "medium",
    diets: ["gluten-free"],
    requires: [
      { id: "chicken-thigh", qty: 600, unit: "g" }, { id: "yogurt", qty: 150, unit: "g" },
      { id: "tomato-paste", qty: 60, unit: "g" }, { id: "heavy-cream", qty: 100, unit: "ml" },
      { id: "ginger", qty: 1, unit: "tbsp" }, { id: "garlic", qty: 4, unit: "cloves" },
      { id: "cumin", qty: 1, unit: "tsp" }, { id: "paprika", qty: 1, unit: "tsp" },
      { id: "onion", qty: 1, unit: "piece" },
    ],
  },
  {
    id: "chana-masala", name: "Chana Masala", cuisine: "Indian",
    description: "Chickpeas simmered in a tomato-onion masala — pantry-friendly and vegan.",
    prepTime: 10, cookTime: 30, servings: 4, difficulty: "easy",
    diets: ["vegan", "vegetarian", "gluten-free", "dairy-free"],
    requires: [
      { id: "chickpeas", qty: 400, unit: "g" }, { id: "tomato", qty: 2, unit: "pieces" },
      { id: "onion", qty: 1, unit: "piece" }, { id: "garlic", qty: 3, unit: "cloves" },
      { id: "ginger", qty: 1, unit: "tbsp" }, { id: "cumin", qty: 1, unit: "tsp" },
      { id: "cilantro", qty: 1, unit: "handful", optional: true },
    ],
  },
  {
    id: "beef-tacos", name: "Weeknight Beef Tacos", cuisine: "Mexican",
    description: "Spiced ground beef, warm tortillas, lime-cilantro finish.",
    prepTime: 10, cookTime: 15, servings: 3, difficulty: "easy",
    diets: [],
    requires: [
      { id: "ground-beef", qty: 400, unit: "g" }, { id: "tortilla", qty: 6, unit: "pieces" },
      { id: "onion", qty: 1, unit: "piece" }, { id: "cumin", qty: 1, unit: "tsp" },
      { id: "lime", qty: 1, unit: "piece" }, { id: "cilantro", qty: 1, unit: "handful" },
      { id: "avocado", qty: 1, unit: "piece", optional: true },
    ],
  },
  {
    id: "guacamole", name: "Classic Guacamole", cuisine: "Mexican",
    description: "Avocado mashed with lime, chili and cilantro.",
    prepTime: 10, cookTime: 0, servings: 4, difficulty: "easy",
    diets: ["vegan", "vegetarian", "gluten-free", "dairy-free"],
    requires: [
      { id: "avocado", qty: 3, unit: "pieces" }, { id: "lime", qty: 1, unit: "piece" },
      { id: "cilantro", qty: 1, unit: "handful" }, { id: "chili", qty: 1, unit: "piece", optional: true },
      { id: "onion", qty: 0.5, unit: "piece", optional: true },
    ],
  },
  {
    id: "tom-yum-soup", name: "Tom Yum Soup", cuisine: "Thai",
    description: "Hot-and-sour shrimp soup with lemongrass, lime and chili.",
    prepTime: 15, cookTime: 20, servings: 3, difficulty: "medium",
    diets: ["pescatarian", "gluten-free", "dairy-free"],
    requires: [
      { id: "shrimp", qty: 300, unit: "g" }, { id: "vegetable-stock", qty: 800, unit: "ml" },
      { id: "lime", qty: 2, unit: "pieces" }, { id: "chili", qty: 2, unit: "pieces" },
      { id: "fish-sauce", qty: 2, unit: "tbsp" }, { id: "cilantro", qty: 1, unit: "handful" },
      { id: "mushroom", qty: 150, unit: "g", optional: true },
    ],
  },
  {
    id: "pad-thai", name: "Shrimp Pad Thai", cuisine: "Thai",
    description: "Stir-fried rice noodles with shrimp, egg and tamarind-style sauce.",
    prepTime: 20, cookTime: 15, servings: 2, difficulty: "medium",
    diets: ["pescatarian", "dairy-free"],
    requires: [
      { id: "shrimp", qty: 200, unit: "g" }, { id: "egg", qty: 2, unit: "pieces" },
      { id: "soy-sauce", qty: 2, unit: "tbsp" }, { id: "lime", qty: 1, unit: "piece" },
      { id: "garlic", qty: 2, unit: "cloves" }, { id: "scallion", qty: 2, unit: "pieces" },
    ],
  },
  {
    id: "green-curry-tofu", name: "Thai Green Curry Tofu", cuisine: "Thai",
    description: "Crispy tofu simmered in coconut-milk green curry.",
    prepTime: 15, cookTime: 20, servings: 3, difficulty: "medium",
    diets: ["vegan", "vegetarian", "gluten-free", "dairy-free"],
    requires: [
      { id: "tofu", qty: 400, unit: "g" }, { id: "coconut-milk", qty: 400, unit: "ml" },
      { id: "chili", qty: 2, unit: "pieces" }, { id: "garlic", qty: 3, unit: "cloves" },
      { id: "ginger", qty: 1, unit: "tbsp" }, { id: "basil", qty: 1, unit: "handful", optional: true },
    ],
  },
  {
    id: "buttermilk-pancakes", name: "Buttermilk Pancakes", cuisine: "American",
    description: "Fluffy weekend pancakes finished with butter and maple syrup.",
    prepTime: 10, cookTime: 15, servings: 4, difficulty: "easy",
    diets: ["vegetarian"],
    requires: [
      { id: "flour", qty: 300, unit: "g" }, { id: "buttermilk", qty: 350, unit: "ml" },
      { id: "egg", qty: 2, unit: "pieces" }, { id: "butter", qty: 40, unit: "g" },
      { id: "sugar", qty: 30, unit: "g" }, { id: "maple-syrup", qty: 1, unit: "to serve", optional: true },
    ],
  },
  {
    id: "loaded-baked-potato-soup", name: "Loaded Baked Potato Soup", cuisine: "American",
    description: "Creamy potato soup with bacon, scallion and sour cream.",
    prepTime: 15, cookTime: 35, servings: 4, difficulty: "easy",
    diets: [],
    requires: [
      { id: "potato", qty: 900, unit: "g" }, { id: "bacon", qty: 100, unit: "g" },
      { id: "chicken-stock", qty: 750, unit: "ml" }, { id: "sour-cream", qty: 100, unit: "g" },
      { id: "scallion", qty: 2, unit: "pieces" }, { id: "butter", qty: 30, unit: "g" },
    ],
  },
  {
    id: "chocolate-chili-brownies", name: "Chocolate Chili Brownies", cuisine: "American",
    description: "Fudgy brownies with a hit of chili and cinnamon.",
    prepTime: 15, cookTime: 25, servings: 9, difficulty: "easy",
    diets: ["vegetarian"],
    requires: [
      { id: "chocolate", qty: 200, unit: "g" }, { id: "butter", qty: 150, unit: "g" },
      { id: "sugar", qty: 200, unit: "g" }, { id: "egg", qty: 3, unit: "pieces" },
      { id: "flour", qty: 100, unit: "g" }, { id: "chili", qty: 1, unit: "pinch", optional: true },
      { id: "cinnamon", qty: 1, unit: "pinch", optional: true },
    ],
  },
  {
    id: "shakshuka", name: "Shakshuka", cuisine: "Mediterranean",
    description: "Eggs poached in a spiced tomato and bell pepper sauce.",
    prepTime: 10, cookTime: 25, servings: 2, difficulty: "easy",
    diets: ["vegetarian", "gluten-free"],
    requires: [
      { id: "egg", qty: 4, unit: "pieces" }, { id: "tomato", qty: 4, unit: "pieces" },
      { id: "bell-pepper", qty: 1, unit: "piece" }, { id: "onion", qty: 1, unit: "piece" },
      { id: "garlic", qty: 3, unit: "cloves" }, { id: "cumin", qty: 1, unit: "tsp" },
      { id: "paprika", qty: 1, unit: "tsp" }, { id: "cilantro", qty: 1, unit: "handful", optional: true },
    ],
  },
  {
    id: "greek-yogurt-lemon-chicken", name: "Lemon-Yogurt Roast Chicken", cuisine: "Mediterranean",
    description: "Yogurt-marinated chicken thighs roasted with lemon and thyme.",
    prepTime: 20, cookTime: 35, servings: 4, difficulty: "medium",
    diets: ["gluten-free"],
    requires: [
      { id: "chicken-thigh", qty: 800, unit: "g" }, { id: "yogurt", qty: 200, unit: "g" },
      { id: "lemon", qty: 2, unit: "pieces" }, { id: "garlic", qty: 4, unit: "cloves" },
      { id: "thyme", qty: 4, unit: "sprigs" }, { id: "olive-oil", qty: 30, unit: "ml" },
    ],
  },
  {
    id: "spinach-mushroom-frittata", name: "Spinach & Mushroom Frittata", cuisine: "Mediterranean",
    description: "Open-faced baked omelet with garlicky spinach and mushroom.",
    prepTime: 10, cookTime: 20, servings: 3, difficulty: "easy",
    diets: ["vegetarian", "gluten-free"],
    requires: [
      { id: "egg", qty: 6, unit: "pieces" }, { id: "spinach", qty: 150, unit: "g" },
      { id: "mushroom", qty: 150, unit: "g" }, { id: "garlic", qty: 2, unit: "cloves" },
      { id: "parmesan", qty: 30, unit: "g", optional: true }, { id: "butter", qty: 15, unit: "g" },
    ],
  },
  {
    id: "miso-glazed-salmon", name: "Ginger-Soy Glazed Tofu Bowl", cuisine: "Japanese",
    description: "Pan-seared tofu glazed in ginger-soy-sesame sauce over rice.",
    prepTime: 15, cookTime: 15, servings: 2, difficulty: "easy",
    diets: ["vegan", "vegetarian", "dairy-free"],
    requires: [
      { id: "tofu", qty: 350, unit: "g" }, { id: "rice", qty: 200, unit: "g" },
      { id: "soy-sauce", qty: 3, unit: "tbsp" }, { id: "ginger", qty: 1, unit: "tbsp" },
      { id: "sesame-oil", qty: 1, unit: "tbsp" }, { id: "scallion", qty: 2, unit: "pieces" },
      { id: "honey", qty: 1, unit: "tbsp", optional: true },
    ],
  },
  {
    id: "garlic-fried-rice", name: "Garlic Fried Rice", cuisine: "American",
    description: "Fast, cravable fried rice built entirely from pantry staples.",
    prepTime: 5, cookTime: 10, servings: 2, difficulty: "easy",
    diets: ["vegan", "vegetarian", "dairy-free"],
    requires: [
      { id: "rice", qty: 300, unit: "g" }, { id: "garlic", qty: 4, unit: "cloves" },
      { id: "soy-sauce", qty: 2, unit: "tbsp" }, { id: "scallion", qty: 2, unit: "pieces" },
      { id: "sesame-oil", qty: 1, unit: "tsp", optional: true }, { id: "egg", qty: 2, unit: "pieces", optional: true },
    ],
  },
];

module.exports = { ingredients, cuisines, dietTags, substitutes, pairings, recipes };
