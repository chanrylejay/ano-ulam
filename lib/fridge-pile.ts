import { footprintResolution, fridgeFootprints, type Footprint } from "./fridge-footprints.ts";
import type { FridgeDrop } from "./fridge-drops.ts";
import { stickerPath } from "./pantry-stickers.ts";

export function stickerFootprint(name: string) {
  const file = stickerPath(name).split("/").pop()!;
  return fridgeFootprints[file] ?? fridgeFootprints["custom-ingredient.webp"];
}

type Position = { left: number; bottom: number };
type Contact = Position & { stable: boolean; lean: number };
const clearance = 2;

function artworkCenter({ lower, upper }: Footprint) {
  let area = 0;
  let moment = 0;
  for (let col = 0; col < upper.length; col++) {
    const ink = upper[col] - lower[col];
    area += ink;
    moment += ink * (col + .5);
  }
  return moment / area;
}

// Interpolate between painted columns to keep subpixel shifts from changing the
// contact height in whole silhouette pixels.
function outlineAt(upper: number[], outline: number[], sample: number) {
  const col = Math.floor(sample);
  if (upper[col] && upper[col + 1]) {
    return outline[col] + (outline[col + 1] - outline[col]) * (sample - col);
  }
  const nearest = Math.round(sample);
  return upper[nearest] ? outline[nearest] : null;
}

function traceSlide(start: Contact, direction: number, wall: number, unit: number, contactAt: (left: number) => Contact) {
  const track = [start];
  let lowest = 0;
  while (true) {
    const left = Math.max(0, Math.min(wall, start.left + direction * track.length));
    if (left === track[track.length - 1].left) break;
    const contact = contactAt(left);
    // A rise larger than the outline's sampling error blocks the slide.
    if (contact.bottom > track[lowest].bottom + 2 * unit) break;
    track.push(contact);
    if (contact.bottom < track[lowest].bottom) lowest = track.length - 1;
    if (contact.stable && contact.bottom <= Math.min(start.bottom, track[lowest].bottom + .5 * unit)) return track;
  }
  return track.slice(0, lowest + 1);
}

function settle(start: Contact, wall: number, unit: number, contactAt: (left: number) => Contact) {
  if (start.stable) return [start];
  const direction = start.lean || (start.left * 2 < wall ? 1 : -1);
  const downhill = traceSlide(start, direction, wall, unit, contactAt);
  const landed = downhill[downhill.length - 1];
  if (start.lean && landed.stable) return downhill;
  const other = traceSlide(start, -direction, wall, unit, contactAt);
  const alternate = other[other.length - 1];
  if (landed.stable !== alternate.stable) return landed.stable ? downhill : other;
  // When neither side has a clear path out, the low point is wedged in the outline.
  return alternate.bottom < landed.bottom ? other : downhill;
}

// Keep the bends in the contact path the animation needs to clear the artwork.
function contactPath(track: Position[], tolerance: number) {
  const path = [track[0]];
  function addBends(start: number, end: number) {
    const first = track[start], last = track[end];
    let bend = -1;
    let deviation = tolerance;
    for (let i = start + 1; i < end; i++) {
      const fraction = (track[i].left - first.left) / (last.left - first.left);
      const line = first.bottom + (last.bottom - first.bottom) * fraction;
      const error = Math.abs(track[i].bottom - line);
      if (error > deviation) {
        bend = i;
        deviation = error;
      }
    }
    if (bend === -1) {
      path.push(last);
    } else {
      addBends(start, bend);
      addBends(bend, end);
    }
  }
  if (track.length > 1) addBends(0, track.length - 1);
  return path.map(({ left, bottom }) => ({ left, bottom: bottom + clearance }));
}

function clampedLeft(x: number, width: number, size: number) {
  return Math.max(0, Math.min(width - size, x * width - size / 2));
}

