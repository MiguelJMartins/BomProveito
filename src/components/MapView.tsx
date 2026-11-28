"use client";
import { useEffect, useRef } from "react";
import type { Map as LeafletMap, LayerGroup } from "leaflet";
import { LEVELS, levelOf, type Restaurant } from "@/lib/types";

type Props = { places: Restaurant[] };

// Mainland Portugal, for when there are no pins yet.
const PORTUGAL: [[number, number], [number, number]] = [[36.95, -9.55], [42.15, -6.2]];

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const mapsLink = (r: Restaurant) =>
  r.mapsUrl || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([r.name, r.address, "Portugal"].filter(Boolean).join(", "));

function drawPins(leaflet: typeof import("leaflet"), m: LeafletMap, layer: LayerGroup, list: Restaurant[], first: boolean) {
  m.stop();
  layer.clearLayers();
  const points: [number, number][] = [];
  for (const r of list) {
    if (r.lat == null || r.lng == null) continue;
    points.push([r.lat, r.lng]);
    const icon = leaflet.divIcon({
      className: "",
      html: `<span class="pin pin-${r.status}"></span>`,
      iconSize: [26, 34],
      iconAnchor: [13, 32],
      popupAnchor: [0, -28],
    });
    const stars = r.status === "been" && levelOf(r) ? ` · ${LEVELS[levelOf(r) - 1]}` : "";
    const price = r.price ? ` · ${"€".repeat(r.price)}` : "";
    leaflet.marker([r.lat, r.lng], { icon, title: r.name, alt: r.name })
      .bindPopup(
        `<div class="pop">
          <span class="pop-tag pop-${r.status}">${r.status === "want" ? "Wish list" : "Been there"}${stars}</span>
          <strong class="pop-name">${esc(r.name)}</strong>
          ${r.cuisine ? `<span class="pop-meta">${r.flag ? esc(r.flag) + " · " : ""}${esc(r.cuisine)}${price}</span>` : price ? `<span class="pop-meta">${price.slice(3)}</span>` : ""}
          <span class="pop-addr">${esc(r.address)}</span>
          <a href="${esc(mapsLink(r))}" target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
        </div>`,
        { maxWidth: 260 },
      )
      .addTo(layer);
  }
  // Jump straight to the new view: several quick changes in a row would interrupt an animation halfway.
  if (points.length === 1) m.setView(points[0], 15, { animate: false });
  else if (points.length > 1) m.fitBounds(points, { padding: [36, 36], maxZoom: 15, animate: false });
  else if (first) m.fitBounds(PORTUGAL, { animate: false });
}


/**
 * A map of your restaurants: orange pins for the wish list, green for places you've been.
 * Map tiles: Esri "Light Gray Canvas" (free, no key; attribution shown in the corner).
 */
export function MapView({ places }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const pins = useRef<LayerGroup | null>(null);
  const L = useRef<typeof import("leaflet") | null>(null);
  const latest = useRef(places);

  // Leaflet needs the browser, so it's loaded only once the page is on screen.
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((mod) => {
      if (cancelled || !box.current || map.current) return;
      const leaflet = (mod as unknown as { default?: typeof import("leaflet") }).default ?? mod;
      L.current = leaflet;
      map.current = leaflet.map(box.current, { scrollWheelZoom: false, zoomSnap: 0.5 });
      // A quiet, minimal basemap (no shop or bus-stop icons) from Esri's free Light Gray Canvas,
      // plus its town names, tinted blue by the filter below. No API key needed.
      const esri = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas";
      leaflet.tileLayer(`${esri}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`, {
        maxNativeZoom: 16,
        maxZoom: 18,
        attribution: "Esri, HERE, Garmin, &copy; OpenStreetMap contributors",
      }).addTo(map.current);
      leaflet.tileLayer(`${esri}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, {
        maxNativeZoom: 16,
        maxZoom: 18,
      }).addTo(map.current);
      pins.current = leaflet.layerGroup().addTo(map.current);
      drawPins(leaflet, map.current, pins.current, latest.current, true);
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    latest.current = places;
    if (L.current && map.current && pins.current) drawPins(L.current, map.current, pins.current, places, false);
  }, [places]);

  return (
    <>
      {/* Tints the map blue to match the tiles: dark cobalt for text, pale glaze for everything else. */}
      <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
        <defs>
          <filter id="azulejo-map" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="0.2835 0.9536 0.0963 0 -0.3333  0.2835 0.9536 0.0963 0 -0.3333  0.2835 0.9536 0.0963 0 -0.3333  0 0 0 1 0" />
            <feComponentTransfer>
              <feFuncR type="table" tableValues="0.106 0.965" />
              <feFuncG type="table" tableValues="0.247 0.976" />
              <feFuncB type="table" tableValues="0.580 1.000" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>
      <div ref={box} className="mapbox" role="region" aria-label="Map of your restaurants" />
    </>
  );
}
