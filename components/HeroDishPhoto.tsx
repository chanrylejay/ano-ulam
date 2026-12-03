import Image from "next/image";
import type { DishPhoto } from "@/lib/dish-photos";

export function HeroDishPhoto({ recipeId, photo }: { recipeId?: string; photo: DishPhoto }) {
  return (
    <figure className="mast-photo" data-dish={recipeId}>
      <Image
        src={photo.src}
        alt=""
        fill
        sizes="(max-width: 18rem) 60vw, (max-width: 56rem) 30vw, min(22vw, 24rem)"
        priority
        fetchPriority="high"
        className="mast-photo-img"
      />
      {photo.credit && <figcaption>{photo.credit}</figcaption>}
    </figure>
  );
}
