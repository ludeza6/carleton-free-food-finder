"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Close, Plus } from "pixelarticons/react";
import { FOOD_SPRITES, SpriteSlot, type FoodSprite } from "@/components/radar/PixelFoodSprites";

const buildings = ["Nideyin\u00e0n", "Teraanga Commons", "Minto Centre", "Canal Building", "Nicol Building", "Azrieli Pavilion", "Loeb Building", "Herzberg Laboratories"];

export default function ReportForm({ onClose, onSubmitted }: {
  onClose?: () => void;
  onSubmitted?: () => void;
}) {
  const [kind, setKind] = useState<FoodSprite | null>(null);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const food = String(data.get("food_type") ?? "").trim() ||
      FOOD_SPRITES.find(([id]) => id === kind)?.[1];
    if (!food) {
      setMessage("Pick a food category or enter a food name.");
      return;
    }

    setSubmitting(true);
    setMessage("");
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(data), food_type: food }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setMessage(body?.error ?? "Could not submit sighting.");
        return;
      }
      form.reset();
      setKind(null);
      setMessage("Sighting posted.");
      onSubmitted?.();
      router.refresh();
    } catch {
      setMessage("Could not connect. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return <form className="radar-form" onSubmit={submit}>
    <div className="radar-form-head"><h2>Drop a sighting</h2>
      {onClose && <button type="button" className="radar-control" aria-label="Close sighting drawer" onClick={onClose}><Close width={20} height={20} aria-hidden="true" /></button>}
    </div>
    <label hidden aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
    <fieldset disabled={submitting}>
      <legend>Food category</legend>
      <div className="radar-picker">
        {FOOD_SPRITES.map(([id, label]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}>
          <SpriteSlot kind={id} /><span>{label}</span>
        </button>)}
      </div>
      <div className="radar-fields">
        <label>Building<input name="building" list="campus-buildings" placeholder="e.g. Nicol Building" required minLength={2} maxLength={120} /></label>
        <datalist id="campus-buildings">{buildings.map((building) => <option key={building} value={building} />)}</datalist>
        <label>Room <small>optional</small><input name="room" placeholder="e.g. 3020" maxLength={80} /></label>
        <label>Food name <small>optional with category</small><input name="food_type" placeholder="e.g. Margherita pizza" maxLength={120} /></label>
        <label>Amount left<select name="quantity" defaultValue="some">
          <option value="lots">Lots available</option><option value="some">Some available</option><option value="almost_gone">Almost gone</option>
        </select></label>
        <label className="radar-wide">Notes <small>optional</small><textarea name="notes" rows={2} maxLength={1000} placeholder="e.g. On the table by the elevators" /></label>
      </div>
      <div className="radar-form-submit">
        <button type="submit" className="radar-action"><Plus width={18} height={18} aria-hidden="true" />{submitting ? "Posting..." : "Post sighting"}</button>
        {message && <p role="status">{message}</p>}
      </div>
    </fieldset>
  </form>;
}
