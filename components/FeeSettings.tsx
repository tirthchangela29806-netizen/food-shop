"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { SHOP_ADDRESS } from "../lib/config";
import LocationPicker from "./LocationPicker";
import type { LatLng } from "./useFees";

const box =
  "mt-1 w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:ring-2 focus:ring-saffron";

export default function FeeSettings() {
  const [freeMin, setFreeMin] = useState("");
  const [delivery, setDelivery] = useState("");
  const [cod, setCod] = useState("");
  const [freeKm, setFreeKm] = useState("");
  const [kmRate, setKmRate] = useState("");
  const [roadFactor, setRoadFactor] = useState("");
  const [maxKm, setMaxKm] = useState("");
  const [pos, setPos] = useState<LatLng | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    supabase
      .from("shop_settings")
      .select(
        "free_delivery_min, delivery_fee, cod_fee, shop_lat, shop_lng, free_radius_km, km_rate, road_factor, max_km"
      )
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => {
        setFreeMin(String(data?.free_delivery_min ?? 449));
        setDelivery(String(data?.delivery_fee ?? 29));
        setCod(String(data?.cod_fee ?? 19));
        setFreeKm(String(data?.free_radius_km ?? 2));
        setKmRate(String(data?.km_rate ?? 10));
        setRoadFactor(String(data?.road_factor ?? 1.3));
        setMaxKm(String(data?.max_km ?? 0));
        if (data?.shop_lat != null && data?.shop_lng != null) {
          setPos({ lat: Number(data.shop_lat), lng: Number(data.shop_lng) });
        }
      });
  }, []);

  const save = async () => {
    setMsg("");
    const values = [freeMin, delivery, cod, freeKm, kmRate, roadFactor, maxKm];
    if (values.some((v) => v.trim() === "" || Number.isNaN(Number(v)) || Number(v) < 0)) {
      setMsg("Please type valid numbers in every box.");
      return;
    }
    if (Number(roadFactor) < 1 || Number(roadFactor) > 3) {
      setMsg("Road factor should be between 1 and 3 (1.3 is a good value).");
      return;
    }
    const { error } = await supabase
      .from("shop_settings")
      .update({
        free_delivery_min: Number(freeMin),
        delivery_fee: Number(delivery),
        cod_fee: Number(cod),
        free_radius_km: Number(freeKm),
        km_rate: Number(kmRate),
        road_factor: Number(roadFactor),
        max_km: Number(maxKm),
        shop_lat: pos ? pos.lat : null,
        shop_lng: pos ? pos.lng : null,
      })
      .eq("id", 1);
    setMsg(error ? error.message : "Saved ✓ Customers see the new settings within a minute.");
  };

  const input = (label: string, value: string, set: (v: string) => void) => (
    <label className="text-xs text-ink/60">
      {label}
      <input
        className={box}
        inputMode="decimal"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );

  return (
    <div className="mb-5 rounded-2xl border border-amber-200 bg-white p-4">
      <p className="font-semibold">🚚 Delivery, distance and COD charges</p>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {input("Free delivery from (₹)", freeMin, setFreeMin)}
        {input("Delivery charge (₹)", delivery, setDelivery)}
        {input("COD charge (₹)", cod, setCod)}
      </div>

      <p className="mt-4 text-sm font-semibold">📍 Distance charge</p>
      <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
        {input("No charge up to (km)", freeKm, setFreeKm)}
        {input("Then ₹ per km", kmRate, setKmRate)}
        {input("Road factor", roadFactor, setRoadFactor)}
        {input("Max distance (km, 0 = none)", maxKm, setMaxKm)}
      </div>
      <p className="mt-1 text-xs text-ink/60">
        Distance = straight line × road factor (an estimate of the road distance). Within the free
        distance there is no charge. Beyond it, the whole distance is charged per km, rounded up
        (for example 3 km = 3 × the rate).
      </p>

      <div className="mt-4 rounded-xl bg-amber-50 p-3">
        <p className="text-sm font-semibold">
          🏪 Shop location{" "}
          {pos ? (
            <span className="font-normal text-leaf">set ✓ ({pos.lat.toFixed(4)}, {pos.lng.toFixed(4)})</span>
          ) : (
            <span className="font-normal text-red-600">not set (distance charge is OFF)</span>
          )}
        </p>
        <button
          onClick={() => setShowMap(!showMap)}
          className="mt-2 rounded-full border border-maroon/40 px-4 py-1.5 text-sm font-medium text-maroon"
        >
          {showMap ? "Hide map" : "Set or change shop location on the map"}
        </button>
        {showMap && (
          <div className="mt-3">
            <LocationPicker value={pos} onChange={setPos} searchStart={SHOP_ADDRESS} />
            <p className="mt-1 text-xs text-ink/60">
              Tap Search, then tap or drag the pin exactly on your shop. Then press Save below.
            </p>
          </div>
        )}
      </div>

      {msg && <p className="mt-3 text-sm">{msg}</p>}
      <button
        onClick={save}
        className="mt-3 rounded-full bg-maroon px-5 py-2 text-sm font-medium text-white hover:bg-orange-700"
      >
        Save settings
      </button>
    </div>
  );
}