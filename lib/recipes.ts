// ═══════════════════════════════════════════════════════════
// Ano Ulam? — Recipe Database & Cost Engine
// V3 — English meat names, palengke rate overrides, balanced selection
// 47 Filipino recipes with DA price mapping
// V2.2 — Added steps, pantryItems, isPantry flag
// ═══════════════════════════════════════════════════════════

import { packaged, pantryQuantity } from "./grocery-units.ts";
import { baseRecipePacks, groceryQuote } from "./shopsuki.ts";

export interface RecipeIngredient {
  name: string;
  daKey: string | null;
  qty: number;
  unit: "kg" | "pcs" | "tali";
  amount: string;
  optional: boolean;
  fallbackPrice?: number;
  isPantry?: boolean;
}

export interface PantryItem {
  name: string;
  amount: string;
}

export interface Recipe {
  id: string;
  name: string;
  servings: string;
  ingredients: RecipeIngredient[];
  steps: string[];
  pantryItems: PantryItem[];
}

export interface PriceMap {
  [daKey: string]: number;
}

export interface CostResult {
  recipe: Recipe;
  totalCost: number;
  ingredientCosts: {
    name: string;
    amount: string;
    cost: number;
    trend: "down" | "up" | "stable";
    optional: boolean;
  }[];
}

type Unit = "kg" | "pcs" | "tali";

function ing(
  name: string,
  daKey: string | null,
  qty: number,
  unit: Unit,
  amount: string,
  optional = false,
  fallbackPrice?: number,
): RecipeIngredient {
  return { name, daKey, qty, unit, amount, optional, fallbackPrice: packaged[name] ? baseRecipePacks[name]?.price : fallbackPrice };
}

function p(name: string, amount: string): PantryItem {
  return { name, amount };
}

function recipe(
  id: string,
  name: string,
  ingredients: RecipeIngredient[],
  steps: string[],
  pantryItems: PantryItem[],
): Recipe {
  return { id, name, servings: "1-3 katao", ingredients, steps, pantryItems };
}

// Helper to create ingredient arrays more compactly
type IngTuple = [string, string | null, number, Unit, string, boolean?, number?];

function ings(...items: IngTuple[]): RecipeIngredient[] {
  return items.map((x) => ing(x[0], x[1], x[2], x[3], x[4], x[5] ?? false, x[6]));
}

// ═══════════════════════════════════════════════════════════
// RECIPES (47 dishes)
// ═══════════════════════════════════════════════════════════

