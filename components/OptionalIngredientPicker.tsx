"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { showQty, type Need, type PersonalIngredient } from "@/lib/basket";
import { englishPantryName, stickerPath } from "@/lib/pantry-stickers";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "./ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

export function OptionalIngredientPicker({ catalog, excluded, multiplier, onAdd }: {
  catalog: ReadonlyMap<string, Need>;
  excluded: ReadonlySet<string>;
  multiplier: number;
  onAdd: (ingredient: PersonalIngredient) => void;
}) {
  const [open, setOpen] = useState(false);
  const choices = open ? Array.from(catalog.values())
    .filter(need => !excluded.has(need.name))
    .sort((a, b) => a.name.localeCompare(b.name, "fil")) : [];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="optional-picker-trigger" lang="en">
          <span className="optional-picker-plus" aria-hidden="true"><Plus size={14} /></span>
          <span>Add optional ingredient</span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={12} className="optional-picker-panel p-0"
        aria-label="Choose an optional ingredient" lang="en">
        <Command label="Search ingredients" loop>
          <CommandInput placeholder="Search ingredients" />
          <CommandList>
            <CommandEmpty>No matching ingredients</CommandEmpty>
            <CommandGroup>
              {choices.map(need => {
                const qty = need.qty || (need.unit === "g" ? 100 : need.unit === "ml" ? 15 : 1);
                return (
                  <CommandItem key={need.name} value={need.name} keywords={[englishPantryName(need.name)]}
                    onSelect={() => { onAdd({ name: need.name, qty }); setOpen(false); }}>
                    <Image src={stickerPath(need.name)} alt="" width={22} height={22} unoptimized />
                    <span>{need.name}</span><small>{showQty(qty * multiplier, need.unit, "en")}</small>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
