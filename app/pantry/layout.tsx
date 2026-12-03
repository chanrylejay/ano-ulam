import { pageMetadata } from "@/lib/site-metadata";

export const metadata = pageMetadata("/pantry", "My Fridge and Pantry",
  "Keep track of your ingredients and local prices for your next meal.", { personal: true });

export default function PantryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
