export type FridgeDrop = { name: string; x: number; restingX?: number };

// A tap or an ingredient already in the pantry gets a repeatable, unsnapped spot.
export function defaultFridgeX(name: string) {
  let hash = 2166136261;
  for (let i = 0; i < name.length; i++) hash = Math.imul(hash ^ name.charCodeAt(i), 16777619);
  return .07 + .86 * ((hash >>> 0) / 4294967296);
}

export function fridgeDropsFor(names: string[], saved: unknown): FridgeDrop[] {
  const unplaced = new Set(names);
  const drops: FridgeDrop[] = [];
  if (Array.isArray(saved)) {
    for (const drop of saved) {
      if (drop && Number.isFinite(drop.x) && drop.x >= 0 && drop.x <= 1 && unplaced.delete(drop.name)) {
        const savedDrop: FridgeDrop = { name: drop.name, x: drop.x };
        if (Number.isFinite(drop.restingX) && drop.restingX >= 0 && drop.restingX <= 1) {
          savedDrop.restingX = drop.restingX;
        }
        drops.push(savedDrop);
      }
    }
  }
  unplaced.forEach(name => drops.push({ name, x: defaultFridgeX(name) }));
  return drops;
}
