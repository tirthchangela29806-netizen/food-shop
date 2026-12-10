"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export type LatLng = { lat: number; lng: number };

export type Fees = {
  freeMin: number; // free delivery from this items total
  delivery: number; // delivery charge below that
  cod: number; // extra for cash on delivery
  shopLat: number | null;
  shopLng: number | null;
  freeKm: number; // distance with no distance charge
  kmRate: number; // rupees per started km beyond that
  roadFactor: number; // straight line x this = approximate road distance
  maxKm: number; // 0 = no limit
  loaded: boolean;
};

export const DEFAULT_FEES: Fees = {
  freeMin: 449,
  delivery: 29,
  cod: 19,
  shopLat: null,
  shopLng: null,
  freeKm: 2,
  kmRate: 10,
  roadFactor: 1.3,
  maxKm: 0,
  loaded: false,
};

const num = (v: unknown, fallback: number) =>
  v === null || v === undefined ? fallback : Number(v);

const numOrNull = (v: unknown) => (v === null || v === undefined ? null : Number(v));

export function useFees() {
  const [fees, setFees] = useState<Fees>(DEFAULT_FEES);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("shop_settings")
        .select(
          "free_delivery_min, delivery_fee, cod_fee, shop_lat, shop_lng, free_radius_km, km_rate, road_factor, max_km"
        )
        .eq("id", 1)
        .maybeSingle();
      if (data) {
        setFees({
          freeMin: num(data.free_delivery_min, DEFAULT_FEES.freeMin),
          delivery: num(data.delivery_fee, DEFAULT_FEES.delivery),
          cod: num(data.cod_fee, DEFAULT_FEES.cod),
          shopLat: numOrNull(data.shop_lat),
          shopLng: numOrNull(data.shop_lng),
          freeKm: num(data.free_radius_km, DEFAULT_FEES.freeKm),
          kmRate: num(data.km_rate, DEFAULT_FEES.kmRate),
          roadFactor: num(data.road_factor, DEFAULT_FEES.roadFactor),
          maxKm: num(data.max_km, DEFAULT_FEES.maxKm),
          loaded: true,
        });
      } else {
        setFees((f) => ({ ...f, loaded: true }));
      }
    };
    load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, []);

  return fees;
}

// Approximate road distance in km (straight line x road factor), or null if the shop location is not set
export function distanceKm(f: Fees, pos: LatLng): number | null {
  if (f.shopLat === null || f.shopLng === null) return null;
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(pos.lat - f.shopLat);
  const dLng = rad(pos.lng - f.shopLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(f.shopLat)) * Math.cos(rad(pos.lat)) * Math.sin(dLng / 2) ** 2;
  const straight = 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  return Math.round(straight * f.roadFactor * 10) / 10;
}

// First freeKm have no charge, then kmRate for every started km
export function distanceFee(f: Fees, km: number | null) {
  if (km === null) return 0;
  return Math.max(0, Math.ceil(km - f.freeKm)) * f.kmRate;
}

// Coupon % comes off the items total. Delivery is checked on the items total BEFORE the coupon,
// and delivery / distance / COD charges are not discounted.
export function calcFees(
  subtotal: number,
  method: "upi" | "cod",
  f: Fees,
  discountPct = 0,
  km: number | null = null
) {
  const delivery = subtotal >= f.freeMin ? 0 : f.delivery;
  const cod = method === "cod" ? f.cod : 0;
  const discount = Math.round((subtotal * discountPct) / 100);
  const distance = distanceFee(f, km);
  return {
    delivery,
    cod,
    discount,
    distance,
    total: subtotal - discount + delivery + distance + cod,
  };
}