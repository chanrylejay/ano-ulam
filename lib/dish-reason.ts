import type { Basket, BasketRow } from "./basket.ts";
import { expiringRows, type Household } from "./household.ts";
import { marketOfferSource, type MarketReport } from "./market-summary.ts";

// Each day the card pairs one reason to want this dish with what is true in this kitchen.
const invitations: Record<string, readonly [string, string]> = {
  "adobong-manok": [
    "Kung may balak kang magbaon bukas, masarap pa rin ang adobong manok kahit kinabukasan.",
    "Bagay sa bagong saing ang alat-asim ng adobong manok, lalo na kung mahilig ka sa maraming sarsa.",
  ],
  "adobong-baboy": [
    "Masarap na baon ang adobong baboy dahil kapit sa karne ang lasa ng suka at bawang.",
    "Kapag adobo ang ulam, pati kanin nagkakalasa sa sarsang may toyo at bawang.",
  ],
  "sinigang-na-baboy": [
    "Kung maulan sa inyo, masarap balikan ang mainit at maasim na sabaw ng sinigang na baboy.",
    "Kung mahilig kang magsabaw ng kanin, bagay ang asim ng sinigang at ang lapot na galing sa gabi.",
  ],
  "sinigang-na-bangus": [
    "Kung sabaw ang gusto mo pero isda ang hanap mo, swak ang asim ng sinigang na bangus.",
    "Masarap ang bangus sa maasim na sabaw, lalo na kung tiyan ang paborito mong parte.",
  ],
  "kare-kare": [
    "Masarap pagsaluhan ang kare-kare kung mahilig kayo sa malapot na sarsang mani.",
    "Bagay ito sa tanghali ng Linggo kung paborito ninyo ang gulay na may sarsang mani at bagoong.",
  ],
  "tinolang-manok": [
    "Kapag malamig ang gabi, masarap higupin ang sabaw ng tinola na may luya.",
    "Kung gusto mo ng magaan na sabaw, may init ng luya ang tinola at may manok sa bawat mangkok.",
  ],
  "lechon-kawali": [
    "Pang-espesyal na tanghalian ang lechon kawali kung pinag-aagawan sa inyo ang malutong na balat.",
    "Kung lutong ng baboy ang hinahanap mo, may malambot na laman sa ilalim ng balat ng lechon kawali.",
  ],
  "lumpiang-shanghai": [
    "Madaling paghatian ang lumpiang Shanghai, kaya bagay kung may kasalo kang mahilig sa malutong.",
    "Puwedeng pang-ulam o pangmeryenda ang lumpiang Shanghai kung may matira pa sa unang ikot.",
  ],
  "pork-sisig": [
    "Kung gusto mo ng ulam na may asim, anghang at lutong sa isang subo, bagay ang sisig.",
    "Sa salu-salo, masarap papakin ang sisig na may asim ng kalamansi.",
  ],
  "nilagang-baboy": [
    "Kung gusto mo ng sabaw na banayad ang lasa, masarap ang nilagang baboy na may repolyo at patatas.",
    "Bagay sa mahabang tanghalian ang nilagang baboy, lalo na kung mahilig kayong humigop ng sabaw.",
  ],
  "beef-nilaga": [
    "Masarap ang nilagang baka kapag ang hanap mo ay mainit na sabaw na may malambot na karne.",
    "Pang-Linggong tanghalian ang nilagang baka, may patatas at repolyo sa bawat sandok.",
  ],
  "chicken-afritada": [
    "Kung paborito sa bahay ang sarsa ng kamatis, magandang panghapunan ang afritadang manok.",
    "Masarap ang afritada sa araw na gusto mo ng manok, patatas at maraming sarsa sa kanin.",
  ],
  "pork-menudo": [
    "Madaling ibahagi ang menudo dahil bawat sandok ay may maliliit na piraso ng baboy at gulay.",
    "Bagay na baon ang menudo kung gusto mo ng baboy at patatas na may sarsa sa kanin.",
  ],
  "ginataang-kalabasa": [
    "Lumalabas ang tamis ng kalabasa sa gata, kaya masarap ito kung banayad na ulam ang hanap mo.",
    "Kung gata ang hilig mo, sapat nang ulam sa mainit na kanin ang malambot na kalabasa.",
  ],
  "tortang-talong": [
    "Kung abala ang umaga mo, puwedeng agahan o baon sa tanghali ang tortang talong.",
    "Masarap ang tortang talong kapag gusto mo ng itlog na may mausok na lasa ng talong.",
  ],
  "pinakbet": [
    "Kung mahilig ka sa bagoong, masarap ang alat nito sa tamis ng kalabasa at lutong ng sitaw.",
    "Bagay ang pinakbet kung gusto mong makakain ng iba't ibang gulay sa isang ulam.",
  ],
  "giniling-na-baboy": [
    "Madaling ibaon ang giniling dahil kasya sa bawat kutsara ang baboy, patatas at carrots.",
    "Bagay sa baunan ang giniling dahil magkakasya sa isang kutsara ang karne, patatas at carrots.",
  ],
  "ginisang-sayote": [
    "Masarap sa bagong saing ang tamis ng ginisang sayote kapag simpleng tanghalian ang gusto mo.",
    "Magaan sa panlasa ang sayote, kaya bagay kung gusto mo muna ng gulay na may kaunting sabaw.",
  ],
  "pritong-tilapia": [
    "Masarap ang pritong tilapia kung lutong ng balat at lambot ng laman ang gusto mo sa isda.",
    "Kung may paborito kang sawsawan, bagay dito ang simpleng lasa ng pritong tilapia.",
  ],
  "ginisang-repolyo-at-manok": [
    "May lutong ang repolyo at carrots, kaya bagay ito kung gusto mo ng gulay na may laman ding manok.",
    "Kung gusto mo ng magaan na baon, magkasama na sa isang ulam ang repolyo at manok.",
  ],
  "sopas": [
    "Bagay ang mainit na sopas sa maulang hapon, lalo na kung gusto mo ng meryendang nakakabusog.",
    "Kung maulan sa inyo, masarap pangmeryenda ang isang mangkok ng mainit na sopas.",
  ],
  "ginisang-ampalaya": [
    "Kung mahilig ka sa bahagyang pait ng ampalaya, masarap ang banayad na lasa ng itlog na kasama nito.",
    "Puwede sa agahan ang ampalaya at itlog kung gusto mo ng gulay sa unang kain pa lang.",
  ],
  "chicken-caldereta": [
    "Masarap ang calderetang manok kapag gusto mo ng ulam na may kaunting anghang at malapot na sarsa.",
    "Kung sawa ka muna sa pritong manok, may anghang at sarsa itong caldereta.",
  ],
  "ginataang-sitaw-at-kalabasa": [
    "May tamis ang kalabasa, may lutong ang sitaw, at masarap ang gata sa bagong saing.",
    "Bagay ito sa tanghalian kung paborito mo ang matamis na kalabasa sa gata at sitaw na may konting lutong.",
  ],
  "ginisang-pechay-at-baboy": [
    "Masarap ang pechay sa gisa kung gusto mo ng malutong na gulay na may linamnam ng baboy.",
    "Kung gulay ang gusto mo ngayong hapunan, may lutong ang tangkay ng pechay at may laman ding baboy.",
  ],
  "ginisang-sayote-at-manok": [
    "Bagay sa simpleng hapunan ang malambot na sayote at manok, lalo na kung may kanin na.",
    "Kung banayad na ulam ang gusto mo, masarap ang manok sa bahagyang matamis na sayote.",
  ],
  "ginisang-sayote-at-baboy": [
    "Masarap itong panghapunan kung gusto mo ng gulay na may linamnam pa rin ng baboy.",
    "Para sa simpleng hapunan, masarap sa kanin ang bahagyang matamis na sayote na may ginisang baboy.",
  ],
  "pritong-manok": [
    "Kung balat ang una mong kinakain, masarap ang kaibahan ng malutong na balat at malambot na laman ng pritong manok.",
    "Masarap pangtanghalian ang pritong manok, lalo na kung may paborito kang sawsawan.",
  ],
  "beef-broccoli": [
    "Bagay ang beef broccoli kung gusto mo ng karne at gulay na may lutong sa bawat subo.",
    "Kung broccoli ang gulay na gusto mo, masarap itong kapares ng baka sa malinamnam na sarsa.",
  ],
  "ginisang-upo": [
    "Masarap ang banayad na tamis ng upo kung gusto mo ng magaan na tanghalian.",
    "Kung gusto mo ng simpleng gulay sa hapunan, may kaunting sabaw ang ginisang upo na bagay sa kanin.",
  ],
  "ginataang-tilapia": [
    "Kung mahilig ka sa isdang may sarsa, masarap ang tilapia sa gata na may luya.",
    "Malinamnam ang gata pero banayad ang lasa ng tilapia, kaya bagay ito kung gusto mo muna ng isda.",
  ],
  "pritong-bangus": [
    "Puwedeng pang-agahan ang pritong bangus, lalo na kung may sinangag sa mesa.",
    "Kung malutong na isda ang gusto mo, masarap sa bangus ang pagkakaiba ng balat at malambot na tiyan.",
  ],
  "sarciadong-tilapia": [
    "Kung gusto mo ng isda na may sarsa, may sariling asim ang kamatis sa sarciadong tilapia.",
    "May kasamang itlog at kamatis ang tilapia, kaya may maisasandok ka ring sarsa sa kanin.",
  ],
  "pritong-galunggong": [
    "Bagay sa tanghali ang pritong galunggong kapag hinahanap mo ang lutong ng bagong pritong isda.",
    "Kung may kamatis sa tabi ng kanin, masarap na kapareha nito ang pritong galunggong.",
  ],
  "sarciadong-galunggong": [
    "Kung paborito mo ang galunggong, may dagdag na linamnam dito ang sarsa ng kamatis at itlog.",
    "Masarap ang sarciadong galunggong sa araw na gusto mo ng pritong isda pero may sabaw din sa kanin.",
  ],
  "pritong-tamban": [
    "Bagay ang maliliit na tamban kung paborito mo ang malutong na isda na may sawsawang suka.",
    "Kung kaunti lang ang oras mo sa paghahanda, asin at paminta lang ang timpla ng tamban.",
  ],
  "tortang-giniling": [
    "Madaling hatiin ang tortang giniling kung may magbabaon at may kakain din sa bahay.",
    "Puwedeng almusal o pananghalian itong torta kung gusto mo ng itlog na may lamang giniling.",
  ],
  "pritong-pork-chop": [
    "Kung malutong na ulam ang gusto mo, may lutong hanggang sa gilid ang balot ng pork chop.",
    "Madaling maglaan ng tig-isang piraso kapag pork chop ang baon o tanghalian.",
  ],
  "pritong-liempo": [
    "Masarap ang pritong liempo kung ang paborito mo sa baboy ay ang malutong na gilid.",
    "Kung maasim ang gusto mong sawsawan, bagay ito sa linamnam ng pritong liempo.",
  ],
  "pritong-pakpak-ng-manok": [
    "Bagay ang maliliit na pakpak ng manok kung gusto ninyo ng ulam na puwedeng kamayin.",
    "Kung balat ang paborito mo sa pritong manok, masarap papakin ang malulutong na pakpak.",
  ],
  "pork-mechado": [
    "May asim ng kamatis ang mechadong baboy, kaya bagay kung gusto mo ng sarsa para sa kanin.",
    "Kung patatas sa sarsa ang unang dinadampot mo, magugustuhan mo itong mechadong baboy.",
  ],
  "beef-mechado": [
    "Kung hilig mo ang sarsa sa kanin, bagay sa iyo ang mechadong baka na may kamatis at patatas.",
    "Masarap ang mechadong baka sa tanghalian kapag hanap mo ang lambot ng karne at asim ng kamatis.",
  ],
  "pork-caldereta": [
    "Kung mahilig ka sa maanghang, masarap ang baboy sa malapot na sarsa ng caldereta.",
    "Masarap pagsaluhan ang calderetang baboy kung hilig ninyo ang maanghang na ulam.",
  ],
  "beef-caldereta": [
    "Kapag may kasalo kang mahilig sa baka, pang-espesyal na ulam ang calderetang may anghang.",
    "Kung handaan ang naiisip mo sa caldereta, bagay din ang malambot na baka sa tanghalian ng Linggo.",
  ],
  "chicken-inasal": [
    "Kung ihaw ang gusto mo, may bango ng tanglad ang inasal na masarap sa mainit na kanin.",
    "Pang-ihaw sa katapusan ng linggo ang inasal, lalo na kung hilig mo ang manok na may tanglad.",
  ],
  "inihaw-na-liempo": [
    "Bagay sa salu-salo ang inihaw na liempo kung hilig ninyo ang karne na may lasa ng uling.",
    "Kung gusto mo ng liempo na may tamis-alat at lasa ng ihaw, ito ang bagay sa hapunan.",
  ],
  "inihaw-na-bangus": [
    "May kamatis at sibuyas sa loob ng bangus, kaya bagay ito kung gusto mo ng isdang may palaman.",
    "Kung gusto mong pagsaluhan ang isang buong isda, masarap ang inihaw na bangus na may kamatis.",
  ],
};

