import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site-metadata";

export const metadata = pageMetadata("/prices", "Presyo Ngayon | Philippine Market Prices",
  "Check Philippine market prices by region, search for ingredients and see the date of the latest available market report.");

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
