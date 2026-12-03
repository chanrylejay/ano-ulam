// Generated dish photos use content-hashed URLs for immutable caching.
export interface DishPhoto {
  src: string;
  credit?: string;
}

export const DISH_PHOTOS: Record<string, DishPhoto> = {
  "adobong-manok": { src: "/dishes/adobong-manok-e5d4996744.webp" },
  "sinigang-na-baboy": { src: "/dishes/sinigang-na-baboy-ca435e3b5c.webp" },
  "kare-kare": { src: "/dishes/kare-kare-e0c4106fa9.webp" },
  "tinolang-manok": { src: "/dishes/tinolang-manok-5bb24c1200.webp" },
  "lechon-kawali": { src: "/dishes/lechon-kawali-7181afef58.webp" },
  "lumpiang-shanghai": { src: "/dishes/lumpiang-shanghai-507d1a379c.webp" },
  "pork-sisig": { src: "/dishes/pork-sisig-8e7675b258.webp" },
  "nilagang-baboy": { src: "/dishes/nilagang-baboy-def838d0a7.webp" },
  "chicken-afritada": { src: "/dishes/chicken-afritada-28a485eb7a.webp" },
  "pork-menudo": { src: "/dishes/pork-menudo-e267822433.webp" },
  "ginataang-kalabasa": { src: "/dishes/ginataang-kalabasa-c6f1ed6d32.webp" },
  "tortang-talong": { src: "/dishes/tortang-talong-8ef5b4cbba.webp" },
  "pinakbet": { src: "/dishes/pinakbet-5835cd7afd.webp" },
  "giniling-na-baboy": { src: "/dishes/giniling-na-baboy-122125c1f2.webp" },
  "ginisang-sayote": { src: "/dishes/ginisang-sayote-3c867533b9.webp" },
  "pritong-tilapia": { src: "/dishes/pritong-tilapia-ceaec1f908.webp" },
  "ginisang-repolyo-at-manok": { src: "/dishes/ginisang-repolyo-at-manok-fd0e63995d.webp" },
  "sopas": { src: "/dishes/sopas-8adf69c631.webp" },
  "ginisang-ampalaya": { src: "/dishes/ginisang-ampalaya-e9acab5f08.webp" },
  "chicken-caldereta": { src: "/dishes/chicken-caldereta-327eb9bb21.webp" },
  "beef-nilaga": { src: "/dishes/beef-nilaga-388c21a2fc.webp" },
  "ginataang-sitaw-at-kalabasa": { src: "/dishes/ginataang-sitaw-at-kalabasa-54c4a03cda.webp" },
  "ginisang-pechay-at-baboy": { src: "/dishes/ginisang-pechay-at-baboy-ed7e298abc.webp" },
  "ginisang-sayote-at-manok": { src: "/dishes/ginisang-sayote-at-manok-c4d1789c1b.webp" },
  "ginisang-sayote-at-baboy": { src: "/dishes/ginisang-sayote-at-baboy-aa3d458b8d.webp" },
  "pritong-manok": { src: "/dishes/pritong-manok-0f664668a5.webp" },
  "beef-broccoli": { src: "/dishes/beef-broccoli-a9711fcac3.webp" },
  "ginisang-upo": { src: "/dishes/ginisang-upo-8618d306e5.webp" },
  "ginataang-tilapia": { src: "/dishes/ginataang-tilapia-a6cab0b91b.webp" },
  "pritong-bangus": { src: "/dishes/pritong-bangus-770e47013d.webp" },
  "sarciadong-tilapia": { src: "/dishes/sarciadong-tilapia-5737d9ab2c.webp" },
  "pritong-galunggong": { src: "/dishes/pritong-galunggong-f37482d99b.webp" },
  "sarciadong-galunggong": { src: "/dishes/sarciadong-galunggong-f1fcda0f35.webp" },
  "pritong-tamban": { src: "/dishes/pritong-tamban-c1f0bc697b.webp" },
  "tortang-giniling": { src: "/dishes/tortang-giniling-0ca03677a2.webp" },
  "pritong-pork-chop": { src: "/dishes/pritong-pork-chop-b02d6bbab6.webp" },
  "pritong-liempo": { src: "/dishes/pritong-liempo-901b5060a0.webp" },
  "pritong-pakpak-ng-manok": { src: "/dishes/pritong-pakpak-ng-manok-47f3e31330.webp" },
  "adobong-baboy": { src: "/dishes/adobong-baboy-d6743d04ae.webp" },
  "pork-mechado": { src: "/dishes/pork-mechado-5b8e10cb3b.webp" },
  "beef-mechado": { src: "/dishes/beef-mechado-eecb6b4da2.webp" },
  "pork-caldereta": { src: "/dishes/pork-caldereta-6e0f1985a6.webp" },
  "beef-caldereta": { src: "/dishes/beef-caldereta-9efa0a3dee.webp" },
  "chicken-inasal": { src: "/dishes/chicken-inasal-a3014990e9.webp" },
  "inihaw-na-liempo": { src: "/dishes/inihaw-na-liempo-52a99ee0cd.webp" },
  "inihaw-na-bangus": { src: "/dishes/inihaw-na-bangus-5fff0f6f01.webp" },
  "sinigang-na-bangus": { src: "/dishes/sinigang-na-bangus-cee3fd8d5a.webp" },
};

export function dishPhoto(recipeId: string): DishPhoto | undefined {
  return DISH_PHOTOS[recipeId];
}

export function dishPhotoCount(): number {
  return Object.keys(DISH_PHOTOS).length;
}
