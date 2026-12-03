"use client";

import Image from "next/image";
import { Check, Copy, Download, Share2 } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { marketBrand, marketWordmark, receiptText, type MarketReceipt } from "@/lib/market-receipt";
import { stickerPath } from "@/lib/pantry-stickers";
import "./market-checkout.css";

type ReceiptImage = { file: File; url: string };

export function MarketCheckout({ receipt }: { receipt: MarketReceipt }) {
  const paperId = useId();
  const paper = useRef<HTMLElement>(null);
  const manualText = useRef<HTMLTextAreaElement>(null);
  const [feedback, setFeedback] = useState("");
  const [manualCopy, setManualCopy] = useState(false);
  const [images, setImages] = useState<ReceiptImage[]>([]);
  const [imageError, setImageError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [downloads, setDownloads] = useState(false);
  const [sharing, setSharing] = useState(false);
  const plainText = receiptText(receipt);

  // Prepare files before the share tap: awaiting a render inside the tap can lose native share activation.
  useEffect(() => {
    let active = true;
    const urls: string[] = [];
    import("./receipt-image").then(module => module.receiptImages(receipt)).then(files => {
      if (!active) return;
      setImages(files.map(file => {
        const url = URL.createObjectURL(file);
        urls.push(url);
        return { file, url };
      }));
    }).catch(() => { if (active) setImageError(true); });
    return () => { active = false; urls.forEach(url => URL.revokeObjectURL(url)); };
  }, [receipt, attempt]);

  const copyText = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(plainText);
      setManualCopy(false);
      setFeedback("List copied.");
    } catch {
      setManualCopy(true);
      setFeedback("Select and copy the text below.");
    }
  }, [plainText]);

  useEffect(() => {
    const target = paper.current;
    function run(event: Event) {
      if ((event as Event & { command: string }).command === "--copy") void copyText();
    }
    target?.addEventListener("command", run);
    return () => target?.removeEventListener("command", run);
  }, [copyText]);

  useEffect(() => {
    if (manualCopy) { manualText.current?.focus(); manualText.current?.select(); }
  }, [manualCopy]);

  useEffect(() => {
    if (feedback !== "List copied.") return;
    const timer = window.setTimeout(() => setFeedback(""), 2600);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function shareImage() {
    if (imageError) { setImageError(false); setFeedback(""); setAttempt(value => value + 1); return; }
    if (!images.length || sharing) return;
    setDownloads(false);
    setFeedback("");
    const files = images.map(image => image.file);
    try {
      if (navigator.share && navigator.canShare?.({ files })) {
        setSharing(true);
        await navigator.share({ files });
      } else if (images.length === 1) {
        const link = document.createElement("a");
        link.href = images[0].url;
        link.download = files[0].name;
        link.click();
        setFeedback("Image downloaded. It’s ready to attach to a message.");
      } else {
        setDownloads(true);
        setFeedback("Download the pages to share your full list.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setDownloads(true);
        setFeedback("Sharing is unavailable here. Download the image to send it.");
      }
    } finally { setSharing(false); }
  }

  return <>
    <div className="market-cart-body checkout-body">
      <article className="checkout-paper" ref={paper} id={paperId} aria-label="Shopping list estimate">
        <div className="checkout-brand">
          <Image src={marketWordmark} width={127} height={60} alt={marketBrand} unoptimized />
          <span className="checkout-stickers" aria-hidden="true">
            {["Pechay", "Kamatis"].map(name => <Image key={name} src={stickerPath(name)} width={56} height={56} alt="" unoptimized />)}
          </span>
        </div>
        <div className="checkout-content">
          <p className="checkout-meta"><time dateTime={receipt.day}>{receipt.date}</time>
            <span>{receipt.count} {receipt.count === 1 ? "item" : "items"}</span></p>
          <ul className="checkout-items" role="list" aria-label="Ingredients">{receipt.items.map(item =>
            <li key={item.key}><strong>{item.name}</strong><span>{item.quantity}</span><b>{item.price}</b></li>
          )}</ul>
        </div>
        <div className="checkout-total"><span>{receipt.label}</span><strong>{receipt.total}</strong>
          {receipt.note && <small>{receipt.note}</small>}
        </div>
      </article>
    </div>
    <footer className="checkout-footer">
      <div className="checkout-actions">
        <button type="button" className="secondary" {...{ command: "--copy", commandfor: paperId }}
          onClick={() => { if (!("CommandEvent" in window)) void copyText(); }}>
          {feedback === "List copied." ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />} Copy text
        </button>
        <button type="button" className="primary" disabled={(!images.length && !imageError) || sharing} onClick={() => void shareImage()}>
          <Share2 size={17} aria-hidden="true" />{imageError ? "Retry image" : images.length ? "Share image" : "Preparing image…"}
        </button>
      </div>
      <p className="checkout-feedback" role="status">{imageError ? "Couldn’t create the image. You can retry or copy the list." : feedback}</p>
      {manualCopy && <textarea className="checkout-copy-field" ref={manualText} readOnly rows={3} aria-label="Shopping list text" value={plainText} />}
      {downloads && <div className="checkout-downloads">{images.map(({ file, url }, index) =>
        <a key={file.name} download={file.name} href={url}><Download size={15} aria-hidden="true" />
          {images.length === 1 ? "Download image" : "Page " + (index + 1)}</a>
      )}</div>}
    </footer>
  </>;
}
