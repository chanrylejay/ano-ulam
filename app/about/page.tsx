import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronDown, Github, Globe } from "lucide-react";
import { Footer } from "@/components/Footer";
import { KitchenPageHeader } from "@/components/KitchenPageHeader";
import "./about.css";
import { pageMetadata } from "@/lib/site-metadata";

export const metadata = pageMetadata("/about", "About the Project",
  "Learn how Ma, Ano Ulam? helps Filipino families plan affordable meals, where market estimates come from and how your kitchen data is stored.");

export default function AboutPage() {
  return (
    <div className="k-app min-h-screen bg-gradient-to-b from-amber-50 to-orange-50" lang="en">
      <KitchenPageHeader title={<>ma, <em>Ano ulam?</em></>} variant="pot"
        detail={<><BookOpen size={15} aria-hidden="true" /> About the project</>}
        art={<Image src="/recipe-editor/kaldero.webp" alt="" width={160} height={110} unoptimized />}
      />
      <main id="main-content" tabIndex={-1} className="k-wrap kitchen-paper about-kitchen">
        <section className="about-intro" aria-labelledby="about-mission">
          <h2 id="about-mission">Meal planning for Filipino families</h2>
          <p>What can you cook with what’s already in the fridge, and how much will you need at the palengke? Ma, Ano Ulam? is a free, open-source project built around those two questions.</p>
          <Link className="about-menu" href="/">Explore today’s menu <ArrowRight size={15} aria-hidden="true" /></Link>
        </section>

        <section className="paper-panel about-guide" aria-labelledby="about-how">
          <h2 id="about-how">How your menu works</h2>
          <details open>
            <summary>How are dishes chosen? <ChevronDown size={16} aria-hidden="true" /></summary>
            <div>
              <p>Each day you get up to eight dishes that fit your household. The first pick is the one that costs the least to shop for. Dishes recently featured or cooked take a six-day break.</p>
              <p>Your menu stays put for the day. Adding food to your fridge updates what you still need to buy.</p>
            </div>
          </details>
          <details>
            <summary>Where do the prices come from? <ChevronDown size={16} aria-hidden="true" /></summary>
            <div>
              <p>For NCR, we use the Department of Agriculture’s Daily Price Index. Other covered regions use Bantay Presyo reports compiled by AnoMura. The prices page shows the report date for your region.</p>
              <p>Recipe estimates also use grocery packs and tingi offers. We subtract what you already have and price the amount you can actually buy. You can save your suki’s price in your pantry.</p>
              <nav aria-label="Price sources"><a href="https://www.da.gov.ph/price-monitoring/">DA price monitoring</a><a href="https://anomura.today/data/">AnoMura data</a><Link href="/prices">See market prices</Link></nav>
            </div>
          </details>
          <details>
            <summary>Where is my pantry saved? <ChevronDown size={16} aria-hidden="true" /></summary>
            <div>
              <p>Your pantry starts empty. Ingredients, recipes you edit, local prices and cooking history are saved in this browser. Clearing this site’s data removes them.</p>
              <Link className="paper-link" href="/pantry">Open my pantry</Link>
            </div>
          </details>
        </section>

        <section className="about-maker" aria-labelledby="about-creator">
          <h2 id="about-creator">Behind the project</h2>
          <p>Built by <strong>Chanryle Jay Cagara</strong>, a Filipino developer who wanted to make everyday meal planning easier for Filipino families.</p>
          <nav aria-label="Creator links">
            <a className="paper-action" href="https://github.com/chanrylejay/ano-ulam" target="_blank" rel="noopener noreferrer"><Github size={15} aria-hidden="true" /> Source code</a>
            <a className="paper-action" href="https://chanryle-cagara.vercel.app" target="_blank" rel="noopener noreferrer"><Globe size={15} aria-hidden="true" /> Chanryle’s website</a>
          </nav>
          <details><summary>Built with <ChevronDown size={14} aria-hidden="true" /></summary>
            <p>Next.js, TypeScript, Tailwind CSS, Neon PostgreSQL, DeepSeek and Vercel.</p>
          </details>
        </section>
      </main>
      <Footer english section="about" />
    </div>
  );
}
