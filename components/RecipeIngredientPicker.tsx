import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Plus, Search, X } from "lucide-react";
import { englishPantryName, stickerPath } from "@/lib/pantry-stickers";

type Props = {
  options: ReadonlyMap<string, string>;
  included: ReadonlySet<string>;
  onAdd: (names: string[], clickDetail: number) => void;
  onBack: () => void;
};

export function RecipeIngredientPicker({ options, included, onAdd, onBack }: Props) {
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState(() => new Map<string, string>());
  const searchInput = useRef<HTMLInputElement>(null);
  const selectedList = useRef<HTMLUListElement>(null);
  const previousCount = useRef(0);
  const search = query.trim().toLocaleLowerCase("fil");
  const names = Array.from(options.values());
  const exact = options.get(search) ?? names.find((name) => englishPantryName(name).toLowerCase() === search);
  const alreadyIncluded = included.has(exact?.toLocaleLowerCase("fil") ?? search);
  const choices = names.filter((name) =>
    !included.has(name.toLocaleLowerCase("fil")) &&
    (name.toLocaleLowerCase("fil").includes(search) || englishPantryName(name).toLowerCase().includes(search)),
  );
  if (search && !exact && !alreadyIncluded && !(query.trim() in Object.prototype)) {
    choices.push(selection.get(search) ?? query.trim());
  }

  useEffect(() => {
    const list = selectedList.current;
    if (list && selection.size > previousCount.current) list.scrollTop = list.scrollHeight;
    previousCount.current = selection.size;
  }, [selection.size]);

  function toggle(name: string) {
    const key = name.toLocaleLowerCase("fil");
    setSelection((current) => {
      const next = new Map(current);
      if (next.has(key)) next.delete(key);
      else next.set(key, name);
      return next;
    });
  }

  return (
    <section className="recipe-workspace recipe-picker" aria-labelledby="recipe-pick-title">
      <div className="editor-toolbar recipe-panel-heading">
        <h3 id="recipe-pick-title" tabIndex={-1}>Add Ingredients</h3>
        <button type="button" className="recipe-return" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" /> Back to recipe
        </button>
      </div>
      <div className="recipe-search" role="search" aria-label="Ingredient search">
        <label htmlFor="recipe-search" className="sr-only">Search ingredients</label>
        <Search size={17} aria-hidden="true" />
        <input id="recipe-search" ref={searchInput} type="search" placeholder="Search ingredients" maxLength={80}
          value={query} onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Escape") {
              event.preventDefault();
              onBack();
              return;
            }
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (!search || alreadyIncluded) return;
            const name = exact ?? choices[0];
            if (name && !selection.has(name.toLocaleLowerCase("fil"))) toggle(name);
            event.currentTarget.select();
          }} />
      </div>
      <div className="recipe-selection" role="group" aria-label="Selected ingredients">
        <span className="sr-only" role="status">
          {selection.size} {selection.size === 1 ? "ingredient" : "ingredients"} selected
        </span>
        {selection.size ? (
          <ul ref={selectedList} className="editor-scroll recipe-selection-items">
            {Array.from(selection, ([key, name]) => (
              <li key={key}>
                <button type="button" className="recipe-selection-chip" aria-label={`Remove ${name} from selection`}
                  onClick={(event) => {
                    toggle(name);
                    if (event.detail === 0) searchInput.current?.focus({ preventScroll: true });
                  }}>
                  <Image src={stickerPath(name)} alt="" width={20} height={20} unoptimized />
                  <span>{name}</span><X size={13} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : <span className="recipe-selection-empty">Select ingredients below</span>}
        <button type="button" className="editor-action editor-action-add" disabled={!selection.size}
          onClick={(event) => onAdd(Array.from(selection.values()), event.detail)}>
          <Plus size={16} aria-hidden="true" /> Add
        </button>
      </div>
      <ul className="editor-scroll recipe-choices" aria-label="Available ingredients">
        {choices.map((name) => {
          const key = name.toLocaleLowerCase("fil");
          const selected = selection.has(key);
          return (
            <li key={key}>
              <button type="button" aria-pressed={selected} onClick={() => toggle(name)}>
                <Image src={stickerPath(name)} alt="" width={32} height={32} unoptimized />
                <span>{options.has(key) ? name : `“${name}” (custom)`}</span>
                {selected ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
      {!choices.length && <p className="recipe-picker-empty">
        {alreadyIncluded ? "This ingredient is already in your recipe." : "Type a name to add your own ingredient."}
      </p>}
    </section>
  );
}
