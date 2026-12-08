"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";

// Shrinks big phone photos so the shop loads fast
async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const max = 900;
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not read this photo"))),
      "image/jpeg",
      0.82
    )
  );
}

export default function PhotoUpload({
  id,
  url,
  onDone,
}: {
  id: string;
  url: string | null;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setErr("");
    try {
      const blob = await shrink(file);
      const path = `${id}-${Date.now()}.jpg`;
      const up = await supabase.storage
        .from("menu-photos")
        .upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      const { data } = supabase.storage.from("menu-photos").getPublicUrl(path);
      const { error } = await supabase
        .from("menu_items")
        .update({ image_url: data.publicUrl })
        .eq("id", id);
      if (error) throw error;
      onDone();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    }
    setBusy(false);
  };

  const removePhoto = async () => {
    setBusy(true);
    await supabase.from("menu_items").update({ image_url: null }).eq("id", id);
    setBusy(false);
    onDone();
  };

  return (
    <div className="mb-3 flex items-center gap-3">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-16 w-16 rounded-xl object-cover" />
      ) : (
        <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-amber-50 text-xs text-ink/40">
          No photo
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className="cursor-pointer rounded-full border border-saffron bg-amber-50 px-4 py-1.5 text-sm font-medium">
          {busy ? "Uploading..." : url ? "Change photo" : "Add photo"}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {url && !busy && (
          <button onClick={removePhoto} className="text-sm text-red-600">
            Remove
          </button>
        )}
      </div>
      {err && <p className="text-xs text-red-600">{err}</p>}
    </div>
  );
}