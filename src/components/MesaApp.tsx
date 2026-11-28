"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import type { ListStatus, Restaurant } from "@/lib/types";
import { useLists } from "@/lib/useLists";
import { levelOf } from "@/lib/types";
import { districtOf, OTHER } from "@/lib/districts";
import { RestaurantCard } from "./RestaurantCard";
import { RestaurantForm } from "./RestaurantForm";

// The map only works in the browser, so it's loaded there, when the Map tab is opened.
const MapView = dynamic(() => import("./MapView").then((m) => m.MapView), {
  ssr: false,
  loading: () => <div className="mapbox mapbox-loading">Loading the map…</div>,
});

type Tab = ListStatus | "all" | "map";

/** Ask the server where a typed-in restaurant is, so it can go on the map. */
async function findLocation(r: Pick<Restaurant, "name" | "address">): Promise<{ lat: number; lng: number } | null> {
  try {
    const res = await fetch(`/api/places/locate?name=${encodeURIComponent(r.name)}&address=${encodeURIComponent(r.address)}`);
    const data = await res.json();
    return data.location ?? null;
  } catch {
    return null;
  }
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
type Sort = "recent" | "name" | "rating";

export function MesaApp() {
  const { items, ready, canEdit, email, error, localLeft, add, edit, move, remove, setPrivateNote, privateNotes, importLocal, signIn, signOut, dismissError } = useLists();
  const [tab, setTab] = useState<Tab>("all");
  const [mapShow, setMapShow] = useState<{ want: boolean; been: boolean }>({ want: true, been: true });
  const [locating, setLocating] = useState(false);
  const [query, setQuery] = useState("");
  const [district, setDistrict] = useState("All");
  const [town, setTown] = useState("All");
  const [sort, setSort] = useState<Sort>("name");
  const [adding, setAdding] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [signEmail, setSignEmail] = useState("");
  const [signState, setSignState] = useState<"idle" | "sending" | "sent">("idle");
  const [signError, setSignError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 2200); return () => clearTimeout(t); }, [toast]);

  const all = Object.values(items);
  const counts = { want: all.filter((r) => r.status === "want").length, been: all.filter((r) => r.status === "been").length };
  const inTab = tab === "all" ? all : all.filter((r) => r.status === tab);
  const sortPt = (x: string, y: string) => (x === OTHER ? 1 : y === OTHER ? -1 : x.localeCompare(y, "pt"));
  const withDistrict = useMemo(() => inTab.map((r) => ({ r, d: districtOf(r) })), [inTab]);
  const districts = useMemo(() => ["All", ...Array.from(new Set(withDistrict.map((x) => x.d))).sort(sortPt)], [withDistrict]);
  const activeDistrict = districts.includes(district) ? district : "All";
  const towns = useMemo(
    () => activeDistrict === "All" ? [] : ["All", ...Array.from(new Set(withDistrict.filter((x) => x.d === activeDistrict).map((x) => x.r.town).filter(Boolean))).sort((x, y) => x.localeCompare(y, "pt"))],
    [withDistrict, activeDistrict],
  );
  const activeTown = towns.includes(town) ? town : "All";

  const q = norm(query.trim());
  const shown = withDistrict
    .filter((x) => activeDistrict === "All" || x.d === activeDistrict)
    .map((x) => x.r)
    .filter((r) => activeTown === "All" || r.town === activeTown)
    .filter((r) => !q || [r.name, r.address, r.cuisine, r.note].some((f) => norm(f).includes(q)))
    .sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name, "pt");
      if (sort === "rating") return levelOf(b) - levelOf(a) || a.name.localeCompare(b.name, "pt");
      return b.addedAt - a.addedAt;
    });

  /** Put a restaurant on the map if it doesn't have a position yet. */
  const placeOnMap = async (id: string, r: Pick<Restaurant, "name" | "address">) => {
    const loc = await findLocation(r);
    if (loc) edit(id, loc);
    return !!loc;
  };

  const onMapped = all.filter((r) => r.lat != null && r.lng != null);
  const unmapped = all.filter((r) => r.lat == null || r.lng == null);
  // Only a new list (not every re-render) makes the map redraw its pins.
  const mapPlaces = useMemo(
    () => Object.values(items).filter((r) => r.lat != null && r.lng != null && mapShow[r.status]),
    [items, mapShow],
  );

  const findMissing = async () => {
    setLocating(true);
    let found = 0;
    for (const r of unmapped.slice(0, 20)) if (await placeOnMap(r.id, r)) found++;
    setLocating(false);
    setToast(found ? `Put ${found} restaurant${found > 1 ? "s" : ""} on the map` : "Couldn't find those addresses. Check them with Edit.");
  };

  const onMove = (r: Restaurant) => {
    const to: ListStatus = r.status === "want" ? "been" : "want";
    move(r.id, to);
    setToast(to === "been" ? `${r.name} moved to Been there` : `${r.name} moved back to your wish list`);
  };

  return (
    <>
      <header className="band">
        <div className="wrap">
          <div className="plaque">
            <h1>Bom Proveito</h1>
            <p className="tagline"><strong className="tagline-lead">My favorite restaurants in Portugal</strong>The places I have been and recommend,<br />and those still waiting on my wish list.</p>
          </div>
        </div>
      </header>

      <nav className="tabs" aria-label="Sections">
        <div className="wrap" role="tablist">
          <button role="tab" className="tab" aria-selected={tab === "all"} onClick={() => setTab("all")}>
            All <span className="n">{all.length}</span>
          </button>
          <button role="tab" className="tab" aria-selected={tab === "want"} onClick={() => setTab("want")}>
            Wish list <span className="n">{counts.want}</span>
          </button>
          <button role="tab" className="tab" aria-selected={tab === "been"} onClick={() => setTab("been")}>
            Been there <span className="n">{counts.been}</span>
          </button>
          <button role="tab" className="tab" aria-selected={tab === "map"} onClick={() => setTab("map")}>
            Map
          </button>
        </div>
      </nav>

      <main className="wrap stack">
        {error && (
          <div className="notice notice-error" role="alert">
            <span>{error}</span>
            <button className="btn quiet" onClick={dismissError}>Dismiss</button>
          </div>
        )}

        {canEdit && localLeft.length > 0 && (
          <div className="notice">
            <span>{localLeft.length} restaurant{localLeft.length > 1 ? "s" : ""} saved in this browser {localLeft.length > 1 ? "aren't" : "isn't"} in the online list yet.</span>
            <button className="btn primary" onClick={async () => { const n = localLeft.length; await importLocal(); setToast(`Imported ${n} restaurant${n > 1 ? "s" : ""}`); }}>Import them</button>
          </div>
        )}


        {adding && canEdit ? (
          <section className="panel" aria-label="Add a restaurant">
            <h2 className="panel-title">Add a restaurant</h2>
            <RestaurantForm
              onCancel={() => setAdding(false)}
              defaultStatus={tab === "been" ? "been" : "want"}
              onSave={(v) => {
                const id = add(v);
                if (v.lat == null) placeOnMap(id, v);
                setAdding(false);
                setTab((t) => (t === "all" ? "all" : v.status));
                setQuery(""); setDistrict("All"); setTown("All");
                setToast(`${v.name} added to ${v.status === "want" ? "your wish list" : "Been there"}`);
              }}
            />
          </section>
        ) : canEdit ? (
          <button className="btn primary addbtn" onClick={() => setAdding(true)}>+ Add a restaurant</button>
        ) : null}

        {tab === "map" && ready && (
          <section className="mapview" aria-label="Map">
            <div className="toolrow">
              <div className="chips" role="group" aria-label="Show on the map">
                <button className="chip chip-want" aria-pressed={mapShow.want} onClick={() => setMapShow((m) => ({ ...m, want: !m.want }))}>
                  <span className="dot dot-want" aria-hidden="true" /> Wish list <span className="n">{onMapped.filter((r) => r.status === "want").length}</span>
                </button>
                <button className="chip chip-been" aria-pressed={mapShow.been} onClick={() => setMapShow((m) => ({ ...m, been: !m.been }))}>
                  <span className="dot dot-been" aria-hidden="true" /> Been there <span className="n">{onMapped.filter((r) => r.status === "been").length}</span>
                </button>
              </div>
            </div>
            <MapView places={mapPlaces} />
            {all.length === 0 ? (
              <p className="muted small">Restaurants you add will appear here as pins.</p>
            ) : unmapped.length > 0 ? (
              <div className="unmapped">
                <p>
                  <b>{unmapped.length} restaurant{unmapped.length > 1 ? "s aren't" : " isn't"} on the map yet:</b>{" "}
                  {unmapped.slice(0, 5).map((r) => r.name).join(", ")}{unmapped.length > 5 ? "…" : ""}
                </p>
                {canEdit && <button className="btn" onClick={findMissing} disabled={locating}>{locating ? "Finding…" : "Find them on the map"}</button>}
              </div>
            ) : null}
          </section>
        )}

        {tab !== "map" && ready && inTab.length > 0 && (
          <div className="tools">
            <div className="search">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
              <input id="search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your list: name, address, food, notes" aria-label="Search your list" autoComplete="off" />
            </div>
            <div className="toolrow">
              {districts.length > 2 && (
                <div className="chipcol">
                  <div className="chips" role="group" aria-label="Filter by district">
                    {districts.map((d) => <button key={d} className="chip" aria-pressed={d === activeDistrict} onClick={() => { setDistrict(d); setTown("All"); }}>{d}</button>)}
                  </div>
                  {towns.length > 2 && (
                    <div className="chips chips-sub" role="group" aria-label="Filter by town">
                      {towns.map((t) => <button key={t} className="chip" aria-pressed={t === activeTown} onClick={() => setTown(t)}>{t}</button>)}
                    </div>
                  )}
                </div>
              )}
              <label className="sort">
                Sort
                <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                  <option value="name">Name A–Z</option>
                  <option value="recent">Recently added</option>
                  {(tab === "been" || tab === "all") && <option value="rating">Best rated</option>}
                </select>
              </label>
            </div>
          </div>
        )}

        {!ready ? (
          <p className="muted">Loading your lists…</p>
        ) : tab === "map" ? null : inTab.length === 0 ? (
          <div className="empty">
            <span className="tile-icon" aria-hidden="true" />
            {!canEdit ? (
              <><h2>Nothing here yet</h2><p>This list doesn&apos;t have any restaurants yet. Check back soon.</p></>
            ) : tab === "all" ? (
              <><h2>Nothing here yet</h2><p>Tap <b>+ Add a restaurant</b> to start your list: places you want to try and places you&apos;ve been.</p></>
            ) : tab === "want" ? (
              <><h2>Your wish list is empty</h2><p>Heard about a good tasca? Tap <b>+ Add a restaurant</b> and save it here for later.</p></>
            ) : (
              <><h2>No visits yet</h2><p>When you&apos;ve eaten somewhere, add it here, or tap <b className="been-word">✓ I&apos;ve been</b> on your wish list. You can then rate it and add notes.</p></>
            )}
          </div>
        ) : shown.length === 0 ? (
          <div className="empty"><h2>Nothing matches “{query}”</h2><p>Try another word, or pick “All” districts.</p></div>
        ) : (
          <ul className="list">
            {shown.map((r) => (
              <RestaurantCard key={r.id} r={r} readOnly={!canEdit}
                privateNote={privateNotes ? privateNotes[r.id] || "" : null} onPrivateNote={(n) => setPrivateNote(r.id, n)} showStatus={tab === "all"}
                onEdit={(p) => {
                  edit(r.id, p);
                  // A changed address has no map position yet.
                  if (p.address !== undefined && p.lat == null) placeOnMap(r.id, { name: p.name ?? r.name, address: p.address });
                }}
                onMove={() => onMove(r)}
                onRemove={() => { remove(r.id); setToast(`${r.name} deleted`); }} />
            ))}
          </ul>
        )}

        <p className="muted small">{canEdit ? "Your lists are saved online. Anyone with the link can see them; only you can change them." : "Shared list. Only the owner can make changes."}</p>

        <div className="authfoot">
          {canEdit ? (
            <>
              <span className="muted small">Signed in as {email}</span>
              <button className="btn authbtn" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <button className="btn authbtn" onClick={() => setSigningIn((v) => !v)}>Owner sign in</button>
          )}
          {signingIn && !canEdit && (
            <section className="panel" aria-label="Owner sign in">
              <h2 className="panel-title">Owner sign in</h2>
              {signState === "sent" ? (
                <p>Check your email and tap the link. You&apos;ll come back here signed in.</p>
              ) : (
                <form
                  className="signin"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!signEmail.trim()) return;
                    setSignState("sending"); setSignError("");
                    const err = await signIn(signEmail.trim());
                    if (err) { setSignError(err); setSignState("idle"); } else setSignState("sent");
                  }}
                >
                  <p className="muted">Only the owner can add or change restaurants. We&apos;ll email you a sign-in link, with no password.</p>
                  <input type="email" required value={signEmail} onChange={(e) => setSignEmail(e.target.value)} placeholder="your@email.com" aria-label="Your email" autoComplete="email" />
                  {signError && <p className="signin-error">{signError}</p>}
                  <button className="btn primary" type="submit" disabled={signState === "sending"}>{signState === "sending" ? "Sending…" : "Email me a sign-in link"}</button>
                </form>
              )}
            </section>
          )}
        </div>

        <p className="muted small">Bom Proveito, curated by MJM Advisors</p>
      </main>

      <div className="tilestrip" aria-hidden="true" />

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
