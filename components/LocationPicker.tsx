"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, Marker } from "leaflet";
import type { LatLng } from "./useFees";

type Leaflet = typeof import("leaflet");

// Only the starting view of the map (Satellite, Ahmedabad). The pin is moved from here.
const START: LatLng = { lat: 23.03, lng: 72.52 };

async function loadLeaflet(): Promise<Leaflet> {
  const mod = await import("leaflet");
  return ((mod as unknown as { default?: Leaflet }).default ?? mod) as Leaflet;
}

function emojiIcon(L: Leaflet, emoji: string) {
  return L.divIcon({
    html: `<div style="font-size:30px;line-height:30px">${emoji}</div>`,
    className: "",
    iconSize: [30, 30],
    iconAnchor: [15, 28],
  });
}

export default function LocationPicker({
  value,
  onChange,
  shop = null,
  circleKm = 0,
  searchStart = "",
}: {
  value: LatLng | null;
  onChange: (pos: LatLng) => void;
  shop?: LatLng | null;
  circleKm?: number;
  searchStart?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const libRef = useRef<Leaflet | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const valueRef = useRef<LatLng | null>(value);
  const changeRef = useRef(onChange);
  const [query, setQuery] = useState(searchStart);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  // Put the pin where the value says
  const sync = useCallback(() => {
    const L = libRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    const v = valueRef.current;
    if (!v) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      const m = L.marker([v.lat, v.lng], { draggable: true, icon: emojiIcon(L, "📍") }).addTo(map);
      m.on("dragend", () => {
        const p = m.getLatLng();
        changeRef.current({ lat: p.lat, lng: p.lng });
      });
      markerRef.current = m;
    } else {
      markerRef.current.setLatLng([v.lat, v.lng]);
    }
    map.setView([v.lat, v.lng], Math.max(map.getZoom(), 16));
  }, []);

  useEffect(() => {
    changeRef.current = onChange;
  });

  useEffect(() => {
    valueRef.current = value;
    sync();
  }, [value, sync]);

  // Create the map once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = await loadLeaflet();
      if (cancelled || !box.current || mapRef.current) return;
      libRef.current = L;
      const start = valueRef.current ?? shop ?? START;
      const map = L.map(box.current).setView(
        [start.lat, start.lng],
        valueRef.current ? 16 : shop ? 15 : 14
      );
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap contributors",
      }).addTo(map);
      if (shop) {
        L.marker([shop.lat, shop.lng], { icon: emojiIcon(L, "🏪"), interactive: false }).addTo(map);
        if (circleKm > 0) {
          L.circle([shop.lat, shop.lng], {
            radius: circleKm * 1000,
            color: "#e4570a",
            weight: 2,
            fillColor: "#ff9f1c",
            fillOpacity: 0.12,
            interactive: false,
          }).addTo(map);
        }
      }
      map.on("click", (e) => changeRef.current({ lat: e.latlng.lat, lng: e.latlng.lng }));
      mapRef.current = map;
      sync();
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      libRef.current = null;
    };
    // The map is created once; the pin follows "value" through sync()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const search = async () => {
    const q = query.trim();
    if (!q) return;
    setBusy(true);
    setNote("");
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(q)}`,
        { headers: { Accept: "application/json" } }
      );
      const data = await res.json();
      if (!data[0]) setNote("Place not found. Try a nearby landmark, or tap the map.");
      else changeRef.current({ lat: Number(data[0].lat), lng: Number(data[0].lon) });
    } catch {
      setNote("Search did not work. Please tap the map instead.");
    }
    setBusy(false);
  };

  const locate = () => {
    setNote("");
    if (!navigator.geolocation) {
      setNote("Your phone does not support location. Please tap the map.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => changeRef.current({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setNote("Could not get your location. Please allow location, or tap the map."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div>
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              search();
            }
          }}
          placeholder="Search your area or landmark"
          className="min-w-0 flex-1 rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:ring-2 focus:ring-saffron"
        />
        <button
          type="button"
          onClick={search}
          disabled={busy}
          className="shrink-0 rounded-full bg-saffron px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50"
        >
          {busy ? "..." : "Search"}
        </button>
      </div>
      <button
        type="button"
        onClick={locate}
        className="mt-2 w-full rounded-full border border-maroon/40 py-2 text-sm font-medium text-maroon"
      >
        📍 Use my current location
      </button>
      <div
        ref={box}
        className="relative isolate z-0 mt-2 h-64 w-full overflow-hidden rounded-xl border border-amber-200"
      />
      <p className="mt-1 text-xs text-ink/60">Tap the map or drag the pin to the exact spot.</p>
      {note && <p className="mt-1 text-xs text-red-600">{note}</p>}
    </div>
  );
}