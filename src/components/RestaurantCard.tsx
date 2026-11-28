"use client";
import { useState } from "react";
import { LEVELS, levelOf, type Restaurant, type RestaurantInput } from "@/lib/types";
import { RestaurantForm } from "./RestaurantForm";

type Props = {
  r: Restaurant;
  onEdit: (patch: Partial<Restaurant>) => void;
  onMove: () => void;
  onRemove: () => void;
  readOnly?: boolean; // visitors can look, but not change anything
  privateNote?: string | null; // the owner's own note; null when not available
  onPrivateNote?: (note: string) => void;
  showStatus?: boolean; // label the card with its list (used on the "All" tab)
};

const mapsUrl = (r: Restaurant) =>
  r.mapsUrl || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([r.name, r.address, "Portugal"].filter(Boolean).join(", "));

export function RestaurantCard({ r, onEdit, onMove, onRemove, readOnly = false, showStatus = false, privateNote = null, onPrivateNote }: Props) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [note, setNote] = useState(r.note);
  const level = levelOf(r);
  const [pnote, setPnote] = useState(privateNote ?? "");

  if (editing) {
    return (
      <li className="row">
        <RestaurantForm
          initial={r}
          defaultStatus={r.status}
          onSave={(v: RestaurantInput) => { onEdit(v); setNote(v.note); setEditing(false); }}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  // Street on the first line; postcode and town on the second, so the address never breaks mid-way.
  const split = r.address.match(/^(.*?),\s*(\d{4}(?:-\d{3})?\b.*)$/);
  const street = split ? split[1] : "";
  const rest = split ? split[2] : r.address;

  return (
    <li className="row">
      <div className="rowtop">
        <div className="info">
          {showStatus && <span className={`statuspill ${r.status}`}>{r.status === "want" ? "Wish list" : "Been there"}</span>}
          <h3 className="name">{r.name}</h3>
          {(r.flag || r.cuisine) && (
            <p className="meta">
              {r.flag && <span className="flag" aria-hidden="true">{r.flag}</span>}
              {r.flag && r.cuisine && " · "}
              {r.cuisine}
            </p>
          )}
          <p className="meta">
            {street && <>{street}<br /></>}
            {rest && <>{rest} · </>}
            <a href={mapsUrl(r)} target="_blank" rel="noopener noreferrer">Map</a>
          </p>
        </div>
        {!readOnly && <div className="actions">
          <button className={`btn ${r.status === "want" ? "been" : "want"}`} onClick={onMove}>
            {r.status === "want" ? "✓ I've been" : "Back to wish list"}
          </button>
          <button className="btn quiet" onClick={() => setEditing(true)}>Edit</button>
          {confirming ? (
            <span className="confirm">
              <button className="btn danger" onClick={onRemove}>Delete</button>
              <button className="btn quiet" onClick={() => setConfirming(false)}>Keep</button>
            </span>
          ) : (
            <button className="btn quiet" onClick={() => setConfirming(true)} aria-label={`Delete ${r.name}`}>Delete</button>
          )}
        </div>}
      </div>

      <div className="extra">
        <div className="ratingline">
          {r.status === "been" && !readOnly && (
            <span className="levels" role="group" aria-label="Your rating">
              {LEVELS.map((name, i) => (
                <button key={name} type="button" className={`level${level === i + 1 ? " on" : ""}`} aria-pressed={level === i + 1}
                  onClick={() => onEdit({ level: level === i + 1 ? 0 : i + 1 })}>{name}</button>
              ))}
            </span>
          )}
          {r.status === "been" && readOnly && level > 0 && <span className="level on static">{LEVELS[level - 1]}</span>}
          {(r.status === "want" || (readOnly && level === 0)) && <span className="unrated">Not rated yet</span>}
          {r.price > 0 && <span className="price" aria-label={`Price ${r.price} of 4`}>{"€".repeat(r.price)}</span>}
        </div>
        {(!readOnly || r.note) && <input
          id={`note-${r.id}`}
          readOnly={readOnly}
          className="note"
          aria-label={`Notes about ${r.name}`}
          maxLength={500}
          value={note}
          placeholder={readOnly ? "" : (r.status === "want" ? "Public note: why go? Who recommended it?" : "Public note: what did you eat? Would you go back?")}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => { if (!readOnly && note !== r.note) onEdit({ note }); }}
        />}
        {!readOnly && privateNote !== null && onPrivateNote && <input
          id={`pnote-${r.id}`}
          className="note private"
          aria-label={`Private note about ${r.name}, only you can see it`}
          maxLength={1000}
          value={pnote}
          placeholder="🔒 Private note, only you see this"
          onChange={(e) => setPnote(e.target.value)}
          onBlur={() => { if (pnote !== privateNote) onPrivateNote(pnote); }}
        />}
      </div>
    </li>
  );
}