export function rememberFridgePositions(drops: FridgeDrop[], width: number, size: number): FridgeDrop[] {
  if (!(width > 0 && size > 0)) return drops;
  const { pieces } = layOutFridge(drops, width, size);
  return drops.map((drop, index) => {
    const { left } = pieces[index];
    if (drop.restingX === undefined && Math.abs(left - clampedLeft(drop.x, width, size)) <= .5) return drop;
    return { ...drop, restingX: Math.min(1, (left + size / 2) / width) };
  });
}

export function layOutFridge(drops: FridgeDrop[], width: number, size: number) {
  const surface = new Float64Array(Math.ceil(width));
  const contacts = new Float64Array(Math.ceil(size));
  const unit = size / footprintResolution;
  const wall = Math.max(0, width - size);
  let height = 0;
  const pieces = drops.map(({ name, x, restingX }) => {
    const shape = stickerFootprint(name);
    const centerOffset = artworkCenter(shape) * unit;
    const released = clampedLeft(restingX ?? x, width, size);
    function sampleLower(left: number) {
      const start = Math.ceil(left - .5);
      const samples = new Float64Array(Math.ceil(left + size - .5) - start);
      for (let i = 0; i < samples.length; i++) {
        const lower = outlineAt(shape.upper, shape.lower, (start + i + .5 - left) / unit - .5);
        samples[i] = lower === null ? Infinity : lower * unit;
      }
      return samples;
    }

    // One-pixel moves reuse the same samples. The clamped walls may have a
    // different subpixel alignment.
    const releasedSamples = sampleLower(released);
    let leftWallSamples: Float64Array | undefined;
    let rightWallSamples: Float64Array | undefined;

    function contactAt(left: number): Contact {
      let samples = releasedSamples;
      if (left === 0 && left !== released) samples = leftWallSamples ??= sampleLower(left);
      if (left === wall && left !== released) samples = rightWallSamples ??= sampleLower(left);
      const start = Math.ceil(left - .5);
      const count = Math.min(surface.length - start, samples.length);
      let bottom = 0;
      let previous = -Infinity;
      for (let i = 0; i < count; i++) {
        const contact = surface[start + i] - samples[i];
        // A single grazing pixel can miss the resampled outline.
        const pair = Math.min(contact, previous);
        contacts[i] = pair;
        bottom = Math.max(bottom, pair);
        previous = contact;
      }
      if (bottom === 0) return { left, bottom, stable: true, lean: 0 };
      let first = Infinity, last = -Infinity;
      const threshold = bottom - 1.5 * unit;
      for (let i = 0; i < count; i++) {
        if (contacts[i] < threshold) continue;
        first = Math.min(first, start + i);
        last = start + i;
      }
      const center = left + centerOffset;
      const supportedLeft = first <= center - 3 * unit;
      const supportedRight = last >= center + 3 * unit;
      const braced = (left === 0 && last > center) || (left === wall && first < center);
      const lean = last < center ? 1 : first > center ? -1 : 0;
      return { left, bottom, stable: braced || (supportedLeft && supportedRight), lean };
    }

    const path = contactPath(settle(contactAt(released), wall, unit, contactAt), unit);
    const { left, bottom } = path[path.length - 1];
    const start = Math.max(0, Math.ceil(left - .5));
    const stop = Math.min(surface.length, Math.ceil(left + size - .5));
    for (let col = start; col < stop; col++) {
      const upper = outlineAt(shape.upper, shape.upper, (col + .5 - left) / unit - .5);
      if (upper !== null) surface[col] = Math.max(surface[col], bottom - clearance + upper * unit);
    }
    height = Math.max(height, bottom + size + clearance);
    return { name, left, bottom, pad: shape.pad * unit, tilt: shape.tilt, path };
  });
  return { height, pieces };
}

export function fitFridgePile(drops: FridgeDrop[], width: number, maxSize: number, height: number) {
  let size = maxSize;
  let pile = layOutFridge(drops, width, size);
  while (pile.height > height && size > 1) {
    size = Math.max(1, Math.floor(size * Math.min(.94, Math.sqrt(height / pile.height))));
    pile = layOutFridge(drops, width, size);
  }
  return { ...pile, size };
}
