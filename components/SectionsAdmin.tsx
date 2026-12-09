"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export type Section = { id: string; name: string; sort_order: number };

export function useSections(enabled: boolean) {
  const [sections, setSections] = useState<Section[]>([]);
  const [links, setLinks] = useState<Record<string, string[]>>({}); // item id -> section ids
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const [s, l] = await Promise.all([
      supabase.from("sections").select("id, name, sort_order").order("sort_order").order("name"),
      supabase.from("item_sections").select("item_id, section_id"),
    ]);
    setSections((s.data as Section[]) ?? []);
    const map: Record<string, string[]> = {};
    for (const row of (l.data as { item_id: string; section_id: string }[]) ?? []) {
      (map[row.item_id] ||= []).push(row.section_id);
    }
    setLinks(map);
  }, []);

  useEffect(() => {
    if (enabled) load();
  }, [enabled, load]);

  const addSection = async (raw: string) => {
    const name = raw.trim();
    if (!name) {
      setMsg("Please type a section name.");
      return false;
    }
    const next = sections.reduce((m, s) => Math.max(m, s.sort_order), 0) + 1;
    const { error } = await supabase.from("sections").insert({ name, sort_order: next });
    if (error) {
      setMsg(error.code === "23505" ? "This section already exists." : error.message);
      return false;
    }
    setMsg(`Section "${name}" added ✓`);
    await load();
    return true;
  };

  const renameSection = async (s: Section, raw: string) => {
    const name = raw.trim();
    if (!name || name === s.name) {
      await load();
      return;
    }
    const { error } = await supabase.from("sections").update({ name }).eq("id", s.id);
    setMsg(
      error
        ? error.code === "23505"
          ? "This name is already used."
          : error.message
        : "Renamed ✓"
    );
    await load();
  };

  const moveSection = async (index: number, dir: -1 | 1) => {
    const a = sections[index];
    const b = sections[index + dir];
    if (!a || !b) return;
    await supabase.from("sections").update({ sort_order: b.sort_order }).eq("id", a.id);
    await supabase.from("sections").update({ sort_order: a.sort_order }).eq("id", b.id);
    await load();
  };

  const deleteSection = async (s: Section) => {
    if (!confirm(`Delete the section "${s.name}"? The items stay in the shop (under All).`)) return;
    const { error } = await supabase.from("sections").delete().eq("id", s.id);
    setMsg(error ? error.message : `"${s.name}" deleted ✓`);
    await load();
  };

  const toggle = async (itemId: string, sectionId: string) => {
    const has = (links[itemId] ?? []).includes(sectionId);
    // Show the change immediately
    setLinks((prev) => {
      const current = prev[itemId] ?? [];
      return {
        ...prev,
        [itemId]: has ? current.filter((x) => x !== sectionId) : [...current, sectionId],
      };
    });
    const { error } = has
      ? await supabase
          .from("item_sections")
          .delete()
          .eq("item_id", itemId)
          .eq("section_id", sectionId)
      : await supabase.from("item_sections").insert({ item_id: itemId, section_id: sectionId });
    if (error) {
      setMsg(error.message);
      await load();
    }
  };

  const bulk = async (ids: string[], sectionId: string, add: boolean) => {
    if (!sectionId || ids.length === 0) return;
    const { error } = add
      ? await supabase
          .from("item_sections")
          .upsert(
            ids.map((item_id) => ({ item_id, section_id: sectionId })),
            { onConflict: "item_id,section_id", ignoreDuplicates: true }
          )
      : await supabase.from("item_sections").delete().eq("section_id", sectionId).in("item_id", ids);
    setMsg(error ? error.message : `${add ? "Added" : "Removed"} ${ids.length} item(s) ✓`);
    await load();
  };

  return {
    sections,
    links,
    msg,
    setMsg,
    addSection,
    renameSection,
    moveSection,
    deleteSection,
    toggle,
    bulk,
    reload: load,
  };
}

export type SectionsApi = ReturnType<typeof useSections>;

const small =
  "rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-saffron";