export const RECIPES: Recipe[] = [
  recipe(
    "adobong-manok",
    "Adobong Manok",
    ings(
      ["Chicken", "Chicken Leg Quarter", 0.5, "kg", "1/2 kg"],
      ["Bawang", "Garlic", 0.06, "kg", "1 ulo"],
      ["Sibuyas", "Red Onion", 0.15, "kg", "1-2 pcs"],
      ["Patatas", "White Potato", 0.3, "kg", "1-2 pcs", true],
      ["Itlog", "Chicken Egg (White Medium)", 2, "pcs", "2 pcs", true],
    ),
    [
      "Igisa ang sibuyas at bawang sa kaunting mantika. Isunod ang hiniwang manok at lutuin hanggang bahagyang magkulay ang labas.",
      "Ibuhos ang suka, bahagi ng toyo at kaunting tubig. Idagdag ang laurel at pamintang buo, saka pakuluan.",
      "Takpan at hinaan ang apoy. Kung may patatas, ilagay ito kapag malapit nang lumambot ang manok. Ituloy hanggang malambot ang patatas at lutong-luto ang manok (74°C sa pinakamakapal na bahagi kung may thermometer).",
      "Habang niluluto ang adobo, ilaga ang itlog kung napili hanggang matigas ang puti at pula. Balatan at isama sa sarsa sa huli.",
      "Alisin ang takip at hayaang kumapal nang kaunti ang sarsa. Tikman bago dagdagan ng toyo, asukal o asin.",
    ],
    [
      p("Toyo", "1/2 cup"),
      p("Suka", "1/3 cup"),
      p("Tubig", "1 cup"),
      p("Laurel", "3 pcs"),
      p("Pamintang buo", "1 tsp"),
      p("Mantika", "2 tbsp"),
      p("Asin", "1/2 tsp"),
      p("Asukal", "1 tsp"),
    ],
  ),

  recipe(
    "sinigang-na-baboy",
    "Sinigang na Baboy",
    ings(
      ["Pork", "Pork Picnic Shoulder (Kasim)", 0.5, "kg", "1/2 kg"],
      ["Kamatis", "Tomato", 0.2, "kg", "2 pcs"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Gabi", null, 0.25, "kg", "1 pc", false, 140],
      ["Kangkong", null, 1, "tali", "1 tali", false, 20],
      ["Sitaw", "Pole Sitao", 0.125, "kg", "5-8 pcs", true],
      ["Talong", "Eggplant", 0.2, "kg", "1 pc", true],
      ["Okra", null, 1, "tali", "1 tali", true, 15],
      ["Siling haba", "Chilli (Green)", 0.02, "kg", "1-2 pcs", true],
      ["Sinigang mix", null, 1, "pcs", "1 pack"],
    ),
    [
      "Pakuluan ang baboy, sibuyas at kamatis sa tubig. Sandukin ang namumuong bula, saka hinaan ang apoy at takpan hanggang medyo malambot na ang baboy.",
      "Idagdag ang binalatan at hiniwang gabi. Ituloy ang pagpapakulo hanggang madaling matusok ang gabi at malambot na ang baboy.",
      "Ihalo nang paunti-unti ang sinigang mix at tikman. Kung may sitaw, talong, okra o siling haba, isunod ang mga napili at lutuin hanggang lumambot.",
      "Unahin ang tangkay ng kangkong, saka ang mga dahon. Pakuluan pa nang sandali at timplahan ng patis o asin kung kailangan.",
    ],
    [ p("Tubig", "1 liter"), p("Patis", "2 tbsp"), p("Asin", "1 tsp")],
  ),

  recipe(
    "kare-kare",
    "Kare-Kare",
    ings(
      ["Beef", "Beef Brisket", 0.5, "kg", "1/2 kg"],
      ["Talong", "Eggplant", 0.2, "kg", "1 pc"],
      ["Sitaw", "Pole Sitao", 0.125, "kg", "5-8 pcs"],
      ["Pechay", "Native Pechay", 0.2, "kg", "1 tali"],
      ["Bawang", "Garlic", 0.035, "kg", "4 cloves"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bagoong alamang", null, 0.5, "pcs", "1/2 pack", false, 25],
      ["Peanut butter", null, 1, "pcs", "1 jar"],
    ),
    [
      "Hiwain ang baka nang magkakasinglaki. Igisa ang sibuyas at bawang sa mantika, saka idagdag ang baka at lutuin hanggang bahagyang magkulay.",
      "Buhusan ng tubig hanggang halos matakpan ang karne. Pakuluan, hinaan ang apoy at takpan. Lutuin nang mga 1–2 oras, hanggang madaling matusok ng tinidor. Dagdagan ng tubig kung kumokonti ang sabaw.",
      "Habang lumalambot ang baka, alisin ang matitigas na balat ng puso ng saging. Hiwain ang malambot na loob, ibabad sandali sa tubig na may asin, saka banlawan at pigain.",
      "Tunawin ang peanut butter at atsuete powder sa kaunting mainit na sabaw, saka ibalik sa kaldero at haluin sa mahinang apoy.",
      "Ilagay ang puso ng saging at sitaw. Pagkalipas ng ilang minuto, isunod ang talong. Idagdag ang pechay sa huli at lutuin hanggang lumambot ang mga gulay at kumapit ang sarsa.",
      "Tikman ang sarsa bago dagdagan ng asin. Kung hilaw ang bagoong alamang, igisa muna sa kaunting mantika. Ihain ang bagoong sa tabi.",
    ],
    [
      p("Atsuete powder", "1 tbsp"),
      p("Tubig", "4 cups"),
      p("Mantika", "2 tbsp"),
      p("Asin", "1 tsp"),
      p("Puso ng saging", "1 pc"),
    ],
  ),

  recipe(
    "tinolang-manok",
    "Tinolang Manok",
    ings(
      ["Chicken", "Chicken Leg Quarter", 0.5, "kg", "1/2 kg"],
      ["Sayote", "Chayote", 0.4, "kg", "1 pc"],
      ["Luya", "Ginger", 0.04, "kg", "1 piraso"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Malunggay", null, 1, "tali", "1 tali", true, 20],
    ),
    [
      "Igisa ang hiniwang luya, sibuyas at bawang sa kaunting mantika hanggang mabango.",
      "Isama ang manok at kaunting patis. Igisa nang sandali, saka buhusan ng tubig na sapat para sa sabaw.",
      "Pakuluan, saka takpan at hinaan ang apoy. Kapag malapit nang lumambot ang manok, isunod ang binalatan at hiniwang sayote. Ituloy hanggang malambot ang gulay at lutong-luto ang manok (74°C sa pinakamakapal na bahagi kung may thermometer).",
      "Kung may malunggay, idagdag ang mga dahon at pakuluan pa nang sandali. Timplahan ng paminta at dagdagan ng patis o asin kung kulang sa alat.",
    ],
    [
      p("Patis", "2 tbsp"),
      p("Tubig", "4 cups"),
      p("Mantika", "1 tbsp"),
      p("Paminta", "1/2 tsp"),
      p("Asin", "1/2 tsp"),
    ],
  ),

  recipe(
    "lechon-kawali",
    "Lechon Kawali",
    ings(
      ["Liempo", "Pork Belly (Liempo)", 0.5, "kg", "1/2 kg"],
      ["Bawang", "Garlic", 0.035, "kg", "4-6 cloves"],
    ),
    [
      "Pakuluan ang liempo sa tubig na may dinurog na bawang, asin, laurel at pamintang buo. Hinaan ang apoy at takpan hanggang madaling matusok ng tinidor ang karne.",
      "Hanguin at hatiin sa malalaking pirasong kasya sa kaserola. Palamigin sa ref nang walang takip at punasan bago iprito hanggang tuyong-tuyo ang balat at gilid.",
      "Sa malalim na kaserola, painitin ang mantika sa mga 175°C. Huwag lumampas sa isang-katlo ng kaserola ang mantika para may puwang kapag inilagay ang liempo.",
      "Dahan-dahang ibaba ang tuyong liempo gamit ang sipit. Iprito nang paunti-unti hanggang kulay ginto at malutong ang balat. Baligtarin kung kailangan.",
      "Patuluin ang mantika, pahingahin sandali at saka hiwain. Ihain na may Mang Tomas na sawsawan.",
    ],
    [
      p("Tubig", "4 cups"),
      p("Pamintang buo", "1 tbsp"),
      p("Laurel", "3 pcs"),
      p("Asin", "2 tbsp"),
      p("Mantika", "3 cups"),
      p("Mang Tomas sauce", "1 bottle"),
    ],
  ),

  recipe(
    "lumpiang-shanghai",
    "Lumpiang Shanghai",
    ings(
      ["Ground Pork", "Pork Picnic Shoulder (Kasim)", 0.5, "kg", "1/2 kg"],
      ["Carrots", "Carrots", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.035, "kg", "4 cloves"],
      ["Itlog", "Chicken Egg (White Medium)", 1, "pcs", "1 pc", true],
    ),
    [
      "Paghaluin ang giniling na baboy, pinong tinadtad na karot, sibuyas, bawang at kintsay. Timplahan ng asin at paminta. Kung may itlog, ihalo ito sa palaman.",
      "Maglagay ng isang kutsarang palaman malapit sa gilid ng bawat wrapper. Itupi ang magkabilang dulo, igulong nang mahigpit at basain ng tubig ang dulo para dumikit.",
      "Painitin ang mantika sa malalim na kawali sa katamtamang apoy. Iprito ang mga rolyo nang paunti-unti at baligtarin hanggang kulay ginto ang balot at luto ang palaman (71°C sa gitna kung may thermometer).",
      "Patuluin ang mantika at ihain habang malutong, kasama ang sweet chili sauce.",
    ],
    [
      p("Lumpia wrapper", "30 pcs"),
      p("Paminta", "1/2 tsp"),
      p("Asin", "1 tsp"),
      p("Kintsay", "1 stalk"),
      p("Mantika", "2 cups"),
      p("Sweet chili sauce", "1/2 cup"),
    ],
  ),

  recipe(
    "pork-sisig",
    "Pork Sisig",
    ings(
      ["Liempo", "Pork Belly (Liempo)", 0.5, "kg", "1/2 kg"],
      ["Sibuyas", "Red Onion", 0.15, "kg", "1-2 pcs"],
      ["Siling green", "Chilli (Green)", 0.02, "kg", "2-4 pcs"],
      ["Kalamansi", "Calamansi", 0.04, "kg", "3-5 pcs"],
      ["Itlog", "Chicken Egg (White Medium)", 1, "pcs", "1 pc", true],
    ),
    [
      "Hiwain ang liempo sa maliliit na pirasong magkakasinglaki. Timplahan ng kaunting asin at ilatag sa kawali. Magluto nang paunti-unti kung masikip ang kawali.",
      "Lutuin sa katamtamang apoy hanggang lumabas ang sariling taba ng liempo. Baligtarin paminsan-minsan hanggang luto ang loob at malutong ang mga gilid. Sandukin ang sobrang taba.",
      "Itulak sa gilid ng kawali ang liempo. Igisa sandali sa margarine ang sibuyas, siling berde at siling labuyo, saka ihalo sa liempo kasama ang toyo at paminta.",
      "Kung may itlog, basagin ito sa kawali at haluin hanggang wala nang likidong itlog. Patayin ang apoy, saka ihalo ang katas ng kalamansi at mayonnaise.",
    ],
    [
      p("Mayonnaise", "3 tbsp"),
      p("Toyo", "1 tbsp"),
      p("Paminta", "1/2 tsp"),
      p("Asin", "1/2 tsp"),
      p("Margarine", "1 tbsp"),
      p("Mantika", "2 tbsp"),
      p("Siling labuyo", "2 pcs"),
    ],
  ),

  recipe(
    "nilagang-baboy",
    "Nilagang Baboy",
    ings(
      ["Pork", "Pork Picnic Shoulder (Kasim)", 0.5, "kg", "1/2 kg"],
      ["Repolyo", "Cabbage", 0.25, "kg", "1/4 head"],
      ["Patatas", "White Potato", 0.3, "kg", "1-2 pcs"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Pechay", "Native Pechay", 0.2, "kg", "1 tali", true],
      ["Mais", null, 1, "pcs", "1 pc", true, 25],
    ),
    [
      "Pakuluan ang baboy sa tubig. Sandukin ang namumuong bula, saka idagdag ang sibuyas, dinurog na bawang at pamintang buo.",
      "Takpan at hinaan ang apoy. Lutuin nang mga 45–60 minuto, o hanggang madaling matusok ang baboy. Dagdagan ng tubig kung kumokonti ang sabaw.",
      "Idagdag ang patatas at, kung napili, ang hiniwang mais. Lutuin hanggang madaling matusok ang patatas.",
      "Idagdag ang repolyo at, kung napili, ang pechay. Pakuluan nang sandali hanggang lumambot ang mga dahon. Timplahan ng patis o asin.",
    ],
    [p("Tubig", "6 cups"), p("Pamintang buo", "1 tbsp"), p("Patis", "2 tbsp"), p("Asin", "1 tsp")],
  ),

  recipe(
    "chicken-afritada",
    "Chicken Afritada",
    ings(
      ["Chicken", "Chicken Leg Quarter", 0.5, "kg", "1/2 kg"],
      ["Patatas", "White Potato", 0.3, "kg", "1-2 pcs"],
      ["Carrots", "Carrots", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Bell pepper", "Bell Pepper (Red)", 0.125, "kg", "1 pc", true],
      ["Tomato sauce", null, 1, "pcs", "1 pack"],
    ),
    [
      "Igisa ang sibuyas at bawang sa mantika. Isunod ang manok at lutuin hanggang bahagyang magkulay ang labas.",
      "Ihalo ang tomato sauce, kaunting tubig, laurel at patis. Takpan at pakuluan sa mahinang apoy hanggang halos luto na ang manok.",
      "Idagdag ang patatas at karot na magkakasinglaki ang hiwa. Ituloy hanggang malambot ang mga ito at lutong-luto ang manok (74°C sa pinakamakapal na bahagi kung may thermometer).",
      "Idagdag ang green peas at, kung napili, ang hiniwang bell pepper. Pakuluan pa nang ilang minuto at timplahan ng paminta.",
    ],
    [
      p("Tubig", "1 cup"),
      p("Laurel", "2 pcs"),
      p("Patis", "1 tbsp"),
      p("Paminta", "1/2 tsp"),
      p("Mantika", "2 tbsp"),
      p("Green peas", "1/2 cup"),
    ],
  ),

  recipe(
    "pork-menudo",
    "Pork Menudo",
    ings(
      ["Pork", "Pork Picnic Shoulder (Kasim)", 0.5, "kg", "1/2 kg"],
      ["Patatas", "White Potato", 0.3, "kg", "1-2 pcs"],
      ["Carrots", "Carrots", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Atay ng baboy", null, 0.25, "kg", "1/4 kg", true, 280],
      ["Bell pepper", "Bell Pepper (Red)", 0.125, "kg", "1 pc", true],
      ["Tomato sauce", null, 1, "pcs", "1 pack"],
      ["Hotdog", null, 2, "pcs", "2 pcs", true, 10],
    ),
    [
      "Hiwain nang maliliit ang baboy, patatas at karot. Igisa ang sibuyas at bawang sa mantika, saka isama ang baboy hanggang bahagyang magkulay.",
      "Ihalo ang tomato sauce, kaunting tubig, toyo, katas ng kalamansi at laurel. Takpan at pakuluan sa mahinang apoy hanggang madaling matusok ang baboy.",
      "Idagdag ang patatas at karot. Kung may hotdog, isabay ito nang hiniwa. Lutuin hanggang halos malambot ang mga gulay at mainit pati ang gitna ng hotdog.",
      "Kung may atay ng baboy, hiwain nang maliliit at idagdag kapag halos luto na ang gulay. Ituloy hanggang malambot ang gulay at lutong-luto ang atay (71°C sa gitna kung may thermometer).",
      "Ihalo ang pasas at, kung napili, ang hiniwang bell pepper. Pakuluan pa nang sandali at timplahan ng asin at paminta.",
    ],
    [
      p("Laurel", "2 pcs"),
      p("Toyo", "2 tbsp"),
      p("Kalamansi", "3 pcs"),
      p("Tubig", "1 cup"),
      p("Mantika", "2 tbsp"),
      p("Asin", "1/2 tsp"),
      p("Paminta", "1/2 tsp"),
      p("Raisins", "2 tbsp"),
    ],
  ),

  recipe(
    "ginataang-kalabasa",
    "Ginataang Kalabasa",
    ings(
      ["Kalabasa", "Squash", 0.5, "kg", "1/2 kg"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Luya", "Ginger", 0.04, "kg", "1 piraso"],
      ["Sitaw", "Pole Sitao", 0.125, "kg", "5-8 pcs", true],
      ["Pork", "Pork Picnic Shoulder (Kasim)", 0.25, "kg", "1/4 kg", true],
      ["Siling haba", "Chilli (Green)", 0.02, "kg", "1-2 pcs", true],
      ["Gata", null, 1, "pcs", "1 pack"],
    ),
    [
      "Igisa ang sibuyas, bawang at luya sa mantika. Kung may baboy, hiwain nang manipis at isama sa gisa hanggang bahagyang magkulay.",
      "Ibuhos ang gata, kaunting tubig at patis. Hinaan ang apoy para banayad ang pagkulo. Kung may baboy, palambutin muna ito bago idagdag ang kalabasa.",
      "Ilagay ang binalatan at hiniwang kalabasa. Kapag medyo malambot na, isunod ang sitaw o siling haba kung napili ang mga ito.",
      "Lutuin hanggang madaling matusok ang kalabasa at kumapal nang kaunti ang gata. Timplahan ng paminta.",
    ],
    [
      p("Patis", "1 tbsp"),
      p("Mantika", "1 tbsp"),
      p("Tubig", "1/2 cup"),
      p("Paminta", "1/4 tsp"),
    ],
  ),

  recipe(
    "tortang-talong",
    "Tortang Talong",
    ings(
      ["Talong", "Eggplant", 0.4, "kg", "2-3 pcs"],
      ["Itlog", "Chicken Egg (White Medium)", 3, "pcs", "3 pcs"],
      ["Sibuyas", "Red Onion", 0.065, "kg", "1 pc", true],
      ["Bawang", "Garlic", 0.015, "kg", "2-3 cloves", true],
      ["Ground Pork", "Pork Picnic Shoulder (Kasim)", 0.25, "kg", "1/4 kg", true],
    ),
    [
      "Pakuluan ang buong talong hanggang malambot. Patuluin, hayaang lumamig nang kaunti at balatan habang nakakabit pa ang tangkay.",
      "Kung may sibuyas o bawang, igisa muna sa kaunting mantika. Kung may giniling na baboy, isama at paghiwa-hiwalayin habang niluluto hanggang luto sa gitna (71°C kung may thermometer). Itabi ang ginisa.",
      "Batihin ang itlog na may asin at paminta. Pisain ang bawat talong gamit ang tinidor, saka isawsaw sa itlog.",
      "Iprito ang talong sa manipis na patong ng mantika. Kung may ginisang sahog, ikalat ito sa ibabaw at lagyan ng kaunti pang binating itlog.",
      "Baligtarin kapag buo na ang ilalim. Lutuin ang kabilang panig hanggang kulay ginto at wala nang likidong itlog.",
    ],
    [p("Mantika", "4 tbsp"), p("Asin", "1/2 tsp"), p("Paminta", "1/4 tsp")],
  ),

  recipe(
    "pinakbet",
    "Pinakbet",
    ings(
      ["Kalabasa", "Squash", 0.25, "kg", "1/4 kg"],
      ["Sitaw", "Pole Sitao", 0.125, "kg", "5-8 pcs"],
      ["Talong", "Eggplant", 0.275, "kg", "1-2 pcs"],
      ["Kamatis", "Tomato", 0.2, "kg", "2 pcs"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Okra", null, 1, "tali", "1 tali", true, 15],
      ["Ampalaya", "Ampalaya", 0.2, "kg", "1 pc", true],
      ["Pork", "Pork Picnic Shoulder (Kasim)", 0.25, "kg", "1/4 kg", true],
      ["Bagoong alamang", null, 0.5, "pcs", "1/2 pack", false, 25],
    ),
    [
      "Igisa ang sibuyas, bawang at kamatis sa mantika hanggang lumambot ang kamatis.",
      "Kung may baboy, hiwain nang manipis at isama sa gisa. Igisa sandali ang bagoong alamang, saka buhusan ng kaunting tubig. Pakuluan sa mahinang apoy hanggang lumambot ang baboy, kung kasama.",
      "Unahin ang kalabasa. Kapag medyo malambot na, isunod ang sitaw at talong, pati ang okra o ampalaya kung napili.",
      "Takpan at pakuluan hanggang malambot ang gulay at buo pa ang mga hiwa. Tikman bago dagdagan ng asin at paminta.",
    ],
    [
      p("Tubig", "1 cup"),
      p("Mantika", "1 tbsp"),
      p("Asin", "1/2 tsp"),
      p("Paminta", "1/4 tsp"),
    ],
  ),

  recipe(
    "giniling-na-baboy",
    "Pork Giniling",
    ings(
      ["Ground Pork", "Pork Picnic Shoulder (Kasim)", 0.5, "kg", "1/2 kg"],
      ["Patatas", "White Potato", 0.175, "kg", "1 pc"],
      ["Carrots", "Carrots", 0.1, "kg", "1 pc"],
      ["Bell pepper", "Bell Pepper (Red)", 0.125, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Tomato sauce", null, 1, "pcs", "1 pack"],
    ),
    [
      "Igisa ang sibuyas at bawang sa kaunting mantika. Idagdag ang giniling na baboy at paghiwa-hiwalayin gamit ang sandok habang niluluto.",
      "Ihalo ang tomato sauce, toyo at kaunting tubig. Pakuluan, saka hinaan ang apoy.",
      "Idagdag ang patatas at karot na maliliit ang hiwa. Lutuin hanggang madaling matusok ang mga ito at lutong-luto ang giniling (71°C kung may thermometer).",
      "Isunod ang bell pepper, green peas at pasas sa huling ilang minuto. Tikman at timplahan ng asin at paminta.",
    ],
    [
      p("Toyo", "2 tbsp"),
      p("Tubig", "1/2 cup"),
      p("Mantika", "2 tbsp"),
      p("Asin", "1/2 tsp"),
      p("Paminta", "1/4 tsp"),
      p("Green peas", "1/2 cup"),
      p("Raisins", "2 tbsp"),
    ],
  ),

  recipe(
    "ginisang-sayote",
    "Ginisang Sayote",
    ings(
      ["Sayote", "Chayote", 0.5, "kg", "2 pcs"],
      ["Pork", "Pork Picnic Shoulder (Kasim)", 0.25, "kg", "1/4 kg"],
      ["Kamatis", "Tomato", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
    ),
    [
      "Balatan ang sayote, alisin ang buto at hiwain nang manipis. Hiwain din nang manipis ang baboy.",
      "Igisa ang sibuyas at bawang sa mantika. Idagdag ang kamatis at palambutin bago isama ang baboy.",
      "Haluin hanggang bahagyang magkulay ang baboy. Lagyan ng patis at kaunting tubig, takpan at pakuluan sa mahinang apoy hanggang lumambot ang karne.",
      "Idagdag ang sayote at lutuin nang nakatakip hanggang madaling matusok pero buo pa ang hiwa. Timplahan ng paminta.",
    ],
    [p("Patis", "1 tbsp"), p("Tubig", "1/2 cup"), p("Mantika", "1 tbsp"), p("Paminta", "1/4 tsp")],
  ),

  recipe(
    "pritong-tilapia",
    "Fried Tilapia",
    ings(
      ["Tilapia", "Tilapia", 0.75, "kg", "3/4 kg"],
      ["Kalamansi", "Calamansi", 0.025, "kg", "2-3 pcs", true],
    ),
    [
      "Ipalinis ang tilapia sa palengke o alisin ang kaliskis at lamang-loob sa bahay. Punasan hanggang tuyo at hiwaan nang mababaw ang magkabilang gilid. Kuskusan ng asin at paminta.",
      "Painitin ang mantika sa katamtamang apoy sa kawaling kasya ang isda. Ilapag ang tilapia nang dahan-dahan at iprito hanggang kulay ginto at madaling kumalas ang ilalim.",
      "Baligtarin nang maingat. Iprito hanggang maputi ang laman sa pinakamakapal na parte at madali itong matuklap sa tinidor (63°C sa loob kung may thermometer).",
      "Hanguin at patuluin ang mantika. Kung may kalamansi, pigaan bago ihain.",
    ],
    [p("Mantika", "1 cup"), p("Asin", "1 tsp"), p("Paminta", "1/2 tsp")],
  ),

  recipe(
    "ginisang-repolyo-at-manok",
    "Ginisang Repolyo at Manok",
    ings(
      ["Repolyo", "Cabbage", 0.5, "kg", "1/2 head"],
      ["Chicken Breast", "Chicken Breast", 0.5, "kg", "1/2 kg"],
      ["Carrots", "Carrots", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
    ),
    [
      "Hiwain nang manipis ang manok at karot. Hiwain nang pahaba ang repolyo.",
      "Igisa ang sibuyas at bawang sa mantika. Idagdag ang manok at haluin hanggang bahagyang magkulay ang mga hiwa.",
      "Ilagay ang karot, patis at kaunting tubig. Takpan at pakuluan nang marahan hanggang umabot sa 74°C ang pinakamakapal na hiwa ng manok.",
      "Ihalo ang repolyo at paminta. Lutuin nang 2–3 minuto para bahagyang malutong pa ang repolyo.",
    ],
    [p("Patis", "1 tbsp"), p("Tubig", "1/4 cup"), p("Mantika", "1 tbsp"), p("Paminta", "1/4 tsp")],
  ),

  recipe(
    "sopas",
    "Sopas",
    ings(
      ["Chicken Breast", "Chicken Breast", 0.25, "kg", "1/4 kg"],
      ["Repolyo", "Cabbage", 0.25, "kg", "1/4 head"],
      ["Carrots", "Carrots", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Hotdog", null, 2, "pcs", "2 pcs", true, 10],
      ["Elbow macaroni", null, 1, "pcs", "1 pack"],
      ["Evaporated milk", null, 1, "pcs", "1 can"],
    ),
    [
      "Pakuluan ang manok sa tubig hanggang umabot sa 74°C ang gitna. Hanguin, palamigin nang bahagya at himayin. Itabi ang pinagpakuluan.",
      "Painitin ang margarine sa kaldero. Igisa ang sibuyas, bawang, karot at kintsay. Kung pinili ang hotdog, hiwain at isabay sa gisa hanggang mainit ang loob.",
      "Ibuhos ang pinagpakuluan at pakuluin. Idagdag ang macaroni at haluin paminsan-minsan. Sundin ang oras sa pakete.",
      "Ibalik ang manok at ilagay ang hiniwang repolyo sa huling 2–3 minuto ng pagluto ng macaroni.",
      "Kapag malambot na ang macaroni, ibuhos ang evaporated milk. Painitin sa mahinang apoy at timplahan ng patis at paminta. Dagdagan ng tubig kung masyadong malapot.",
    ],
    [
      p("Tubig", "6 cups"),
      p("Margarine", "1 tbsp"),
      p("Patis", "1 tbsp"),
      p("Paminta", "1/2 tsp"),
      p("Kintsay", "1 stalk"),
    ],
  ),

  recipe(
    "ginisang-ampalaya",
    "Ginisang Ampalaya",
    ings(
      ["Ampalaya", "Ampalaya", 0.4, "kg", "1-2 pcs"],
      ["Itlog", "Chicken Egg (White Medium)", 3, "pcs", "3 pcs"],
      ["Kamatis", "Tomato", 0.14, "kg", "1-2 pcs"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Ground Pork", "Pork Picnic Shoulder (Kasim)", 0.25, "kg", "1/4 kg", true],
    ),
    [
      "Hatiin ang ampalaya, kayurin ang buto at puting gitna, saka hiwain nang manipis. Para bawasan ang pait, ibabad sa tubig na may asin nang 10 minuto, banlawan at patuluin.",
      "Igisa ang sibuyas, bawang at kamatis sa mantika hanggang lumambot ang kamatis.",
      "Kung pinili ang giniling na baboy, idagdag at durugin sa kawali. Lutuin hanggang umabot sa 71°C ang karne.",
      "Ihalo ang ampalaya, patis at paminta. Igisa nang 3–5 minuto hanggang bahagyang lumambot ang ampalaya.",
      "Ibuhos ang binating itlog. Haluin nang marahan hanggang tuluyang mamuo at maluto ang itlog.",
    ],
    [p("Patis", "1 tbsp"), p("Mantika", "1 tbsp"), p("Paminta", "1/4 tsp"), p("Asin", "1 tsp")],
  ),

  recipe(
    "chicken-caldereta",
    "Chicken Caldereta",
    ings(
      ["Chicken", "Chicken Leg Quarter", 0.5, "kg", "1/2 kg"],
      ["Patatas", "White Potato", 0.3, "kg", "1-2 pcs"],
      ["Carrots", "Carrots", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Bell pepper", "Bell Pepper (Red)", 0.125, "kg", "1 pc", true],
      ["Tomato sauce", null, 1, "pcs", "1 pack"],
      ["Liver spread", null, 1, "pcs", "1 can"],
      ["Grated cheese", null, 1, "pcs", "1 pack", true],
    ),
    [
      "Igisa ang sibuyas at bawang sa mantika. Idagdag ang manok at baliktarin para bahagyang magkulay sa magkabilang gilid.",
      "Ibuhos ang tomato sauce, tubig at patis. Takpan at pakuluan sa mahinang apoy nang mga 15 minuto.",
      "Ihalo ang liver spread, patatas at karot. Ituloy ang pagluto hanggang malambot ang gulay at umabot sa 74°C ang pinakamakapal na laman ng manok. Sukatin sa laman na malayo sa buto.",
      "Timplahan ng paminta at dagdagan ng siling labuyo ayon sa gustong anghang. Kung pinili ang hiniwang bell pepper, isama sa huling 2 minuto.",
      "Kung pinili ang keso, ihalo ito sa mainit na sarsa hanggang matunaw.",
    ],
    [
      p("Siling labuyo", "2 pcs"),
      p("Tubig", "1 cup"),
      p("Mantika", "2 tbsp"),
      p("Patis", "1 tbsp"),
      p("Paminta", "1/2 tsp"),
    ],
  ),

  recipe(
    "beef-nilaga",
    "Beef Nilaga",
    ings(
      ["Beef", "Beef Brisket", 0.5, "kg", "1/2 kg"],
      ["Repolyo", "Cabbage", 0.25, "kg", "1/4 head"],
      ["Patatas", "White Potato", 0.3, "kg", "1-2 pcs"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Pechay", "Native Pechay", 0.2, "kg", "1 tali", true],
      ["Mais", null, 1, "pcs", "1 pc", true, 25],
    ),
    [
      "Hiwain ang baka sa malalaking piraso. Ilagay sa kalderong may tubig, pakuluan at sandukin ang bumubulang latak.",
      "Ilagay ang sibuyas, bawang at pamintang buo. Takpan at pakuluan sa mahinang apoy hanggang madaling tusukin ng tinidor ang baka. Dagdagan ng tubig kung kumokonti ang sabaw.",
      "Idagdag ang patatas at, kung pinili, ang hiniwang mais. Pakuluan hanggang malambot ang patatas. Timplahan ng patis at asin paunti-unti.",
      "Ilagay ang repolyo at, kung napili, ang pechay. Lutuin nang 1–3 minuto hanggang lumambot ang mga dahon.",
    ],
    [p("Tubig", "6 cups"), p("Pamintang buo", "1 tbsp"), p("Patis", "2 tbsp"), p("Asin", "1 tsp")],
  ),

  recipe(
    "ginataang-sitaw-at-kalabasa",
    "Ginataang Sitaw at Kalabasa",
    ings(
      ["Kalabasa", "Squash", 0.5, "kg", "1/2 kg"],
      ["Sitaw", "Pole Sitao", 0.125, "kg", "5-8 pcs"],
      ["Pork", "Pork Picnic Shoulder (Kasim)", 0.25, "kg", "1/4 kg"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Luya", "Ginger", 0.04, "kg", "1 piraso", true],
      ["Siling haba", "Chilli (Green)", 0.02, "kg", "1-2 pcs", true],
      ["Gata", null, 1, "pcs", "1 pack"],
    ),
    [
      "Igisa ang sibuyas at bawang sa mantika. Kung pinili ang luya, hiwain ito at isabay sa gisa.",
      "Idagdag ang manipis na hiwa ng baboy at ang patis. Lagyan ng tubig, takpan at pakuluan nang mahina hanggang lumambot ang baboy. Dagdagan ng kaunting tubig kung natutuyo.",
      "Ibuhos ang gata at ilagay ang kalabasang hiniwa sa maliliit na piraso. Pakuluan nang marahan hanggang magsimulang lumambot ang kalabasa.",
      "Ilagay ang sitaw at paminta. Kung pinili ang siling haba, isabay ito. Lutuin hanggang lumambot ang sitaw at madaling tusukin ang kalabasa.",
    ],
    [
      p("Patis", "1 tbsp"),
      p("Mantika", "1 tbsp"),
      p("Tubig", "1/2 cup"),
      p("Paminta", "1/4 tsp"),
    ],
  ),

  recipe(
    "ginisang-pechay-at-baboy",
    "Ginisang Pechay at Baboy",
    ings(
      ["Pechay", "Native Pechay", 0.325, "kg", "1-2 tali"],
      ["Pork", "Pork Picnic Shoulder (Kasim)", 0.25, "kg", "1/4 kg"],
      ["Kamatis", "Tomato", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
    ),
    [
      "Hugasan ang pechay at paghiwalayin ang tangkay at dahon. Hiwain nang manipis ang baboy.",
      "Igisa ang sibuyas, bawang at kamatis sa mantika. Kapag malambot na ang kamatis, idagdag ang baboy at haluin hanggang bahagyang magkulay.",
      "Ibuhos ang patis, paminta at kaunting tubig. Takpan at pakuluan sa mahinang apoy hanggang lumambot ang baboy. Dagdagan ng tubig kung natutuyo.",
      "Ihalo ang tangkay ng pechay. Pagkaraan ng 1–2 minuto, idagdag ang dahon at lutuin hanggang malanta.",
    ],
    [p("Patis", "1 tbsp"), p("Tubig", "1/4 cup"), p("Mantika", "1 tbsp"), p("Paminta", "1/4 tsp")],
  ),

  recipe(
    "ginisang-sayote-at-manok",
    "Ginisang Sayote at Manok",
    ings(
      ["Chicken", "Chicken Leg Quarter", 0.5, "kg", "1/2 kg"],
      ["Sayote", "Chayote", 0.5, "kg", "2 pcs"],
      ["Kamatis", "Tomato", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Luya", "Ginger", 0.04, "kg", "1 piraso", true],
    ),
    [
      "Balatan ang sayote, alisin ang buto at hiwain nang pantay. Gamitin ang manok na hiniwa sa mga pirasong pang-ulam.",
      "Igisa ang sibuyas, bawang at kamatis sa mantika hanggang lumambot ang kamatis. Isabay ang hiniwang luya kung pinili.",
      "Idagdag ang manok at haluin hanggang bahagyang magkulay. Lagyan ng patis, paminta at tubig. Takpan at pakuluan sa mahinang apoy nang mga 15 minuto.",
      "Idagdag ang sayote at ituloy ang pagluto hanggang madaling tusukin ang gulay at umabot sa 74°C ang pinakamakapal na laman ng manok. Sukatin sa laman na malayo sa buto.",
    ],
    [p("Patis", "1 tbsp"), p("Tubig", "1/2 cup"), p("Mantika", "1 tbsp"), p("Paminta", "1/4 tsp")],
  ),

  recipe(
    "ginisang-sayote-at-baboy",
    "Ginisang Sayote at Baboy",
    ings(
      ["Pork", "Pork Picnic Shoulder (Kasim)", 0.5, "kg", "1/2 kg"],
      ["Sayote", "Chayote", 0.5, "kg", "2 pcs"],
      ["Kamatis", "Tomato", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
    ),
    [
      "Balatan ang sayote, alisin ang buto at hiwain nang pantay. Hiwain nang manipis ang kasim.",
      "Igisa ang sibuyas, bawang at kamatis sa mantika. Kapag malambot na ang kamatis, idagdag ang baboy at haluin hanggang bahagyang magkulay.",
      "Lagyan ng patis, paminta at tubig. Takpan at pakuluan sa mahinang apoy hanggang lumambot ang baboy. Dagdagan ng kaunting tubig kung natutuyo.",
      "Idagdag ang sayote at lutuin nang 5–8 minuto hanggang madaling tusukin ang gulay at buo pa ang hiwa.",
    ],
    [p("Patis", "1 tbsp"), p("Tubig", "1/2 cup"), p("Mantika", "1 tbsp"), p("Paminta", "1/4 tsp")],
  ),

  recipe(
    "pritong-manok",
    "Fried Chicken",
    ings(
      ["Chicken", "Chicken Leg Quarter", 0.5, "kg", "1/2 kg"],
      ["Kalamansi", "Calamansi", 0.04, "kg", "3-5 pcs", true],
      ["Itlog", "Chicken Egg (White Medium)", 1, "pcs", "1 pc", true],
    ),
    [
      "Gamitin ang manok na hiniwa sa mga pirasong pang-ulam. Ibabad sa toyo at paminta sa refrigerator nang 30 minuto. Kung pinili ang kalamansi, pigain sa timpla.",
      "Patuluin ang manok at itapon ang pinagbabaran. Paghaluin ang harina at kaunting asin. Kung pinili ang itlog, batihin at isawsaw muna rito ang manok. Balutin sa harina at ipagpag ang sobra.",
      "Painitin ang mantika sa malalim na kawali sa katamtamang apoy. Iprito ang manok nang ilang piraso bawat salang. Baligtarin kapag malutong at kulay ginto na ang ilalim.",
      "Hanguin kapag umabot sa 74°C ang pinakamakapal na laman, malayo sa buto. Patuluin sa salaan.",
    ],
    [
      p("Toyo", "3 tbsp"),
      p("Paminta", "1/2 tsp"),
      p("Asin", "1/2 tsp"),
      p("Flour", "1/2 cup"),
      p("Mantika", "2 cups"),
    ],
  ),

  recipe(
    "beef-broccoli",
    "Beef Broccoli",
    ings(
      ["Beef", "Beef Brisket", 0.5, "kg", "1/2 kg"],
      ["Broccoli", "Broccoli", 0.4, "kg", "1 head"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Carrots", "Carrots", 0.1, "kg", "1 pc", true],
    ),
    [
      "Hiwain nang manipis ang baka nang pahalang sa hibla. Pakuluan sa mahinang apoy sa sapat na tubig hanggang madaling tusukin ng tinidor. Hanguin at magtabi ng kaunting pinagpakuluan.",
      "Tunawin ang cornstarch sa kaunting malamig na tubig. Ihalo sa itinabing sabaw kasama ng toyo, oyster sauce, asukal at paminta.",
      "Igisa ang sibuyas at bawang sa mantika. Kung pinili ang karot, hiwain nang manipis at igisa nang 1 minuto. Idagdag ang broccoli at haluin nang mga 2 minuto.",
      "Ibalik ang baka at ibuhos ang sarsa. Haluin habang kumukulo hanggang kumapal ang sarsa at bahagyang malutong pa ang broccoli. Tikman bago dagdagan ng asin.",
    ],
    [
      p("Oyster sauce", "3 tbsp"),
      p("Toyo", "2 tbsp"),
      p("Cornstarch", "1 tsp"),
      p("Tubig", "1/2 cup"),
      p("Mantika", "2 tbsp"),
      p("Paminta", "1/4 tsp"),
      p("Asin", "1/2 tsp"),
      p("Asukal", "1 tsp"),
    ],
  ),

  recipe(
    "ginisang-upo",
    "Ginisang Upo",
    ings(
      ["Upo", null, 1, "pcs", "1 pc", false, 80],
      ["Kamatis", "Tomato", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Pork", "Pork Picnic Shoulder (Kasim)", 0.25, "kg", "1/4 kg", true],
    ),
    [
      "Balatan ang upo at hiwain sa maliliit na piraso. Kung malaki at matigas ang mga buto, alisin ang mga ito.",
      "Igisa ang sibuyas, bawang at kamatis sa mantika hanggang malambot ang kamatis.",
      "Kung pinili ang baboy, hiwain ito nang manipis at idagdag sa gisa. Lagyan ng kaunting tubig at pakuluan sa mahinang apoy hanggang lumambot ang karne.",
      "Idagdag ang upo, patis at paminta. Takpan at lutuin hanggang bahagyang luminaw at madaling tusukin ang upo. Dagdagan ng kaunting tubig kung natutuyo ang kawali.",
    ],
    [p("Patis", "1 tbsp"), p("Tubig", "1/2 cup"), p("Mantika", "1 tbsp"), p("Paminta", "1/4 tsp")],
  ),

  recipe(
    "ginataang-tilapia",
    "Ginataang Tilapia",
    ings(
      ["Tilapia", "Tilapia", 0.625, "kg", "2-3 pcs"],
      ["Pechay", "Native Pechay", 0.2, "kg", "1 tali"],
      ["Luya", "Ginger", 0.04, "kg", "1 piraso"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Siling haba", "Chilli (Green)", 0.02, "kg", "1-2 pcs", true],
      ["Gata", null, 1, "pcs", "1 pack"],
    ),
    [
      "Ipalinis at ipakaliskis ang tilapia. Ilatag ang hiniwang sibuyas, bawang at luya sa kawali, saka ipatong ang isda.",
      "Ibuhos ang suka at tubig, saka timplahan ng asin at paminta. Takpan at pakuluan sa mahinang apoy nang mga 5 minuto.",
      "Ibuhos ang gata at idagdag ang siling haba kung pinili. Pakuluan nang marahan at sandukan ng gata ang ibabaw ng isda paminsan-minsan.",
      "Idagdag ang pechay sa huling ilang minuto at lutuin hanggang lumambot ang gulay. Luto na ang isda kapag umabot sa 63°C ang laman o maputi na ang gitna at madali itong matuklap sa tinidor.",
    ],
    [
      p("Suka", "2 tbsp"),
      p("Tubig", "1/2 cup"),
      p("Asin", "1 tsp"),
      p("Paminta", "1/4 tsp"),
    ],
  ),

  recipe(
    "pritong-bangus",
    "Fried Bangus",
    ings(
      ["Bangus", "Bangus", 0.75, "kg", "3/4 kg"],
      ["Kalamansi", "Calamansi", 0.04, "kg", "3-5 pcs", true],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo", true],
    ),
    [
      "Ipalinis at ipabuka ang bangus nang pahaba. Kung malaki, hatiin para magkasya sa kawali.",
      "Timplahan ng toyo, paminta at kaunting asin. Ibabad sa ref nang 15–30 minuto. Itapon ang pinagbabaran at punasan ang isda hanggang tuyong-tuyo ang ibabaw bago iprito.",
      "Painitin ang mantika sa katamtamang apoy. Ilagay ang bangus na nakababa muna ang laman. Baligtarin kapag malutong at kulay ginto na ang ilalim.",
      "Hanguin kapag umabot sa 63°C ang laman o kapag maputi na ang gitna at madaling matuklap sa tinidor. Patuluin sa salaan.",
      "Kung pinili ang bawang, tadtarin, iprito sandali sa natirang mantika at ibudbod. Pigaan ng kalamansi kung pinili.",
    ],
    [p("Toyo", "3 tbsp"), p("Paminta", "1/2 tsp"), p("Asin", "1/2 tsp"), p("Mantika", "1 cup")],
  ),

  recipe(
    "sarciadong-tilapia",
    "Sarciadong Tilapia",
    ings(
      ["Tilapia", "Tilapia", 0.625, "kg", "2-3 pcs"],
      ["Kamatis", "Tomato", 0.225, "kg", "2-3 pcs"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Itlog", "Chicken Egg (White Medium)", 2, "pcs", "1-2 pcs"],
    ),
    [
      "Patuyuin ang nilinis na tilapia at budburan ng asin. Iprito ang dalawang panig sa katamtamang apoy hanggang malutong ang balat at umabot sa 63°C ang laman. Hanguin at patuluin.",
      "Magtira ng mga dalawang kutsaritang mantika sa kawali para sa bawat dalawang serving. Igisa ang sibuyas, bawang at kamatis hanggang madaling durugin ang kamatis gamit ang sandok.",
      "Lagyan ng tubig, patis at paminta. Pakuluan nang marahan, saka ibuhos ang binating itlog. Haluin hanggang tuluyang mamuo at maluto ang itlog.",
      "Ibalik ang tilapia at sandukan ng sarsa. Painitin nang 1–2 minuto bago ihain.",
    ],
    [
      p("Tubig", "1/2 cup"),
      p("Mantika", "1/2 cup"),
      p("Patis", "1 tbsp"),
      p("Paminta", "1/4 tsp"),
      p("Asin", "1/2 tsp"),
    ],
  ),

  recipe(
    "pritong-galunggong",
    "Fried Galunggong",
    ings(
      ["Galunggong", "Galunggong", 0.5, "kg", "1/2 kg"],
      ["Kalamansi", "Calamansi", 0.025, "kg", "2-3 pcs", true],
      ["Bawang", "Garlic", 0.025, "kg", "3-4 cloves", true],
    ),
    [
      "Ipalinis ang galunggong at patuyuin ang balat. Budburan ng asin at paminta.",
      "Painitin ang mantika sa katamtamang apoy. Iprito nang ilang piraso bawat salang para maluwag ang kawali.",
      "Baligtarin kapag malutong na ang ilalim. Hanguin kapag malutong na ang dalawang panig at umabot sa 63°C ang laman, o kapag maputi na ito at madaling matuklap sa tinidor.",
      "Patuluin sa salaan. Kung pinili ang bawang, tadtarin, iprito sandali sa natirang mantika at ibudbod. Ihain na may kalamansi kung pinili.",
    ],
    [p("Asin", "1 tsp"), p("Paminta", "1/2 tsp"), p("Mantika", "1 cup")],
  ),

  recipe(
    "sarciadong-galunggong",
    "Sarciadong Galunggong",
    ings(
      ["Galunggong", "Galunggong", 0.5, "kg", "1/2 kg"],
      ["Kamatis", "Tomato", 0.225, "kg", "2-3 pcs"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Itlog", "Chicken Egg (White Medium)", 2, "pcs", "1-2 pcs"],
    ),
    [
      "Patuyuin ang nilinis na galunggong at budburan ng kaunting asin. Iprito sa katamtamang init. Baligtarin kapag madaling maangat at hanguin kapag madaling matuklap sa tinidor ang laman.",
      "Magtira ng mga dalawang kutsaritang mantika sa kawali para sa bawat dalawang serving. Igisa ang bawang, sibuyas at tinadtad na kamatis. Durugin ang kamatis kapag malambot na.",
      "Dagdagan ng kaunting tubig, patis at paminta. Pagkulo, ibuhos nang manipis ang binating itlog at hayaang mamuo bago dahan-dahang haluin.",
      "Ibalik ang galunggong at sandukan ng sarsa. Hanguin kapag mainit na ang isda at luto na ang itlog.",
    ],
    [
      p("Tubig", "1/2 cup"),
      p("Mantika", "1/2 cup"),
      p("Patis", "1 tbsp"),
      p("Paminta", "1/4 tsp"),
      p("Asin", "1/2 tsp"),
    ],
  ),

  recipe(
    "pritong-tamban",
    "Fried Tamban",
    ings(
      ["Tamban", "Sardines (Tamban)", 0.5, "kg", "1/2 kg"],
      ["Kalamansi", "Calamansi", 0.025, "kg", "2-3 pcs", true],
      ["Bawang", "Garlic", 0.025, "kg", "3-4 cloves", true],
    ),
    [
      "Alisin ang kaliskis at laman-loob ng tamban kung hindi pa ito nalinis sa palengke. Patuyuin at budburan ng kaunting asin at paminta.",
      "Painitin ang mantika sa katamtamang apoy. Ilatag ang isda sa iisang patong. Magprito nang dalawang salang kung masikip ang kawali.",
      "Baligtarin kapag madaling maangat ang balat. Sa maliliit na tamban, simulang silipin pagkalipas ng 2–3 minuto bawat panig. Hanguin kapag malutong ang balat at madaling matuklap ang laman sa may tinik.",
      "Patuluin. Kung may piniling bawang, iprito ang manipis na hiwa bilang pang-ibabaw. Ihain ang kalamansi sa tabi kung kasama sa listahan.",
    ],
    [p("Asin", "1 tsp"), p("Paminta", "1/2 tsp"), p("Mantika", "1 cup")],
  ),

  recipe(
    "tortang-giniling",
    "Tortang Giniling",
    ings(
      ["Ground Pork", "Pork Picnic Shoulder (Kasim)", 0.25, "kg", "1/4 kg"],
      ["Itlog", "Chicken Egg (White Medium)", 3, "pcs", "3 pcs"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Patatas", "White Potato", 0.175, "kg", "1 pc", true],
      ["Carrots", "Carrots", 0.1, "kg", "1 pc", true],
    ),
    [
      "Igisa ang sibuyas at bawang sa isang kutsaritang mantika para sa bawat dalawang serving. Kung may patatas o karot sa listahan, tadtarin nang maliit at isabay sa gisa.",
      "Ilagay ang giniling na baboy, asin at paminta. Durugin ang mga buo habang hinahalo. Lutuin hanggang matuyo ang katas, malambot ang gulay at umabot sa 71°C ang karne. Hanguin at palamigin sandali.",
      "Batihin ang mga itlog at ihalo ang giniling. Magdagdag ng kaunting mantika sa parehong kawali at ilagay ang timpla nang tig-isang maliit na sandok.",
      "Patagin nang bahagya. Baligtarin kapag buo na ang ilalim, saka lutuin ang kabilang panig hanggang wala nang basang itlog sa gitna.",
    ],
    [p("Mantika", "4 tbsp"), p("Asin", "1 tsp"), p("Paminta", "1/2 tsp")],
  ),

  recipe(
    "pritong-pork-chop",
    "Fried Pork Chop",
    ings(
      ["Pork Chop", "Pork Chop", 0.5, "kg", "1/2 kg"],
      ["Kalamansi", "Calamansi", 0.04, "kg", "3-5 pcs", true],
      ["Bawang", "Garlic", 0.035, "kg", "4-6 cloves", true],
      ["Itlog", "Chicken Egg (White Medium)", 1, "pcs", "1 pc", true],
    ),
    [
      "Patuyuin ang pork chop. Pahiran ng kaunting toyo at paminta. Kung pinili ang bawang o kalamansi, isama sa timpla at ilagay sa ref habang inihahanda ang panapal.",
      "Patuluin ang karne. Kung may itlog, isawsaw muna sa binating itlog. Lagyan ng kurot ng asin ang breadcrumbs at idiin dito ang magkabilang panig ng chop.",
      "Painitin ang manipis na patong ng mantika sa katamtamang apoy. Iprito hanggang ginintuang kayumanggi ang ilalim, saka baligtarin. Hinaan kung mabilis umitim ang panapal.",
      "Hanguin kapag 63°C na ang gitna ng karne, malayo sa buto. Ipahinga nang 3 minuto bago hiwain.",
    ],
    [
      p("Toyo", "3 tbsp"),
      p("Paminta", "1/2 tsp"),
      p("Asin", "1/2 tsp"),
      p("Breadcrumbs", "1/2 cup"),
      p("Mantika", "3 tbsp"),
    ],
  ),

  recipe(
    "pritong-liempo",
    "Fried Liempo",
    ings(
      ["Liempo", "Pork Belly (Liempo)", 0.5, "kg", "1/2 kg"],
      ["Bawang", "Garlic", 0.035, "kg", "4-6 cloves", true],
      ["Kalamansi", "Calamansi", 0.025, "kg", "2-3 pcs", true],
    ),
    [
      "Hiwain ang liempo nang mga 1 cm ang kapal. Pahiran ng toyo at paminta, at kurot ng asin kung kailangan. Idagdag ang dinikdik na bawang o kalamansi kung pinili.",
      "Patuluin at tapikin para matuyo ang ibabaw. Ilatag sa kawaling may manipis na pahid ng mantika. Lutuin sa katamtamang apoy para unti-unting lumabas ang sariling mantika.",
      "Baligtarin kapag kayumanggi na ang ilalim. Hanguin kapag malutong ang mga gilid at 63°C na ang gitna ng pinakamakapal na hiwa. Ipahinga nang 3 minuto bago ihain.",
    ],
    [p("Toyo", "3 tbsp"), p("Paminta", "1/2 tsp"), p("Asin", "1/2 tsp"), p("Mantika", "1 tsp")],
  ),

  recipe(
    "pritong-pakpak-ng-manok",
    "Fried Chicken Wings",
    ings(
      ["Chicken Wings", "Chicken Wing", 0.5, "kg", "1/2 kg"],
      ["Kalamansi", "Calamansi", 0.04, "kg", "3-5 pcs", true],
    ),
    [
      "Paghiwalayin ang pakpak sa kasukasuan para pantay ang luto. Ihalo sa toyo, dinikdik na bawang at paminta. Kung may kalamansi, idagdag ang katas. Takpan at ibabad sa ref nang 20 minuto.",
      "Patuluin ang mga piraso. Lagyan ng kurot ng asin ang harina, balutin nang manipis ang pakpak at ipagpag ang sobra. Itapon ang pinagbabaran at harinang nadikitan ng hilaw na manok.",
      "Painitin ang mantika sa katamtamang apoy at iprito nang ilang piraso bawat salang. Baligtarin paminsan-minsan. Simulang suriin pagkalipas ng 10 minuto. Mas matagal ang malalaking piraso.",
      "Hanguin kapag ginintuang kayumanggi at 74°C na ang karne sa pinakamakapal na bahagi, malayo sa buto. Patuluin bago ihain.",
    ],
    [
      p("Toyo", "3 tbsp"),
      p("Bawang", "4 cloves"),
      p("Paminta", "1/2 tsp"),
      p("Asin", "1/2 tsp"),
      p("Flour", "1/2 cup"),
      p("Mantika", "2 cups"),
    ],
  ),

  recipe(
    "adobong-baboy",
    "Adobong Baboy",
    ings(
      ["Pork", "Pork Picnic Shoulder (Kasim)", 0.5, "kg", "1/2 kg"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Sibuyas", "Red Onion", 0.15, "kg", "1-2 pcs"],
      ["Patatas", "White Potato", 0.3, "kg", "1-2 pcs", true],
      ["Itlog", "Chicken Egg (White Medium)", 2, "pcs", "2 pcs", true],
    ),
    [
      "Hiwain ang baboy sa magkakaparehong piraso. Igisa ang bawang at sibuyas sa kaunting mantika, saka idagdag ang baboy at hayaang bahagyang magkulay.",
      "Ilagay ang suka, laurel at pamintang buo. Pakuluin sandali, idagdag ang toyo paunti-unti at sabawan ng tubig hanggang halos matakpan ang karne.",
      "Takpan at pakuluan sa mahinang apoy hanggang madaling tusukin ang baboy, karaniwang 35–50 minuto depende sa hiwa. Kung may patatas, idagdag sa huling 12–15 minuto.",
      "Kung may kasamang itlog, ilaga hanggang matigas ang pula, balatan at idagdag sa sarsa. Alisin ang takip at pakuluin hanggang sa gusto mong lapot. Tikman bago magdagdag ng asukal o asin.",
    ],
    [
      p("Toyo", "1/2 cup"),
      p("Suka", "1/3 cup"),
      p("Tubig", "1 cup"),
      p("Laurel", "3 pcs"),
      p("Pamintang buo", "1 tsp"),
      p("Mantika", "2 tbsp"),
      p("Asin", "1/2 tsp"),
      p("Asukal", "1 tsp"),
    ],
  ),

  recipe(
    "pork-mechado",
    "Pork Mechado",
    ings(
      ["Pork", "Pork Picnic Shoulder (Kasim)", 0.5, "kg", "1/2 kg"],
      ["Patatas", "White Potato", 0.3, "kg", "1-2 pcs"],
      ["Carrots", "Carrots", 0.1, "kg", "1 pc"],
      ["Kamatis", "Tomato", 0.14, "kg", "1-2 pcs"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Bell pepper", "Bell Pepper (Red)", 0.125, "kg", "1 pc", true],
      ["Tomato sauce", null, 1, "pcs", "1 pack"],
    ),
    [
      "Hiwain ang baboy, patatas at karot sa magkakaparehong subo. Igisa ang sibuyas, bawang at kamatis sa kaunting mantika hanggang lumambot ang kamatis.",
      "Idagdag ang baboy at haluin hanggang bahagyang magkulay. Ihalo ang tomato sauce, toyo at laurel. Dagdagan ng tubig hanggang halos matakpan ang karne.",
      "Takpan at pakuluan sa mahinang apoy hanggang halos malambot na ang baboy, mga 35–45 minuto depende sa hiwa. Idagdag ang patatas at karot at lutuin pa nang 10–15 minuto, hanggang madaling tusukin.",
      "Kung may bell pepper, isabay sa huling 2 minuto. Timplahan ng paminta at patis kung kailangan.",
    ],
    [
      p("Toyo", "2 tbsp"),
      p("Tubig", "1 cup"),
      p("Laurel", "2 pcs"),
      p("Mantika", "2 tbsp"),
      p("Patis", "1 tbsp"),
      p("Paminta", "1/2 tsp"),
    ],
  ),

  recipe(
    "beef-mechado",
    "Beef Mechado",
    ings(
      ["Beef", "Beef Brisket", 0.5, "kg", "1/2 kg"],
      ["Patatas", "White Potato", 0.3, "kg", "1-2 pcs"],
      ["Carrots", "Carrots", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Bell pepper", "Bell Pepper (Red)", 0.125, "kg", "1 pc", true],
      ["Kamatis", "Tomato", 0.14, "kg", "1-2 pcs", true],
      ["Tomato sauce", null, 1, "pcs", "1 pack"],
    ),
    [
      "Hiwain ang baka nang mga 3 cm. Painitin ang kaunting mantika sa kaserola at papulahin ang mga piraso. Isunod ang sibuyas at bawang, pati ang kamatis kung pinili.",
      "Ibuhos ang tomato sauce, toyo at tubig na halos tatakip sa karne. Idagdag ang laurel at pakuluin. Takpan at hinaan ang apoy.",
      "Simulang tusukin ng tinidor pagkalipas ng isang oras. Kung matigas pa, dagdagan ng tubig kung kailangan at ituloy ang mahinang pagkulo. Kapag halos malambot na, ilagay ang patatas at karot.",
      "Lutuin pa nang 10–15 minuto hanggang malambot ang gulay at karne. Kung may bell pepper, isama sa huling 2 minuto. Tikman bago dagdagan ng patis at paminta.",
    ],
    [
      p("Toyo", "2 tbsp"),
      p("Tubig", "2 cups"),
      p("Laurel", "2 pcs"),
      p("Mantika", "2 tbsp"),
      p("Patis", "1 tbsp"),
      p("Paminta", "1/2 tsp"),
    ],
  ),

  recipe(
    "pork-caldereta",
    "Pork Caldereta",
    ings(
      ["Pork", "Pork Picnic Shoulder (Kasim)", 0.5, "kg", "1/2 kg"],
      ["Patatas", "White Potato", 0.3, "kg", "1-2 pcs"],
      ["Carrots", "Carrots", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Tomato sauce", null, 1, "pcs", "1 pack"],
      ["Liver spread", null, 1, "pcs", "1 can"],
      ["Grated cheese", null, 1, "pcs", "1 pack", true],
    ),
    [
      "Igisa ang sibuyas at bawang sa mantika. Isunod ang baboy na hiniwa sa maliliit na kubo at haluin hanggang bahagyang magkulay.",
      "Ibuhos ang tomato sauce at tubig hanggang halos matakpan ang baboy. Takpan, hinaan ang apoy at lutuin nang mga 35–45 minuto o hanggang halos malambot na.",
      "Idagdag ang patatas at karot. Pagkalipas ng mga 10–15 minuto, tusukin para tingnan kung malambot na. Tunawin ang liver spread sa isang sandok ng mainit na sarsa, saka ibalik sa kaserola.",
      "Isama ang bell pepper at siling labuyo ayon sa gustong anghang. Pakuluin pa nang 2–3 minuto at timplahan ng patis at paminta. Kung pinili ang keso, ihalo bago patayin ang apoy.",
    ],
    [
      p("Bell pepper", "1 pc"),
      p("Siling labuyo", "2 pcs"),
      p("Tubig", "1 cup"),
      p("Mantika", "2 tbsp"),
      p("Patis", "1 tbsp"),
      p("Paminta", "1/2 tsp"),
    ],
  ),

  recipe(
    "beef-caldereta",
    "Beef Caldereta",
    ings(
      ["Beef", "Beef Brisket", 0.5, "kg", "1/2 kg"],
      ["Patatas", "White Potato", 0.3, "kg", "1-2 pcs"],
      ["Carrots", "Carrots", 0.1, "kg", "1 pc"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Bawang", "Garlic", 0.04, "kg", "1 ulo"],
      ["Bell pepper", "Bell Pepper (Red)", 0.125, "kg", "1 pc", true],
      ["Tomato sauce", null, 1, "pcs", "1 pack"],
      ["Liver spread", null, 1, "pcs", "1 can"],
      ["Grated cheese", null, 1, "pcs", "1 pack", true],
    ),
    [
      "Hiwain ang baka sa magkakaparehong subo. Papulahin sa kaunting mantika, idagdag ang sibuyas at bawang at igisa hanggang mabango.",
      "Ibuhos ang tomato sauce at tubig na halos tatakip sa baka. Takpan at pakuluan sa mahinang apoy nang mga 60–90 minuto, o hanggang halos malambot. Dagdagan ng tubig kung natutuyo.",
      "Idagdag ang patatas at karot. Lutuin hanggang madaling tusukin, mga 10–15 minuto. Ihalo ang liver spread sa kaunting mainit na sarsa at ibuhos sa kaserola.",
      "Timplahan ng siling labuyo, patis at paminta. Kung pinili ang bell pepper, isama sa huling 2–3 minuto. Ihalo ang keso kung kasama at hanguin kapag malapot na ang sarsa.",
    ],
    [
      p("Siling labuyo", "2 pcs"),
      p("Tubig", "2 cups"),
      p("Mantika", "2 tbsp"),
      p("Patis", "1 tbsp"),
      p("Paminta", "1/2 tsp"),
    ],
  ),

  recipe(
    "chicken-inasal",
    "Chicken Inasal",
    ings(
      ["Chicken", "Chicken Leg Quarter", 0.5, "kg", "1/2 kg"],
      ["Kalamansi", "Calamansi", 0.04, "kg", "3-5 pcs", true],
    ),
    [
      "Pitpitin ang tanglad, luya at bawang. Ihalo sa suka, asukal, asin at paminta. Kung pinili ang kalamansi, idagdag ang katas. Ihalo ang mga piraso ng manok, takpan at ibabad sa ref nang 30 minuto hanggang 2 oras.",
      "Patuluin ang manok at itapon ang pinagbabaran. Ilagay sa ihawan o grill pan sa katamtamang init.",
      "Baligtarin paminsan-minsan. Kung gagamit ng atsuete oil, ipahid ito nang manipis habang iniihaw. Kung mabilis umitim ang balat, ilipat sa mas mahinang init at takpan hanggang maluto ang loob.",
      "Hanguin kapag 74°C na ang gitna ng pinakamakapal na piraso, malayo sa buto. Gumamit ng malinis na sipit at plato sa paghahain.",
    ],
    [
      p("Tanglad", "2 stalks"),
      p("Luya", "1 thumb-sized piece"),
      p("Bawang", "1 head"),
      p("Suka", "1/2 cup"),
      p("Atsuete oil", "3 tbsp"),
      p("Asin", "1 tsp"),
      p("Paminta", "1/2 tsp"),
      p("Asukal", "1 tbsp"),
    ],
  ),

  recipe(
    "inihaw-na-liempo",
    "Inihaw na Liempo",
    ings(
      ["Liempo", "Pork Belly (Liempo)", 0.5, "kg", "1/2 kg"],
      ["Kalamansi", "Calamansi", 0.04, "kg", "3-5 pcs", true],
      ["Bawang", "Garlic", 0.035, "kg", "4-6 cloves", true],
    ),
    [
      "Hiwain ang liempo nang mga 1 cm ang kapal. Paghaluin ang toyo, paminta at kaunting sili. Tikman muna kung kailangan pa ng asin. Kung may bawang o kalamansi, idagdag din. Ibabad ang karne sa timpla sa ref nang hindi bababa sa 30 minuto.",
      "Sa malinis na mangkok, palabnawin ang banana ketchup ng kaunting tubig para sa pampahid. Patuluin ang liempo at itapon ang pinagbabaran.",
      "Ihawin sa katamtamang init at baligtarin kapag may kulay na ang ilalim. Sa huling ilang minuto lang pahiran ng ketchup para hindi masunog. Ilipat sa mas mahinang init kung lumiliyab ang tumutulong taba.",
      "Hanguin kapag 63°C na ang gitna ng pinakamakapal na hiwa. Ipahinga nang 3 minuto sa malinis na plato bago hiwain.",
    ],
    [
      p("Toyo", "1/2 cup"),
      p("Banana ketchup", "1/2 cup"),
      p("Paminta", "1/2 tsp"),
      p("Asin", "1/2 tsp"),
      p("Siling labuyo", "2 pcs"),
    ],
  ),

  recipe(
    "inihaw-na-bangus",
    "Inihaw na Bangus",
    ings(
      ["Bangus", "Bangus", 0.75, "kg", "3/4 kg"],
      ["Kamatis", "Tomato", 0.2, "kg", "2 pcs"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Luya", "Ginger", 0.04, "kg", "1 piraso", true],
      ["Kalamansi", "Calamansi", 0.04, "kg", "3-5 pcs", true],
      ["Siling haba", "Chilli (Green)", 0.02, "kg", "1-2 pcs", true],
    ),
    [
      "Ipatanggal ang hasang at laman-loob ng bangus at ipabuka ito sa likod. Patuyuin ang balat at timplahan ng kaunting asin at paminta ang loob.",
      "Tadtarin ang kamatis at sibuyas. Kung pinili, isama ang luya o siling haba. Ilagay ang palaman sa loob ng bangus nang hindi sinisiksik at itiklop ang isda.",
      "Pahiran ng margarine ang balat. Ihawin sa katamtamang init at baligtarin nang maingat gamit ang dalawang malapad na siyansi. Simulang tingnan pagkalipas ng mga 10 minuto bawat panig.",
      "Hanguin kapag madaling matuklap ang laman at umabot sa 74°C ang gitna ng palaman. Kung may kasamang kalamansi, ihain ito sa tabi.",
    ],
    [p("Asin", "1 tsp"), p("Paminta", "1/2 tsp"), p("Margarine", "1 tbsp")],
  ),

  recipe(
    "sinigang-na-bangus",
    "Sinigang na Bangus",
    ings(
      ["Bangus", "Bangus", 0.5, "kg", "1/2 kg"],
      ["Kamatis", "Tomato", 0.225, "kg", "2-3 pcs"],
      ["Sibuyas", "Red Onion", 0.1, "kg", "1 pc"],
      ["Kangkong", null, 1, "tali", "1 tali", false, 20],
      ["Gabi", null, 0.25, "kg", "1 pc", false, 140],
      ["Talong", "Eggplant", 0.2, "kg", "1 pc", true],
      ["Okra", null, 1, "tali", "1 tali", true, 15],
      ["Siling haba", "Chilli (Green)", 0.02, "kg", "1-2 pcs", true],
      ["Sinigang mix", null, 1, "pcs", "1 pack"],
    ),
    [
      "Pakuluan ang hiniwang sibuyas at kamatis sa tubig na sapat para sa sabaw. Idagdag ang binalatan at hiniwang gabi. Pakuluin hanggang lubos na malambot, mga 15–20 minuto depende sa laki.",
      "Kung may talong, okra o siling haba sa listahan, ilagay ang mga ito. Idagdag ang mga piraso ng bangus at pakuluan nang marahan. Iwasang haluin nang madiin para manatiling buo ang isda.",
      "Tunawin ang sinigang mix nang paunti-unti. Lutuin hanggang madaling matuklap ang laman ng bangus sa tinidor at maputi na ang gitna, karaniwang 8–12 minuto mula nang ilagay ang isda.",
      "Idagdag ang mga tangkay ng kangkong at isunod ang dahon makalipas ang isang minuto. Kapag laylay na ang dahon, tikman at saka lang dagdagan ng patis o asin kung kailangan.",
    ],
    [ p("Tubig", "1 liter"), p("Patis", "2 tbsp"), p("Asin", "1 tsp")],
  ),
];

// ═══════════════════════════════════════════════════════════
// SMART COST ENGINE
// ═══════════════════════════════════════════════════════════

// Palengke-realistic rates for items bought by piece, not by kilo.
// DA per-kg wholesale rates inflate small quantities unrealistically.
const PALENGKE_RATE_OVERRIDES: Record<string, number> = {
  "Garlic": 175, // 1 ulo ≈ ₱7 (DA ₱383/kg × 0.04 = ₱15 — too high)
  "Red Onion": 80, // 1 pc ≈ ₱8 (DA ₱102/kg × 0.10 = ₱10 — slightly high)
  "Ginger": 125, // 1 piraso ≈ ₱5 (DA ₱180/kg × 0.04 = ₱7 — slightly high)
};

// ═══════════════════════════════════════════════════════════
// PROTEIN TYPE CLASSIFICATION
// Order matters! Specific checks (beef, egg) run BEFORE
// generic pork patterns to prevent misclassification.
// V2.1.1 fix: beef-caldereta, beef-mechado, tortang-giniling,
// ginataang-sitaw-at-kalabasa all correctly classified now.
// ═══════════════════════════════════════════════════════════

function getProteinType(
  recipe: Recipe,
): "fish" | "chicken" | "pork" | "beef" | "egg" | "veggie" | "other" {
  const id = recipe.id;

  // ── Beef: FIRST — prevents "caldereta"/"mechado" from matching pork ──
  if (id.includes("beef") || id.includes("kare-kare")) return "beef";

  // ── Egg: BEFORE pork — prevents "tortang-giniling" from matching pork ──
  if (id.includes("tortang") || id.includes("ampalaya")) return "egg";

  // ── Chicken ──
  if (
    id.includes("manok") ||
    id.includes("chicken") ||
    id.includes("inasal") ||
    id.includes("pakpak") ||
    id.includes("afritada") ||
    id.includes("sopas") ||
    id.includes("repolyo-at-manok")
  )
    return "chicken";

  // ── Pork ──
  if (
    id.includes("baboy") ||
    id.includes("pork") ||
    id.includes("liempo") ||
    id.includes("lechon") ||
    id.includes("sisig") ||
    id.includes("lumpia") ||
    id.includes("giniling") ||
    id.includes("menudo") ||
    id.includes("mechado") ||
    id.includes("caldereta") ||
    id.includes("inihaw-na-liempo")
  )
    return "pork";

  // ── Fish ──
  if (
    id.includes("bangus") ||
    id.includes("tilapia") ||
    id.includes("galunggong") ||
    id.includes("tamban") ||
    id.includes("sarciadong")
  )
    return "fish";

  // ── Veggie ──
  if (
    id.includes("pinakbet") ||
    id.includes("ginataang-kalabasa") ||
    id.includes("ginataang-sitaw") ||
    id.includes("upo") ||
    id.includes("sayote") ||
    id.includes("pechay")
  )
    return "veggie";

  return "other";
}

// ═══════════════════════════════════════════════════════════
// MAIN INGREDIENT KEY
// Used for Pass 1 ingredient diversity check.
// V2.1.1 fix: chicken breast/wing checked BEFORE generic
// "chicken" to prevent all chicken cuts mapping to "chicken-leg".
// ═══════════════════════════════════════════════════════════

function getMainIngredientKey(recipe: Recipe): string {
  const required = recipe.ingredients.find((ing) => !ing.optional);
  if (!required) return recipe.id;

  const key = (required.daKey || required.name).toLowerCase();

  // Fish — specific species
  if (key.includes("galunggong")) return "galunggong";
  if (key.includes("tilapia")) return "tilapia";
  if (key.includes("bangus")) return "bangus";
  if (key.includes("tamban") || key.includes("sardines")) return "tamban";

  // Chicken — specific cuts BEFORE generic "chicken"
  if (key.includes("chicken breast")) return "chicken-breast";
  if (key.includes("chicken wing")) return "chicken-wing";
  if (key.includes("chicken leg") || key.includes("chicken")) return "chicken-leg";

  // Pork — specific cuts
  if (key.includes("pork belly") || key.includes("liempo")) return "liempo";
  if (key.includes("pork chop")) return "pork-chop";
  if (key.includes("pork picnic") || key.includes("kasim")) return "kasim";

  // Beef
  if (key.includes("beef")) return "beef";

  // Vegetables
  if (key.includes("eggplant") || key.includes("talong")) return "talong";
  if (key.includes("ampalaya")) return "ampalaya";
  if (key.includes("squash") || key.includes("kalabasa")) return "kalabasa";
  if (key.includes("upo")) return "upo";
  if (key.includes("sayote") || key.includes("chayote")) return "sayote";
  if (key.includes("pechay")) return "pechay";

  return key;
}

// isMainProteinIngredient() lived here until 30 Jul 2026. Its only caller was
// the 3/4 kg rule below, so retiring that rule left it dead, and dead code that
// looks load-bearing is worse than no code. getMainIngredientKey above is still
// live: the selection engine uses it to stop two dishes with the same main
// ingredient landing on one day.

/**
 * RETIRED 30 Jul 2026. It now returns the ingredient untouched.
 *
 * It used to round a small main protein UP to 3/4 kg, on the theory that a
 * family portion is 3/4 kg. Chan killed it: *"3/4 kg rule, make it 1/2 for all
 * of them i think 1/2 is enough for 1-3 person"*.
 *
 * He is the one who wrote "1/2 kg" in the recipes, every card says 1-3 katao, and
 * the rule was quietly overriding his amount AND relabelling it as "3/4 kg" on
 * the card. The app was overruling its own author and then hiding that it had.
 *
 * Measured before removing it: 13 of the 47 dishes were affected and the book
 * carried P380 of protein nobody asked for, about P29 a dish. Fried Tamban was
 * P102 and is P74 now.
 *
 * The function stays as a seam rather than being deleted at every call site, so
 * the reason is recorded where the behaviour used to live. Anything wanting to
 * adjust a quantity at costing time belongs here.
 */
function normalizeIngredientForCost(_recipe: Recipe, ing: RecipeIngredient): RecipeIngredient {
  return ing;
}

/**
 * Can this recipe be costed from today's prices?
 *
 * A required ingredient with no price EXCLUDES the whole recipe. That guard is
 * deliberate — a missing Galunggong price once read as free and ranked the dish
 * cheapest — and it stays.
 *
 * What changed (Jul 28 2026) is an asymmetry: getIngredientCost() already falls
 * back to `fallbackPrice` when the DA has no price for a daKey, but this
 * function ignored `fallbackPrice` unless daKey was null. So a recipe was thrown
 * out BEFORE costing even ran, even though the cost function was ready to handle
 * it. Now the two agree.
 *
 * Measured impact: on 3 of the 28 Feb 2026 sheets the DA published no Cabbage
 * (Scorpio) price, which silently removed Sopas, Nilagang Baboy, Beef Nilaga and
 * Ginisang Repolyo at Manok — all sabaw or ginisa, the fragile categories.
 *
 * NOTE: no daKey ingredient carries a fallbackPrice yet. This only opens the
 * door; the numbers are Chan's to set during his recipe pass, because a made-up
 * price is exactly what this project's canon forbids.
 */
function hasRequiredPrices(recipe: Recipe, priceMap: PriceMap): boolean {
  return recipe.ingredients.every((ing) => {
    if (ing.optional) return true;
    if (ing.daKey === null) return ing.fallbackPrice !== undefined;
    const price = priceMap[ing.daKey];
    if (typeof price === "number" && Number.isFinite(price) && price > 0) return true;
    // DA did not price it today: a hand-set fallback may still carry the recipe.
    return ing.fallbackPrice !== undefined && ing.fallbackPrice > 0;
  });
}

function getIngredientCost(recipe: Recipe, ing: RecipeIngredient, priceMap: PriceMap): number {
  const normalized = normalizeIngredientForCost(recipe, ing);

  if (normalized.daKey && priceMap[normalized.daKey] !== undefined) {
    // Use palengke rate for small-quantity items bought by piece
    if (normalized.qty <= 0.2 && PALENGKE_RATE_OVERRIDES[normalized.daKey]) {
      return PALENGKE_RATE_OVERRIDES[normalized.daKey] * normalized.qty;
    }
    return priceMap[normalized.daKey] * normalized.qty;
  }

  if (packaged[normalized.name]) {
    return groceryQuote(normalized.name, packaged[normalized.name][0] * normalized.qty)?.price ?? Number.POSITIVE_INFINITY;
  }

  if (normalized.fallbackPrice !== undefined) {
    return normalized.fallbackPrice * normalized.qty;
  }

  return 0;
}

function getIngredientTrend(
  ing: RecipeIngredient,
  todayPrices: PriceMap,
  lastPrices: PriceMap,
): "down" | "up" | "stable" {
  if (!ing.daKey) return "stable";

  const today = todayPrices[ing.daKey];
  const last = lastPrices[ing.daKey];

  if (today === undefined || last === undefined) return "stable";
  if (today < last) return "down";
  if (today > last) return "up";
  return "stable";
}

// Household pantry roles distinguish charged goods, optional ingredients and water.
// Reference quantities serve legacy callers asking for a single example price.
// A recipe with an amount gets its own whole-pack checkout below.
const retailPantryQuantity: Record<string, number> = {
  Margarine: 14.1, Toyo: 30, Patis: 15, Suka: 30, "Mang Tomas sauce": 40,
  "Lumpia wrapper": 30, "Sweet chili sauce": 144, Mayonnaise: 45, "Oyster sauce": 54,
  Breadcrumbs: 40.08, "Banana ketchup": 132, "Green peas": 79.2, Raisins: 19.5,
  "Atsuete powder": 6.9, Laurel: 0.4, Tanglad: 2,
};

// These are the owner's loose-market assumptions used by the legacy selection API.
// The household shopping list quotes measured retail lots or a saved stall purchase.
const PANTRY_PRICES: Record<string, number> = {
  Mantika: 10, "Atsuete oil": 10, Mantikilya: 10, Asin: 5, Paminta: 2, "Pamintang buo": 2,
  Asukal: 5, "Asukal na pula": 5, "Chicken broth cube": 6.8, "Knorr chicken cube": 6.8,
  Harina: 10, Flour: 10, Cornstarch: 10, "Puso ng saging": 17.5, Bawang: 7,
  Kalamansi: 3, Luya: 5, "Bell pepper": 27, "Siling labuyo": 2, Kintsay: 6,
};

/** Shown and greyed, never counted. Chan on garlic powder: "we already have garlic". */
const PANTRY_OPTIONAL = new Set(["Garlic powder", "Garlic Powder"]);

/** Never displayed. Chan: "tubig -- dont display this". */
const PANTRY_HIDDEN = new Set(["Tubig", "Hugas bigas"]);

/**
 * A dish buying one of these does not also buy oil, so its mantika drops to
 * optional. Chan: "sometimes if you have mantikilya/butter or margarine --
 * mantika is optional".
 */
const BUTTER_FAMILY = new Set(["Mantikilya", "Margarine", "Butter"]);

export type PantryRole = "charged" | "optional" | "hidden" | "free";

/**
 * What a pantry good does on ONE dish. Four outcomes, all of them Chan's calls —
 * see the PANTRY_PRICES header for the quotes.
 *
 * Takes the whole recipe, not just a name, because the mantika rule genuinely
 * depends on what else the dish buys.
 */
export function pantryRole(recipe: Recipe, name: string): PantryRole {
  if (recipe.id === "chicken-inasal" && name === "Atsuete oil") return "optional";
  if (PANTRY_HIDDEN.has(name)) return "hidden";
  if (PANTRY_OPTIONAL.has(name)) return "optional";
  if (name === "Mantika" && recipe.pantryItems.some((p) => BUTTER_FAMILY.has(p.name))) {
    return "optional";
  }
  return name in retailPantryQuantity || PANTRY_PRICES[name] !== undefined ? "charged" : "free";
}

/**
 * The ShopSuki row each price above came from, so a number can be re-checked
 * without re-running the whole catalogue pull.
 */
export const PANTRY_SOURCES: Record<string, string> = {
  Mantika: "P10 repackaged sari-sari sachet (Chan; the DA's 350ml bottle is P39.21)",
  Mantikilya: "Star Margarine Classic Twin Pack 30g (cheapest of the butter family)",
  "Atsuete oil": "Local market estimate (Chan)",
  Asukal: "P5 tingi (Chan: there is a tingi of this too). The DA sells Sugar (Brown) at P72.32/kg, which works out to P0.87 a tbsp, but nobody buys a tablespoon.",
  "Chicken broth cube": "Knorr Broth Cubes Chicken Single 10g",
  Asin: "P5 tingi (Chan: \"asin should be here - 5 pesos base price not optional or free so they can tick this pantry items\")",
  Paminta: "P2 tingi (Chan)",
  Flour: "P10 palengke tingi (Chan)",
  ...Object.fromEntries(Object.entries(retailPantryQuantity).map(([name, qty]) => [name, groceryQuote(name, qty)?.title ?? "No current pack price"])),
};

/**
 * What the pantry adds to one dish. Zero when every pantry good is free.
 *
 * Summed in CENTAVOS. The prices are decimals (toyo 7.20, patis 10.60, suka
 * 6.30) and adding them as floats produced P29.799999999999997 on the mechado,
 * which would have reached a card.
 */
export function pantryCost(recipe: Recipe, market?: PriceMap): number {
  let centavos = 0;
  for (const item of recipe.pantryItems) {
    // Only a CHARGED good counts. An optional one is shown and never billed,
    // which is the whole difference between garlic powder and asin.
    if (pantryRole(recipe, item.name) !== "charged") continue;
    centavos += Math.round((pantryItemPrice(item.name, item.amount, market) ?? Number.POSITIVE_INFINITY) * 100);
  }
  return centavos / 100;
}

/** The tingi price of one pantry good, or undefined when it is free. */
export function pantryRetailQuote(name: string, amount?: string, market?: PriceMap) {
  const reference = retailPantryQuantity[name];
  if (reference !== undefined) return groceryQuote(name, amount ? pantryQuantity(name, amount).qty : reference, market);
}

export function pantryItemPrice(name: string, amount?: string, market?: PriceMap): number | undefined {
  return name in retailPantryQuantity ? pantryRetailQuote(name, amount, market)?.price : PANTRY_PRICES[name];
}

export function calculateRecipeCost(recipe: Recipe, priceMap: PriceMap): number {
  if (!hasRequiredPrices(recipe, priceMap)) return Number.POSITIVE_INFINITY;

  let total = 0;
  for (const ing of recipe.ingredients) {
    if (!ing.optional) total += getIngredientCost(recipe, ing, priceMap);
  }

  // Oil, pepper and flour are bought, not conjured. See PANTRY_PRICES.
  total += pantryCost(recipe, priceMap);

  return Math.round(total);
}

export function calculateRecipeCostDetailed(
  recipe: Recipe,
  todayPrices: PriceMap,
  lastPrices: PriceMap,
): CostResult {
  let totalCost = 0;

  const ingredientCosts = recipe.ingredients.map((originalIng) => {
    const ing = normalizeIngredientForCost(recipe, originalIng);
    const cost = getIngredientCost(recipe, ing, todayPrices);

    if (!ing.optional) totalCost += cost;

    return {
      name: ing.name,
      amount: ing.amount,
      cost: Math.round(cost),
      trend: getIngredientTrend(ing, todayPrices, lastPrices),
      optional: ing.optional,
    };
  });

  // A priced pantry good becomes a real line on the card. Showing it under a
  // "not in DA price monitoring" heading while it adds P10 to the total would be
  // the same display-versus-data split that once made the homepage and /ulam
  // disagree, so it is listed where the money is.
  for (const item of recipe.pantryItems) {
    const role = pantryRole(recipe, item.name);
    if (role === "hidden" || role === "free") continue;

    // An optional pantry good gets a line so the cook knows to bring it, and a
    // cost of zero so it can never move the total.
    if (role === "optional") {
      ingredientCosts.push({
        name: item.name,
        amount: item.amount,
        cost: 0,
        trend: "stable",
        optional: true,
      });
      continue;
    }

    const price = pantryItemPrice(item.name, item.amount, todayPrices) ?? Number.POSITIVE_INFINITY;
    totalCost += price;
    ingredientCosts.push({
      name: item.name,
      amount: item.amount,
      cost: price,
      trend: "stable",
      optional: false,
    });
  }

  return {
    recipe,
    totalCost: Math.round(totalCost),
    ingredientCosts,
  };
}

function getProteinLimit(protein: string): number {
  switch (protein) {
    case "fish":
      return 2;
    case "chicken":
      return 2;
    case "pork":
      return 2;
    case "beef":
      return 1;
    case "egg":
      return 1;
    case "veggie":
      return 1;
    default:
      return 1;
  }
}

// ═══════════════════════════════════════════════════════════
// BALANCED SELECTION — 4-PASS SYSTEM
// V2.1.1: Added Pass 4 (no caps) to guarantee filling all
// slots when caps prevent reaching target count.
// Uses Set for O(1) dedup instead of Array.some() scans.
// ═══════════════════════════════════════════════════════════

function chooseBalancedMeals(allResults: CostResult[], count: number): CostResult[] {
  const selected: CostResult[] = [];
  const proteinCount: Record<string, number> = {};
  const mainIngredientUsed = new Set<string>();
  const selectedIds = new Set<string>();

  // Pass 1: strict — respect caps + no duplicate main ingredients
  for (const result of allResults) {
    if (selected.length >= count) break;

    const protein = getProteinType(result.recipe);
    const mainKey = getMainIngredientKey(result.recipe);
    const limit = getProteinLimit(protein);
    const current = proteinCount[protein] || 0;

    if (current >= limit) continue;
    if (mainIngredientUsed.has(mainKey)) continue;

    selected.push(result);
    selectedIds.add(result.recipe.id);
    proteinCount[protein] = current + 1;
    mainIngredientUsed.add(mainKey);
  }

  // Pass 2: relax ingredient dups, still respect caps
  if (selected.length < count) {
    for (const result of allResults) {
      if (selected.length >= count) break;
      if (selectedIds.has(result.recipe.id)) continue;

      const protein = getProteinType(result.recipe);
      const limit = getProteinLimit(protein);
      const current = proteinCount[protein] || 0;

      if (current >= limit) continue;

      selected.push(result);
      selectedIds.add(result.recipe.id);
      proteinCount[protein] = current + 1;
    }
  }

  // Pass 3: relax caps with double limits, still controlled
  if (selected.length < count) {
    for (const result of allResults) {
      if (selected.length >= count) break;
      if (selectedIds.has(result.recipe.id)) continue;

      const protein = getProteinType(result.recipe);
      const doubleLimit = getProteinLimit(protein) * 2;
      const current = proteinCount[protein] || 0;

      if (current >= doubleLimit) continue;

      selected.push(result);
      selectedIds.add(result.recipe.id);
      proteinCount[protein] = current + 1;
    }
  }

  // Pass 4: NO caps — fill remaining with cheapest available
  // Guarantees we reach target count if pool has enough recipes
  if (selected.length < count) {
    for (const result of allResults) {
      if (selected.length >= count) break;
      if (selectedIds.has(result.recipe.id)) continue;

      selected.push(result);
      selectedIds.add(result.recipe.id);
    }
  }

  return selected;
}

// ═══════════════════════════════════════════════════════════
// UPDATED: Added excludeIds for daily meal rotation
// Excludes yesterday's meal picks so users see variety
// ═══════════════════════════════════════════════════════════
export function findCheapestMeals(
  recipes: Recipe[],
  todayPrices: PriceMap,
  lastPrices: PriceMap,
  count: number = 8,
  excludeIds: string[] = [],
): CostResult[] {
  const validRecipes = recipes
    .filter((recipe) => hasRequiredPrices(recipe, todayPrices))
    .filter((recipe) => !excludeIds.includes(recipe.id));

  const allResults = validRecipes
    .map((recipe) => calculateRecipeCostDetailed(recipe, todayPrices, lastPrices))
    .filter((result) => Number.isFinite(result.totalCost) && result.totalCost > 0)
    .sort((a, b) => a.totalCost - b.totalCost);

  return chooseBalancedMeals(allResults, count);
}

// ═══════════════════════════════════════════════════════════
// V2.4 DAILY SELECTION — 5 mura slots + 3 "iba naman" slots
// ═══════════════════════════════════════════════════════════
// Replaces the cheapest-8 selection for the daily suggestions.
//
// THE PROBLEM IT SOLVES (measured on production data, 28 Jul 2026):
// the old flow sorted by price and excluded only YESTERDAY's picks. Cheapest
// -first has exactly one right answer, so with stable prices day N could not
// repeat day N-1 but was free to repeat day N-2. The result was a mathematically
// guaranteed two-day loop: 16-22 Jul served **2 distinct menus over 7 days**, and
// **21 of the 47 recipes had never once been shown**.
//
// Widening the price pool surfaces more dishes but drags whole days to a ~P200
// average, which breaks the promise the app is named after. So the eight cards
// stop competing on a single rule:
//
//   5 "mura" slots  — the cheapest CORE_POOL dishes, preferring whichever has
//                     waited longest inside that cheap set. Guarantees a genuinely
//                     cheap option on the page every single day.
//   3 "iba" slots   — whichever recipes have waited longest across ALL of them,
//                     price ignored. This is what finally surfaces the other 31.
//
// Simulated over 28 days on real prices held CONSTANT (the worst case for
// variety): 28/28 distinct menus, 47/47 recipes surfaced, never more than 2
// fried in a day, and the cheapest dish on the worst day still P100.

/** Which slot a pick earned. The UI labels "iba" as "Iba naman ngayon". */
export type MealSlot = "mura" | "iba";

export interface DailyPick {
  result: CostResult;
  slot: MealSlot;
}

/**
 * Cooking method, from the recipe id.
 *
 * NOTE the ids are Filipino: the fried dishes are `pritong-*`, NOT `fried-*`.
 * A rule written against `fried-` matches only the 2 `inihaw-` dishes and
 * silently lets 8 more fried dishes through the cap.
 */
export function getCookingMethod(recipe: Recipe): "prito" | "sabaw" | "ginisa" | "sarsa" {
  const id = recipe.id;
  if (id.indexOf("pritong-") === 0 || id.indexOf("inihaw-") === 0) return "prito";
  if (/sinigang|nilaga|tinola|sopas/.test(id)) return "sabaw";
  if (/ginisa|ginataan|torta|sarciado/.test(id)) return "ginisa";
  return "sarsa";
}

export interface DailySelectionOptions {
  /** Total cards on the page. */
  count?: number;
  /** How many of those are price-driven. */
  coreSlots?: number;
  /** The mura slots draw from this many of the cheapest dishes. */
  corePool?: number;
  /** A dish shown this many days ago or fewer is held back. */
  memoryDays?: number;
  /** Max prito/inihaw dishes in one day. Chan's call: 2. */
  pritoCap?: number;
}

export const DEFAULT_SELECTION: Required<DailySelectionOptions> = {
  count: 8,
  coreSlots: 5,
  corePool: 16,
  memoryDays: 3,
  pritoCap: 2,
};

/** Treated as "waited forever", so unseen recipes win the rotation slots first. */
const NEVER_SHOWN = 999;

/**
 * Pick the day's meals.
 *
 * `daysSinceShown` maps recipe id to how many days ago it last appeared
 * (1 = yesterday). Absent means never shown.
 */
export function selectDailyMeals(
  recipes: Recipe[],
  todayPrices: PriceMap,
  lastPrices: PriceMap,
  daysSinceShown: Record<string, number>,
  options: DailySelectionOptions = {},
): DailyPick[] {
  const opts = { ...DEFAULT_SELECTION, ...options };

  // TRUE cost order. Do not reuse findCheapestMeals' output as a price ranking:
  // it returns results in balanced-pass order, and slicing that for a "cheapest
  // N" pool once put a P255 Beef Mechado into a slot labelled "mura".
  const costed = recipes
    .filter((recipe) => hasRequiredPrices(recipe, todayPrices))
    .map((recipe) => calculateRecipeCostDetailed(recipe, todayPrices, lastPrices))
    .filter((result) => Number.isFinite(result.totalCost) && result.totalCost > 0)
    .sort((a, b) => a.totalCost - b.totalCost);

  if (costed.length === 0) return [];

  const waited = (result: CostResult): number => {
    const d = daysSinceShown[result.recipe.id];
    return typeof d === "number" && Number.isFinite(d) ? d : NEVER_SHOWN;
  };
  const byWaitedThenCheapest = (a: CostResult, b: CostResult) =>
    waited(b) - waited(a) || a.totalCost - b.totalCost;

  const picked: DailyPick[] = [];
  const used: Record<string, boolean> = {};
  const proteinCount: Record<string, number> = {};
  let pritoCount = 0;

  /**
   * `pritoLimit` is lower for the mura slots than the day's real cap, and that
   * gap is the whole point.
   *
   * Fried dishes are cheap, so they crowd the cheap pool. With one shared cap
   * the five mura slots spent the entire prito budget before the rotation slots
   * ran, and a fried dish too dear to be "mura" could then never be taken at
   * all — not on any day, ever. Three recipes went permanently unshown that
   * way (29 Jul 2026), which is the exact failure the V2.4 selection exists to
   * prevent, reappearing through a side door.
   *
   * Holding one prito slot back for rotation fixes it without raising the cap:
   * a day still never serves more than opts.pritoCap fried dishes.
   */
  const canTake = (result: CostResult, enforceProtein: boolean, pritoLimit: number): boolean => {
    if (used[result.recipe.id]) return false;
    if (getCookingMethod(result.recipe) === "prito" && pritoCount >= pritoLimit) return false;
    if (enforceProtein) {
      const protein = getProteinType(result.recipe);
      if ((proteinCount[protein] || 0) >= getProteinLimit(protein)) return false;
    }
    return true;
  };

  /** The cheap slots may not use the last fried slot; rotation needs it. */
  const MURA_PRITO_LIMIT = Math.max(1, opts.pritoCap - 1);

  const take = (result: CostResult, slot: MealSlot) => {
    picked.push({ result, slot });
    used[result.recipe.id] = true;
    const protein = getProteinType(result.recipe);
    proteinCount[protein] = (proteinCount[protein] || 0) + 1;
    if (getCookingMethod(result.recipe) === "prito") pritoCount++;
  };

  // ── MURA: cheap slots, rotating within the cheap set ────────────────
  const corePool = costed.slice(0, opts.corePool).sort(byWaitedThenCheapest);
  const rested = corePool.filter((r) => waited(r) > opts.memoryDays);

  for (const result of rested) {
    if (picked.length >= opts.coreSlots) break;
    if (canTake(result, true, MURA_PRITO_LIMIT)) take(result, "mura");
  }
  for (const result of corePool) {
    if (picked.length >= opts.coreSlots) break;
    if (canTake(result, true, MURA_PRITO_LIMIT)) take(result, "mura");
  }
  for (const result of corePool) {
    if (picked.length >= opts.coreSlots) break;
    if (canTake(result, false, MURA_PRITO_LIMIT)) take(result, "mura");
  }

  // ── IBA NAMAN: longest-waiting across the whole book, price ignored ──
  const rotation = costed.filter((r) => !used[r.recipe.id]).sort(byWaitedThenCheapest);

  for (const result of rotation) {
    if (picked.length >= opts.count) break;
    /*
      A dish that has NEVER been shown gets one exemption from the protein cap.

      Without it a whole category can lock a dish out forever. The veggie cap is
      1 a day and the cheap pool is full of veggie dishes, so a veggie mura pick
      spent that cap every single day and Ginataang Sitaw at Kalabasa — the
      dearest of the five — was never once surfaced in a 28-day simulation
      (29 Jul 2026).

      The exemption is self-limiting: it only fires while a dish has never been
      shown, so it cannot become a way for one category to take over a day.
    */
    const neverShown = waited(result) === NEVER_SHOWN;
    if (canTake(result, !neverShown, opts.pritoCap)) take(result, "iba");
  }
  for (const result of rotation) {
    if (picked.length >= opts.count) break;
    if (canTake(result, false, opts.pritoCap)) take(result, "iba");
  }
  // Last resort: fill the page even if that means breaking the prito cap.
  for (const result of costed) {
    if (picked.length >= opts.count) break;
    if (!used[result.recipe.id]) take(result, "iba");
  }

  return picked;
}

/** The page opens with this many price-driven picks before any rotation pick. */
export const LEAD_MURA_CARDS = 2;

/**
 * Stable per-day shuffle for page order.
 *
 * Chan, 28 Jul 2026: "when i open the site it always shows me ginataang kalabasa
 * and im annoyed... dont make it into first place anymore". Sorting the cards by
 * price meant the single cheapest dish permanently owned the top of the page.
 *
 * Seeded by the date, so every visitor sees the same order all day and a
 * different one tomorrow. Simulated: 8 different dishes led over 10 days, and
 * Ginataang Kalabasa led none of them.
 *
 * `getSlot` is optional, and supplying it adds one guarantee on top of the
 * shuffle: **the first two cards are always "mura" picks, so the earliest a
 * rotation pick can appear is third.**
 *
 * Chan asked for this after seeing a ₱119 rotation pick lead the page: *"dont
 * put it in first place to third place so they will not be shocked when a dish
 * with 200+ price show up, upon opening the app"*. The app is named after cheap
 * food; the first thing a visitor sees has to deliver on that before it starts
 * showing them variety. Everything from the third card down keeps the shuffled
 * order, so the rotation picks still move around day to day.
 */
export function orderForDisplay<T>(
  items: T[],
  dateKey: string,
  getSlot?: (item: T) => MealSlot | undefined,
): T[] {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (Math.imul(seed, 31) + dateKey.charCodeAt(i)) >>> 0;
  }
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }

  if (!getSlot) return out;

  // Promote the first LEAD_MURA_CARDS cheap picks to the front, keeping the
  // shuffled order among themselves and among everything left behind. If a day
  // somehow has fewer than two mura picks, this simply leads with what exists
  // rather than inventing anything.
  const lead: T[] = [];
  for (const item of out) {
    if (lead.length >= LEAD_MURA_CARDS) break;
    if (getSlot(item) !== "iba") lead.push(item);
  }
  const tail = out.filter((item) => lead.indexOf(item) === -1);
  return lead.concat(tail);
}

// ═══════════════════════════════════════════════════════════
// PROTEIN TYPE EXPORT — used by the filter tabs (lib/protein-tabs.ts)
// ═══════════════════════════════════════════════════════════
export { getProteinType };

/**
 * Every daKey the 47 recipes can ask for.
 *
 * ONE home. Anything that builds a PriceMap feeds this list to
 * buildPriceMap() — the suggest cron and the /ulam browse page both do, and a
 * second hand-rolled copy would let the two pages price the same dish
 * differently.
 */
export const RECIPE_DA_KEYS: string[] = Array.from(
  new Set(
    RECIPES.flatMap((r) => r.ingredients.map((i) => i.daKey)).filter(
      (k): k is string => typeof k === "string" && k.length > 0,
    ),
  ),
);