export function recipeIntroduction(recipe: { id: string; name: string }): string {
  return invitations[recipe.id]?.[0] ?? `Mga sangkap at paraan ng pagluluto ng ${recipe.name}.`;
}

const ingredientNames: Record<string, string> = {
  Chicken: "manok", "Chicken Breast": "dibdib ng manok", "Chicken Wings": "pakpak ng manok",
  Pork: "baboy", "Ground Pork": "giniling na baboy", Beef: "baka",
};
const marketNames: Record<string, string> = {
  "Chicken Leg Quarter": "hita ng manok", "Chicken Breast": "dibdib ng manok", "Chicken Wing": "pakpak ng manok",
  "Pork Picnic Shoulder (Kasim)": "kasim", "Beef Brisket": "brisket ng baka",
  "Chicken Egg (White Medium)": "medium na itlog", "Bell Pepper (Red)": "pulang bell pepper",
};
const nameOf = (row: BasketRow) => ingredientNames[row.name] ?? row.name.toLocaleLowerCase("fil");
const cupboardBasics = new Set(["Bawang", "Sibuyas", "Asin", "Paminta", "Pamintang buo", "Mantika", "Toyo", "Suka", "Patis", "Bigas"]);

function fallingPrice(basket: Basket, today: string, market: MarketReport | null, prior?: MarketReport) {
  const region = basket.region ?? "ncr";
  if (!market || !prior || (market.printedDate || market.date) !== today ||
      (market.region ?? "ncr") !== region || (prior.region ?? "ncr") !== region) return;
  const previousDay = prior.printedDate || prior.date;
  const daysApart = (Date.parse(today) - Date.parse(previousDay)) / 86_400_000;
  if (!(daysApart >= 1 && daysApart <= 7)) return;

  // Prefer the fall that matters most to the actual purchases in this recipe.
  let largestDrop = 0;
  let match: { row: BasketRow; name: string } | undefined;
  for (const row of basket.rows) {
    const key = row.daKey;
    if (!key || row.name === "Bigas" || row.shortage <= 0 || (row.unit !== "g" && key !== "Chicken Egg (White Medium)")) continue;
    if (!row.purchases.some(({ offer }) => !offer.market && offer.source === marketOfferSource(region) && offer.date === market.date)) continue;
    const before = prior.prices[key], current = market.prices[key];
    if (!(before > 0 && current > 0 && Number.isFinite(before) && Number.isFinite(current))) continue;
    const drop = (Math.round(before * 100) - Math.round(current * 100)) * row.buy / (row.unit === "g" ? 1000 : 1);
    if (drop > largestDrop) {
      largestDrop = drop;
      match = { row, name: marketNames[key] ?? nameOf(row) };
    }
  }
  return match;
}

