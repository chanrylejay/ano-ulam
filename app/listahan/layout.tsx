import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site-metadata";

export const metadata = pageMetadata("/listahan", "Listahan sa Palengke | Shopping Cart",
  "Build a personal shopping list from your recipes, review estimated costs and share your list.", { personal: true });

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
