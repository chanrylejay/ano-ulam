"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { CalendarDays, ChevronDown, Clipboard, Printer, SlidersHorizontal } from "lucide-react";
import { KitchenPageHeader } from "@/components/KitchenPageHeader";
import { dateAfter } from "@/lib/household";
import { dishPhoto } from "@/lib/dish-photos";
import "./week.css";
import { StartList } from "@/components/DishReceipt";
import { Frame, ServingSelect, DateLabel } from "@/components/KitchenShell";
import { useKitchen } from "@/components/Kitchen";
import Link from "next/link";
import { isSide, sides, type SideId } from "@/lib/recipe-options";
import { previewWeek } from "@/lib/week";
import { pesos, showQty } from "@/lib/basket";

const cookingDate = new Intl.DateTimeFormat("fil-PH", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "Asia/Manila",
});
const weekday = new Intl.DateTimeFormat("fil-PH", { weekday: "short", timeZone: "Asia/Manila" });
function costChange(cents: number) {
  if (cents === 0) return "Parehong halaga";
  return (cents > 0 ? "Dagdag " : "Bawas ") + pesos(Math.abs(cents));
}
export default function Week() {
  const { home, band, update, today, ready, market, error, retry } = useKitchen();
  const [cadence, setCadence] = useState(1),
    [freezer, setFreezer] = useState(false),
    [copied, setCopied] = useState("");
  const [lastEdit, setLastEdit] = useState<{ date: string; cents: number; basis: string } | null>(null);
  const basis = [home.band, home.cap, home.region, market?.date].join("|");
  const plan = useMemo(
    () =>
      ready ? previewWeek(home, today, market?.prices || {}, market?.date || "", cadence, freezer) : null,
    [home, today, ready, market, cadence, freezer],
  );
  const complete = !!plan && plan.trips.every((t) => t.cents !== null);
  const sum = plan?.trips.reduce((s, t) => s + (t.cents || 0), 0) || 0;
  const cookDates = new Map(plan?.days.map((d) => [d.name, d.date]));
  function usedIn(dishes: string[]) {
    return dishes
      .map((name) => {
        const date = cookDates.get(name);
        return date && dishes.length > 1
          ? name + " (" + cookingDate.format(new Date(date + "T12:00:00+08:00")) + ")"
          : name;
      })
      .join(", ");
  }
  function remember(date: string) {
    const day = plan?.days.find((d) => d.date === date);
    setLastEdit(day ? { date, cents: day.cents, basis } : null);
  }
  function setChoice(date: string, id: string) {
    remember(date);
    update((h) => {
      const planChoices = { ...h.planChoices };
      if (id) planChoices[date] = id;
      else delete planChoices[date];
      return { ...h, planChoices };
    });
  }
  function sideSelect(date: string, side?: SideId) {
    return (
      <label>
        Gulay na kasama
        <select
          aria-label={"Gulay na kasama sa " + date}
          value={side || ""}
          onChange={(e) => {
            const id = e.target.value;
            remember(date);
            update((h) => {
              const planSides = { ...h.planSides };
              if (isSide(id)) planSides[date] = id;
              else delete planSides[date];
              return { ...h, planSides };
            });
          }}
        >
          <option value="">Ulam lang</option>
          {Object.entries(sides).map(([id, s]) => (
            <option key={id} value={id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const firstDay = plan?.days[0]?.date || plan?.stoppedDate || today;
  const coverPhoto = dishPhoto(plan?.days[0]?.id || "sopas");
  const cadenceName = cadence === 1 ? "Araw-araw" : cadence === 3 ? "Tuwing 3 araw" : "Lingguhan";

  async function copyPlan() {
    if (!plan) return;
    const dinners = plan.days.map(d => d.date + " · " + d.name + (d.side ? " + " + sides[d.side].name : ""));
    const trips = plan.trips.map(t => [
      t.date,
      ...t.rows.map(row => row.name + " · " + showQty(row.amount, row.unit) + " · " + pesos(row.cents) + " · Para sa " + usedIn(row.dishes)),
    ].join("\n"));
    const text = [dinners.join("\n"), ...trips].join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied("Nakopya ang listahan.");
    } catch {
      setCopied(text);
    }
  }

  return (
    <Frame>
      <KitchenPageHeader title={<>Mga ulam <em>sa linggo</em></>} variant="plate"
        detail={firstDay && <><CalendarDays size={15} aria-hidden="true" />
          <DateLabel day={firstDay} short /> hanggang <DateLabel day={dateAfter(firstDay, 6)} short />
        </>}
        art={coverPhoto && <Image src={coverPhoto.src} width={160} height={160} sizes="128px" alt="" />}
      />
      <main id="main-content" tabIndex={-1} className="k-wrap kitchen-paper week-planner">
        <details className="paper-panel week-preferences">
          <summary><span><SlidersHorizontal size={17} aria-hidden="true" /> Ayusin ang plano</span>
            <small>{band.people} katao · {cadenceName}</small><ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className="week-settings">
            <ServingSelect />
            <div className="week-shopping-settings">
              <label>Dalas ng pamimili
                <select value={cadence} onChange={e => setCadence(Number(e.target.value))}>
                  <option value={1}>Araw-araw</option><option value={3}>Tuwing 3 araw</option><option value={7}>Isang beses sa linggo</option>
                </select>
              </label>
              <label className="week-freezer"><input type="checkbox" checked={freezer} onChange={e => setFreezer(e.target.checked)} /> May freezer para sa karne at isda</label>
            </div>
            <p className="paper-note">Sa plano lang ginagamit ang mga sangkap. Buo pa rin ang laman ng ref mo.</p>
          </div>
        </details>
        {error && !market && <p className="paper-note" role="status">Hindi makuha ang presyo ng palengke. <button className="paper-link" onClick={retry}>Subukan muli</button></p>}
        {!plan ? <p className="paper-panel paper-state" role="status">Kinukuwenta ang menu…</p> : <>
          <section aria-labelledby="week-dinners">
            <div className="week-section-head"><h2 id="week-dinners">Mga hapunan</h2>
              {plan.days.length > 0 && <span className="paper-note">Tantiya kung araw-araw mamimili</span>}
            </div>
            <div className="paper-panel week-agenda">
              {plan.days.map(d => {
                const photo = dishPhoto(d.id);
                const day = new Date(d.date + "T12:00:00+08:00");
                return <div className="week-entry" key={d.date}>
                  <details className="week-dinner">
                    <summary aria-label={[cookingDate.format(day), d.name, d.side && sides[d.side].name, pesos(d.cents), "Palitan ang hapunan"].filter(Boolean).join(", ")}>
                      <time dateTime={d.date} className="week-date">
                        <span>{weekday.format(day)}</span>
                        <strong>{d.date.slice(-2)}</strong>
                      </time>
                      {photo && <Image src={photo.src} width={62} height={62} sizes="48px" className="week-dish-photo" alt="" />}
                      <span className="week-dish-name">{d.name}{d.side && <small>+ {sides[d.side].name}</small>}</span>
                      <strong className="week-cost">{pesos(d.cents)}</strong><ChevronDown className="week-chevron" size={15} aria-hidden="true" />
                    </summary>
                    <div className="week-edit">
                      <label>Palitan ang hapunan
                        <select aria-label={"Ulam para sa " + d.date} value={d.replaced ? "" : home.planChoices[d.date] || ""}
                          onChange={e => setChoice(d.date, e.target.value)}>
                          <option value="">Pinakamurang pagpipilian</option>
                          {d.options.map(o => <option key={o.id} value={o.id}>{o.name} · {pesos(o.cents)}{o.id !== d.id && " · " + costChange(o.cents - d.cents)}</option>)}
                        </select>
                      </label>
                      {sideSelect(d.date, d.side)}
                      {lastEdit?.date === d.date && lastEdit.basis === basis && <p className="paper-note" role="status">{d.name} · {pesos(d.cents)}. {costChange(d.cents - lastEdit.cents)} sa hapunang ito.</p>}
                      <Link className="paper-link" href={"/ulam?ulam=" + encodeURIComponent(d.id) + "#dish-" + encodeURIComponent(d.id)}>Tingnan ang resipe</Link>
                    </div>
                  </details>
                  {d.date === today && (home.planChoices[d.date] || d.side) && <div className="week-start-list"><StartList basket={d.basket} /></div>}
                  {d.replaced && <p className="week-replaced paper-note">May bagong ulam na pasok sa badyet at pantry mo.</p>}
                </div>;
              })}
              {plan.stoppedDate && home.planSides[plan.stoppedDate] && (
                <div className="week-edit">
                  <p>
                    Walang hapunang pasok kasama ang napiling gulay sa <DateLabel day={plan.stoppedDate} />.
                  </p>
                  {sideSelect(plan.stoppedDate, home.planSides[plan.stoppedDate])}
                </div>
              )}
              {plan.stop && (
                <div className="week-stop">
                  <p>
                    {plan.days.length} sa 7 hapunan ang naplano. Para sa{" "}
                    <DateLabel day={plan.stoppedDate} short />,
                    {plan.stop.kind === "budget" ? (
                      " kulang ng " + pesos(plan.stop.short) + " ang badyet sa pinakamurang puwedeng ulam."
                    ) : plan.stop.kind === "rotation" ? (
                      <>
                        {" "}
                        naitampok o naluto na ang mga puwedeng ulam. May babalik{" "}
                        <DateLabel day={plan.stop.available} short />.
                      </>
                    ) : plan.stop.kind === "price" ? (
                      " wala pang presyo ang " + plan.stop.ingredient.toLocaleLowerCase() + "."
                    ) : (
                      " walang tugma sa piniling mga sangkap."
                    )}
                  </p>
                  <Link
                    className="paper-link"
                    href={
                      plan.stop.kind === "budget"
                        ? "/?badyet=1"
                        : plan.stop.kind === "rotation"
                          ? "/ulam"
                          : plan.stop.kind === "price"
                            ? "/pantry?item=" + encodeURIComponent(plan.stop.ingredient) + "&presyo=1"
                            : "/pantry"
                    }
                  >
                    {plan.stop.kind === "budget"
                      ? "Baguhin ang badyet"
                      : plan.stop.kind === "rotation"
                        ? "Tingnan ang mga resipe"
                        : plan.stop.kind === "price"
                          ? "Ilagay ang presyo sa suki"
                          : "Ayusin ang pantry"}
                  </Link>
                </div>
              )}

            </div>
          </section>
          <section aria-labelledby="week-shopping" className="paper-panel week-receipt">
            <div className="week-receipt-head"><div>
              <h2 id="week-shopping">Pamimili</h2>
              {market && <p className="paper-note">Batayang presyo · <DateLabel day={market.date} short /></p>}
            </div><div className="week-total"><small>Tantiyang gastos</small>
              <strong>{!plan.days.length ? "Walang maplanong ulam" : complete ? pesos(sum) : "Kulang ang presyo"}</strong></div>
            </div>
            {plan.trips.map(t => <details className="week-trip" key={t.date}>
              <summary><DateLabel day={t.date} short /><strong>{t.cents === null ? "Kulang ang presyo" : pesos(t.cents)}</strong><ChevronDown className="week-chevron" size={15} aria-hidden="true" /></summary>
              {t.rows.length ? <ul>{t.rows.map(row => <li key={row.name}>
                <div><strong>{row.name}</strong> <span>{showQty(row.amount, row.unit)}</span><small>Para sa {usedIn(row.dishes)}</small></div>
                <b>{pesos(row.cents)}</b>
              </li>)}</ul> : <p className="paper-note">Sapat ang nasa bahay.</p>}
            </details>)}
            {plan.days.length > 0 && <div className="week-receipt-actions">
              <button type="button" className="paper-action" onClick={copyPlan}><Clipboard size={15} aria-hidden="true" /> Kopyahin</button>
              <button type="button" className="paper-action" onClick={() => window.print()}><Printer size={15} aria-hidden="true" /> I-print</button>
            </div>}
            {copied && <p role="status" className="week-copy paper-note">{copied}</p>}
          </section>
        </>}
      </main>
    </Frame>
  );
}
