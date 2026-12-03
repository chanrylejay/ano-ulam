import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site-metadata";

export const metadata = pageMetadata("/linggo", "Plano sa Linggo | Filipino Weekly Meal Planner",
  "Plan a week of Filipino dinners around your household size, what you already have and the cost of your next market trip.");

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