// A card's voice stays put when the visitor checks the pantry, changes tabs or reloads.
function dailyVoice(id: string, today: string) {
  let voice = 0;
  for (const letter of id) voice = (Math.imul(31, voice) + letter.charCodeAt(0)) >>> 0;
  return voice + (Math.floor(Date.parse(today) / 86_400_000) || 0);
}

export function cheapestOnMenu(menu: Basket[]) {
  if (menu.length < 2 || menu.some(basket => basket.cents === null)) return;
  const lowest = Math.min(...menu.map(basket => basket.cents!));
  const best = menu.filter(basket => basket.cents === lowest);
  return best.length === 1 ? best[0].recipeId : undefined;
}

export function dishReason(basket: Basket, home: Household, today: string, market: MarketReport | null, prior?: MarketReport, cheapest = false) {
  const voice = dailyVoice(basket.recipeId, today);
  const phrasing = Math.floor(voice / 32) % 3;
  const standard = !basket.personal && !basket.swapId && invitations[basket.recipeId];
  const held = basket.rows.filter(row => row.owned > 0);
  const missing = basket.rows.filter(row => row.shortage > 0);
  const soon = expiringRows(basket, home, today)[0];
  const mainIngredients = held.filter(row => !cupboardBasics.has(row.name));
  const featuredStock = mainIngredients.length ? mainIngredients.slice(0, 2)
    : held.length > 2 ? [held[voice % held.length], held[(voice + 1) % held.length]] : held;
  const owned = featuredStock.map(nameOf).join(" at ");
  const drop = fallingPrice(basket, today, market, prior);
  const price = drop?.name;
  const lead = standard ? standard[voice % 2] : "";

  let detail = "";
  if (!missing.length && owned) {
    detail = `May ${owned} ka na sa bahay, kaya wala ka nang kailangang bilhin para sa ${basket.name}.`;
  } else if (home.cap !== null && basket.cents !== null && basket.cents > home.cap) {
    detail = owned ? `May ${owned} ka nang magagamit, pero lampas pa rin sa badyet mo ang bibilhin.`
      : "Lampas sa badyet mo ngayon ang mga sangkap na kailangan pang bilhin.";
  } else if (soon) {
    const deadline = home.stock[soon.name].useBy === today ? "ngayon" : "sa mga susunod na araw";
    detail = `Magagamit mo rito ang ${nameOf(soon)} na balak mong ubusin ${deadline}.`;
  } else if (drop && featuredStock.includes(drop.row)) {
    detail = featuredStock.length === 1
      ? `May ${owned} ka na sa bahay, at mas mura ngayon ang bibilhin mo pang pandagdag.`
      : `May ${owned} ka nang magagamit, at mas mura ngayon ang ${drop.name} na kailangan mo pang bilhin.`;
  } else if (price && owned) {
    detail = voice % 2 ? `May ${owned} ka na sa bahay, at nagmura rin ang ${price} ngayon.`
      : `Bumaba ang presyo ng ${price} ngayon at may ${owned} ka na sa bahay.`;
  } else if (owned && cheapest && basket.cents !== null) {
    detail = `May ${owned} ka na, at ito ang pinakamurang ulam sa menu mo ngayon.`;
  } else if (owned) {
    detail = !basket.rows.some(row => row.owned > 0 && row.shortage > 0) && missing.length === 1
      ? `May ${owned} ka na, kaya ${nameOf(missing[0])} na lang ang kulang.`
      : [`May ${owned} ka nang magagamit dito.`, `Sakto rito ang ${owned} na meron ka na.`, `May paggamitan na ang ${owned} mo sa bahay.`][phrasing];
  } else if (price) {
    detail = [`Nagmura ang ${price} sa palengke ngayon.`, `Magandang araw para bumili ng ${price} dahil bumaba ang presyo nito.`, `Bumaba na ang presyo ng ${price} sa palengke.`][phrasing];
  } else if (cheapest && basket.cents !== null) {
    detail = "Kung tipid ang habol mo, ito ang pinakamurang ulam sa menu mo ngayon.";
  }
  if (!lead) {
    if (detail) return detail;
    const needed = missing.slice(0, 2).map(nameOf).join(" at ");
    if (!needed) return `Kumpleto na ang mga sangkap mo para sa ${basket.name}.`;
    return missing.length <= 2 ? `Para sa ${basket.name} mo, ${needed} lang ang kailangan mong bilhin.`
      : `Kasama ang ${needed} sa mga kailangan mo pang bilhin para sa ${basket.name}.`;
  }
  if (!detail) return lead;
  return owned && (voice + phrasing) % 3 === 0 ? detail + " " + lead : lead + " " + detail;
}

