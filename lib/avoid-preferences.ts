const freshFish = ["Bangus", "Galunggong", "Tamban", "Tilapia", "Milkfish", "Round scad", "Sardine", "Sardines"];

// Match whole catalog names, including common names used in personal recipes.
// Ordinary soy sauce often contains wheat.
const groupIngredients = {
  peanuts: ["Peanut butter", "Peanut", "Peanuts", "Mani", "Groundnut", "Groundnuts"],
  shellfish: [
    "Bagoong alamang", "Oyster sauce", "Shrimp paste", "Alamang", "Hipon", "Shrimp", "Prawn", "Prawns", "Sugpo",
    "Crab", "Alimango", "Alimasag", "Lobster", "Oyster", "Oysters", "Talaba", "Mussel", "Mussels", "Tahong",
    "Clam", "Clams", "Halaan", "Scallop", "Scallops",
  ],
  fish: [...freshFish, "Patis", "Fish sauce", "Fish", "Isda", "Tuna", "Salmon", "Dilis", "Anchovy", "Anchovies"],
  eggs: ["Itlog", "Mayonnaise", "Egg", "Eggs"],
  milk: [
    "Evaporated milk", "Grated cheese", "Milk", "Gatas", "Fresh milk", "Whole milk", "Condensed milk", "Powdered milk",
    "Cheese", "Keso", "Butter", "Unsalted butter", "Salted butter", "Mantikilya", "Yogurt", "Yoghurt",
  ],
  soy: ["Toyo", "Soy sauce", "Soy", "Soya", "Soybean", "Soybeans", "Soya beans", "Soy beans", "Tokwa", "Tofu", "Taho"],
  wheat: [
    "Flour", "Breadcrumbs", "Elbow macaroni", "Lumpia wrapper", "Toyo", "Soy sauce",
    "Wheat", "Wheat flour", "All-purpose flour", "Harina", "Bread crumbs", "Spring roll wrapper", "Spring roll wrappers",
  ],
  pork: ["Pork", "Ground Pork", "Liempo", "Pork Chop", "Atay ng baboy", "Baboy", "Kasim", "Pork belly", "Pork liver", "Giniling na baboy"],
  chicken: ["Chicken", "Chicken Breast", "Chicken Wings", "Manok", "Dibdib ng manok", "Pakpak ng manok"],
  freshFish,
};

export type AvoidGroup = keyof typeof groupIngredients;
export type AvoidPreferences = { groups: AvoidGroup[]; ingredients: string[] };
type Catalog = ReadonlyMap<string, unknown>;

export function effectiveAvoided(preferences: AvoidPreferences, catalog: Catalog) {
  const names = new Set(preferences.ingredients);
  const catalogNames = new Map(Array.from(catalog.keys(), name => [name.toLocaleLowerCase("fil"), name]));
  for (const group of preferences.groups) {
    for (const alias of groupIngredients[group]) {
      const name = catalogNames.get(alias.toLocaleLowerCase("fil"));
      if (name) names.add(name);
    }
  }
  return Array.from(names).filter(name => catalog.has(name));
}

export function readAvoidPreferences(value: unknown, avoided: string[], catalog: Catalog): AvoidPreferences | undefined {
  if (!value || typeof value !== "object" ||
      !("groups" in value) || !Array.isArray(value.groups) ||
      !("ingredients" in value) || !Array.isArray(value.ingredients)) return;

  const groups = Array.from(new Set(value.groups.filter(
    (group: unknown): group is AvoidGroup => typeof group === "string" && Object.hasOwn(groupIngredients, group),
  )));
  const ingredients = new Set<string>(value.ingredients.filter(
    (name: unknown): name is string => typeof name === "string" && catalog.has(name),
  ));
  const covered = new Set(effectiveAvoided({ groups, ingredients: [] }, catalog));
  for (const name of avoided) {
    if (!covered.has(name)) ingredients.add(name);
  }
  return { groups, ingredients: Array.from(ingredients) };
}
