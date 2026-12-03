"use client";

import { useId, useRef, useState } from "react";
import { Check, Plus, Search, X } from "lucide-react";
import { useKitchen } from "./Kitchen";
import { effectiveAvoided, type AvoidGroup, type AvoidPreferences } from "@/lib/avoid-preferences";
import { kitchenIngredients, type Need } from "@/lib/basket";
import { englishPantryName } from "@/lib/pantry-stickers";
import { matchesIngredient } from "@/lib/meal-finder";
import { isRegion, regions } from "@/lib/regions";

export function RegionSelect({ english = false, label }: { english?: boolean; label?: string }) {
  const { home, update } = useKitchen();
  return (
    <label className="region-select">
      {label ?? (english ? "Region for market prices" : "Rehiyon ng batayang presyo")}
      <select
        value={home.region}
        onChange={(e) => {
          const region = e.target.value;
          if (isRegion(region)) update((h) => ({ ...h, region, marketName: regions[region] }));
        }}
      >
        {Object.entries(regions).map(([slug, label]) => (
          <option key={slug} value={slug}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
const suggestedGroups: { id: AvoidGroup; label: string }[] = [
  { id: "peanuts", label: "Peanuts" },
  { id: "shellfish", label: "Shellfish" },
  { id: "fish", label: "Fish" },
  { id: "eggs", label: "Eggs" },
  { id: "milk", label: "Milk" },
  { id: "soy", label: "Soy" },
  { id: "wheat", label: "Wheat" },
];
const otherGroups: { id: AvoidGroup; label: string; alias: string }[] = [
  { id: "pork", label: "Pork cuts", alias: "baboy" },
  { id: "chicken", label: "Chicken cuts", alias: "manok" },
  { id: "freshFish", label: "Fresh fish", alias: "isda" },
];
const localAliases: Record<string, string> = {
  "Evaporated milk": "gatas",
  "Grated cheese": "keso",
  Liempo: "baboy",
  "Peanut butter": "mani peanuts",
  "Pork Chop": "tsuletang baboy",
};

export function AvoidIngredients() {
  const { home, update, ingredientCatalog, pantryReady } = useKitchen();
  const [query, setQuery] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const searchId = useId();
  const searchInput = useRef<HTMLInputElement>(null);
  const preferences = home.avoidPreferences ?? { groups: [], ingredients: home.avoided };
  const excluded = new Set(home.avoided);
  const search = query.trim().toLocaleLowerCase("fil");
  const exactMatch = (need: Need) => need.name.toLocaleLowerCase("fil") === search;
  const moreGroups = search ? otherGroups.filter(({ id, label, alias }) =>
    !preferences.groups.includes(id) && (label.toLowerCase().includes(search) || alias.includes(search)),
  ) : [];
  const results = search ? Array.from(ingredientCatalog.values())
    .filter(need => !excluded.has(need.name) && (
      matchesIngredient(need, search) ||
      englishPantryName(need.name).toLowerCase().includes(search) ||
      localAliases[need.name]?.includes(search)
    ))
    .sort((a, b) => Number(exactMatch(b)) - Number(exactMatch(a)) || a.name.localeCompare(b.name, "fil")) : [];
  const shownResults = results.slice(0, 7);
  const pickedGroups = otherGroups.filter(({ id }) => preferences.groups.includes(id));

  function updatePreferences(change: (current: AvoidPreferences) => AvoidPreferences) {
    void update(h => {
      const next = change(h.avoidPreferences ?? { groups: [], ingredients: h.avoided });
      return { ...h, avoidPreferences: next, avoided: effectiveAvoided(next, kitchenIngredients(h)) };
    });
  }

  function setGroup(id: AvoidGroup, checked: boolean) {
    updatePreferences(current => ({
      ...current,
      groups: checked ? Array.from(new Set([...current.groups, id])) : current.groups.filter(group => group !== id),
    }));
  }

  function setIngredient(name: string, checked: boolean) {
    updatePreferences(current => ({
      ...current,
      ingredients: checked
        ? Array.from(new Set([...current.ingredients, name]))
        : current.ingredients.filter(ingredient => ingredient !== name),
    }));
  }

  function selectMatch(label: string) {
    setQuery("");
    setAnnouncement(label + " excluded.");
    searchInput.current?.focus({ preventScroll: true });
  }

  return (
    <div className="avoid-preferences">
      <fieldset className="avoid-suggestions" disabled={!pantryReady}>
        <legend className="sr-only">Common ingredients to avoid</legend>
        {suggestedGroups.map(({ id, label }) => {
          const checked = preferences.groups.includes(id);
          const Icon = checked ? Check : Plus;
          return (
            <label className="avoid-chip" key={id}>
              <input type="checkbox" checked={checked} onChange={event => setGroup(id, event.target.checked)} />
              <span><Icon aria-hidden="true" size={14} />{label}</span>
            </label>
          );
        })}
      </fieldset>

      <div className="avoid-picker">
        <label htmlFor={searchId}>Find another ingredient</label>
        <div className="avoid-search">
          <Search aria-hidden="true" size={16} />
          <input ref={searchInput} id={searchId} type="search" value={query} autoComplete="off"
            placeholder="e.g. pork belly or sayote" disabled={!pantryReady}
            onChange={event => setQuery(event.target.value)} />
        </div>
        {search && (shownResults.length || moreGroups.length ? (
          <ul className="avoid-results" aria-label="Matching ingredients">
            {moreGroups.map(({ id, label }) => (
              <li key={id}>
                <button type="button" aria-label={"Exclude " + label} onClick={() => {
                  setGroup(id, true);
                  selectMatch(label);
                }}>
                  {label}<Plus aria-hidden="true" size={15} />
                </button>
              </li>
            ))}
            {shownResults.map(({ name }) => {
              const english = englishPantryName(name);
              const translated = english.toLowerCase() !== name.toLowerCase();
              return (
                <li key={name}>
                  <button type="button" aria-label={"Exclude " + name + (translated ? " (" + english + ")" : "")}
                    onClick={() => {
                      setIngredient(name, true);
                      selectMatch(name);
                    }}>
                    <span>{name}{translated && <small>{english}</small>}</span>
                    <Plus aria-hidden="true" size={15} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : <p className="avoid-hint">No new matches.</p>)}
        {shownResults.length < results.length && <p className="avoid-hint">Type more to narrow the results.</p>}
      </div>

      {!!(pickedGroups.length || preferences.ingredients.length) && (
        <ul className="avoid-picks" aria-label="Other exclusions">
          {pickedGroups.map(({ id, label }) => (
            <li key={id}>
              <button type="button" aria-label={"Remove " + label + " exclusion"} onClick={() => {
                searchInput.current?.focus({ preventScroll: true });
                setGroup(id, false);
              }}>
                {label}<X aria-hidden="true" size={14} />
              </button>
            </li>
          ))}
          {preferences.ingredients.map(name => (
            <li key={name}>
              <button type="button" aria-label={"Remove " + name + " exclusion"} onClick={() => {
                searchInput.current?.focus({ preventScroll: true });
                setIngredient(name, false);
              }}>
                {name}<X aria-hidden="true" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="avoid-hint">Groups match known ingredient names. Check food labels for allergens.</p>
      <span className="sr-only" role="status">{announcement}</span>
    </div>
  );
}

