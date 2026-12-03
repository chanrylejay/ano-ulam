import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site-metadata";

export const metadata = pageMetadata("/ulam", "Lahat ng Ulam | Filipino Recipe Collection",
  "Browse Filipino ulam recipes by dish or ingredient. Find cooking steps and estimate what you need to buy for your household.");

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
