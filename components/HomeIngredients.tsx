import { ArrowRight } from "lucide-react";
import { pesos, showQty, type Basket } from "@/lib/basket";

type Props = {
  basket: Basket;
  receiptHref: string;
  open: boolean;
};

export function HomeIngredients({ basket, receiptHref, open }: Props) {
  return (
    <section id="mast-sangkap-panel" className="mast-ingredient-detail" aria-labelledby="mast-sangkap-toggle" hidden={!open}>
      <ul>
        {basket.rows.map((row) => (
          <li key={row.name}>
            <span>{row.name} <small>{showQty(row.qty, row.unit)}</small></span>
            <strong>{row.shortage === 0 ? "Meron na" : row.cents === null ? "Walang presyo" : pesos(row.cents)}</strong>
          </li>
        ))}
      </ul>
      <p className="mast-total">
        Tantiyang bibilhin <strong>{basket.cents === null ? "Kulang ang presyo" : pesos(basket.cents)}</strong>
      </p>
      <a className="mast-receipt" href={receiptHref}>
        Buong kuwenta <ArrowRight aria-hidden="true" />
      </a>
    </section>
  );
}
