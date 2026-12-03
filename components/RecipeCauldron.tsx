"use client";

import { useId } from "react";
import { stickerPath } from "@/lib/pantry-stickers";

export type IngredientDrop = { key: number; name: string };

function IngredientSplash({ name, waterId, onSettled }: { name: string; waterId: string; onSettled: () => void }) {
  return (
    <g className="kaldero-reaction">
      <g clipPath={`url(#${waterId})`}>
        <g transform="translate(149 143)">
          <g className="kaldero-drop">
            <image className="kaldero-ingredient" href={stickerPath(name)} x="-52" y="-102" width="104" height="104" />
          </g>
        </g>
      </g>
      <g transform="translate(149 143)">
        <ellipse className="kaldero-wave" rx="36" ry="8" fill="none" stroke="#fff1b5" strokeWidth="3" onAnimationEnd={onSettled} />
        <g fill="#ffe5a0">
          <circle className="kaldero-splash splash-left" r="2.9" />
          <circle className="kaldero-splash splash-right" r="3.5" />
          <circle className="kaldero-splash splash-center" r="2" />
        </g>
      </g>
    </g>
  );
}

export default function RecipeCauldron({ drops, onSettled }: {
  drops: IngredientDrop[];
  onSettled: (key: number) => void;
}) {
  const id = useId();
  return (
    <svg className="recipe-pot-scene" data-adding={drops.length > 0 || undefined} viewBox="0 -120 360 420" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={id + "-water"}><path d="M0 -160H360V128Q180 160 0 128Z" /></clipPath>
        <clipPath id={id + "-ladle"}><rect x="-25" y="-130" width="50" height="134" /></clipPath>
      </defs>
      <ellipse cx="180" cy="289" rx="98" ry="7" fill="#775337" opacity=".16" />
      <image href="/recipe-editor/kaldero.webp" x="16" y="76" width="328" height="216" />
      <g className="kaldero-steam" fill="none" stroke="#977651" strokeWidth="3.5" strokeLinecap="round">
        <path d="M119 100c13-15-9-21 4-40" />
        <path d="M150 86c-7-11 8-19 6-33" />
      </g>
      {drops.map(({ key, name }) => (
        <IngredientSplash key={key} name={name} waterId={id + "-water"} onSettled={() => onSettled(key)} />
      ))}
      <g transform="translate(190 135)">
        <g className="kaldero-stir">
          <g className="kaldero-depth">
            <ellipse cx="0" cy="3" rx="17" ry="3" fill="none" stroke="#ffdc79" strokeWidth="1.5" opacity=".8" />
            <g className="kaldero-ladle">
              <g className="kaldero-gentle" clipPath={`url(#${id}-ladle)`}>
                <image href="/recipe-editor/sandok.webp" x="-18" y="-120" width="36" height="136" />
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