// The box that manages the section list
export function SectionsManager({ sec }: { sec: SectionsApi }) {
  const [name, setName] = useState("");
  const count = (id: string) =>
    Object.values(sec.links).filter((ids) => ids.includes(id)).length;

  return (
    <div className="mb-6 rounded-2xl border border-saffron bg-white p-5 shadow-sm">
      <h2 className="font-bold">Sections (filter buttons on the shop page)</h2>
      <p className="mt-1 text-xs text-ink/60">
        Customers always get an “All” button with every item. Choose below which items also appear
        in each section. Sections with no items are hidden from customers.
      </p>

      {sec.msg && (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
          {sec.msg}
        </p>
      )}

      <div className="mt-3 space-y-2">
        {sec.sections.map((s, i) => (
          <div key={s.id} className="flex items-center gap-2">
            <input
              key={`${s.id}-${s.name}`}
              defaultValue={s.name}
              onBlur={(e) => sec.renameSection(s, e.target.value)}
              className={`${small} min-w-0 flex-1`}
            />
            <span className="w-16 shrink-0 text-xs text-ink/60">{count(s.id)} items</span>
            <button
              disabled={i === 0}
              onClick={() => sec.moveSection(i, -1)}
              className="rounded-full border border-amber-300 px-2 py-1 text-xs disabled:opacity-30"
            >
              ▲
            </button>
            <button
              disabled={i === sec.sections.length - 1}
              onClick={() => sec.moveSection(i, 1)}
              className="rounded-full border border-amber-300 px-2 py-1 text-xs disabled:opacity-30"
            >
              ▼
            </button>
            <button onClick={() => sec.deleteSection(s)} className="text-sm text-red-600">
              Delete
            </button>
          </div>
        ))}
      </div>

      <div className="mt-3 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New section, e.g. Sweet"
          className={`${small} min-w-0 flex-1`}
        />
        <button
          onClick={async () => {
            if (await sec.addSection(name)) setName("");
          }}
          className="shrink-0 rounded-full bg-maroon px-5 py-2 text-sm font-medium text-white hover:bg-orange-700"
        >
          Add section
        </button>
      </div>
    </div>
  );
}

// The "Also show in" buttons on every item
export function ItemSectionChips({ sec, itemId }: { sec: SectionsApi; itemId: string }) {
  if (sec.sections.length === 0) return null;
  const mine = sec.links[itemId] ?? [];
  return (
    <div className="mb-3">
      <p className="mb-1 text-xs text-ink/60">Also show in:</p>
      <div className="flex flex-wrap gap-2">
        {sec.sections.map((s) => {
          const on = mine.includes(s.id);
          return (
            <button
              key={s.id}
              onClick={() => sec.toggle(itemId, s.id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                on
                  ? "border-saffron bg-saffron text-ink"
                  : "border-amber-200 bg-amber-50 text-ink/60"
              }`}
            >
              {on ? "✓ " : ""}
              {s.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Quick tagging for all the items currently shown in the list
export function BulkTag({ sec, ids }: { sec: SectionsApi; ids: string[] }) {
  const [sid, setSid] = useState("");
  if (sec.sections.length === 0 || ids.length === 0) return null;

  const run = (add: boolean) => {
    const section = sec.sections.find((s) => s.id === sid);
    if (!section) {
      sec.setMsg("Please choose a section first.");
      return;
    }
    const text = `${add ? "Add" : "Remove"} the ${ids.length} item(s) shown below ${
      add ? "to" : "from"
    } "${section.name}"?`;
    if (confirm(text)) sec.bulk(ids, sid, add);
  };

  return (
    <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm font-semibold">⚡ Quick tagging for the {ids.length} item(s) shown below</p>
      <p className="mt-0.5 text-xs text-ink/60">
        Tip: type a word in the search box first (for example “sev”), then tag them all at once.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select
          value={sid}
          onChange={(e) => setSid(e.target.value)}
          className={`${small} min-w-0 flex-1`}
        >
          <option value="">Choose a section...</option>
          {sec.sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button
          onClick={() => run(true)}
          className="rounded-full bg-maroon px-4 py-2 text-sm font-medium text-white"
        >
          Add to section
        </button>
        <button
          onClick={() => run(false)}
          className="rounded-full border border-red-300 px-4 py-2 text-sm text-red-600"
        >
          Remove
        </button>
      </div>
    </div>
  );
}

// Section buttons used when adding new items
export function SectionPicker({
  sec,
  value,
  onChange,
}: {
  sec: SectionsApi;
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  if (sec.sections.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="mb-1 text-xs text-ink/60">
        Put the new item(s) in these sections (optional):
      </p>
      <div className="flex flex-wrap gap-2">
        {sec.sections.map((s) => {
          const on = value.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onChange(on ? value.filter((x) => x !== s.id) : [...value, s.id])}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                on
                  ? "border-saffron bg-saffron text-ink"
                  : "border-amber-200 bg-amber-50 text-ink/60"
              }`}
            >
              {on ? "✓ " : ""}
              {s.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}