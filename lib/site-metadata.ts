import type { Metadata } from "next";

export const siteUrl = "https://maanoulam.com";
export const siteName = "Ma, Ano Ulam?";

export function pageMetadata(path: string, title: string, description: string, options: {
  image?: string;
  imageAlt?: string;
  personal?: boolean;
} = {}): Metadata {
  const url = new URL(path, siteUrl).href;
  const image = {
    url: new URL(options.image || "/share-card.png", siteUrl).href,
    alt: options.imageAlt || "Ma, Ano Ulam? · Filipino recipes and meal planning",
    ...(options.image ? {} : { width: 1200, height: 630 }),
  };
  const fullTitle = path === "/" ? `${siteName} | Murang Ulam at Filipino Recipes` : `${title} | ${siteName}`;
  return {
    title: fullTitle,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName, locale: "fil_PH", url, title: fullTitle, description, images: [image] },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image] },
    ...(options.personal ? { robots: { index: false, follow: true } } : {}),
  };
}

export function jsonLd(data: object) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
