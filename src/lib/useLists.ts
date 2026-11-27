"use client";
import { useCallback, useSyncExternalStore } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { townFromAddress, type ListStatus, type Restaurant, type RestaurantInput } from "./types";

/**
 * Your restaurants and which list each one is on.
 *
 * The list lives online (Supabase), so every device and every visitor sees the same one.
 * Anyone can read it. Only the owner, signed in by email, can change it: the database
 * itself enforces that (see setup.sql), the screens just hide the buttons.
 *
 * Lists saved in this browser by earlier versions are not lost: when the owner signs in,
 * the app offers to import them (see importLocal).
 */
const LOCAL_KEY = "minha-mesa:restaurants:v1"; // where the browser-only versions saved the list
const IMPORTED_KEY = "minha-mesa:restaurants:v1:imported"; // kept as a backup after importing
const today = () => new Date().toISOString().slice(0, 10);

type Items = Record<string, Restaurant>;

type State = {
  items: Items | null; // null until the first load finishes
  session: Session | null;
  error: string;
  localLeft: Restaurant[]; // saved in this browser, not online yet
  privateNotes: Record<string, string> | null; // owner-only notes; null when signed out or not set up yet
};

/** Restaurants saved before the address field existed had a town and a neighbourhood instead. */
type Stored = Partial<Restaurant> & { area?: string };
function upgrade(r: Stored): Restaurant {
  const { area, ...rest } = r;
  const address = r.address ?? [area, r.town].filter(Boolean).join(", ");
  return {
    name: "", cuisine: "", price: 0, status: "want", rating: 0, note: "", visited: "", addedAt: 0,
    ...rest,
    id: r.id || "",
    address,
    town: r.town || townFromAddress(address),
  } as Restaurant;
}

// ---- A tiny store, so every screen sees the same list ----
const SERVER_STATE: State = { items: null, session: null, error: "", localLeft: [], privateNotes: null };
let state: State = SERVER_STATE;
const listeners = new Set<() => void>();
function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

// Saves run one after another, so quick changes to the same restaurant can't arrive out of order.
let queue: Promise<void> = Promise.resolve();
function enqueue(job: () => Promise<void>) {
  queue = queue.then(job).catch(() => {});
}

function fail(message: string) {
  setState({ error: message });
}

async function reload() {
  const { data, error } = await supabase.from("restaurants").select("id,data");
  if (error) {
    setState({ items: state.items ?? {}, error: "Couldn't load the list: " + error.message });
    return;
  }
  const items: Items = Object.fromEntries(
    (data ?? []).map((row) => [row.id as string, upgrade({ ...(row.data as Stored), id: row.id as string })]),
  );
  setState({ items, error: "" });
  findLocal();
}

/** The owner's private notes live in their own table that only the owner can read. */
async function loadPrivate() {
  if (!state.session) return setState({ privateNotes: null });
  const { data, error } = await supabase.from("private_notes").select("id,note");
  if (error) return setState({ privateNotes: null }); // table not created yet: private notes stay hidden
  setState({ privateNotes: Object.fromEntries((data ?? []).map((row) => [row.id as string, (row.note as string) || ""])) });
}

/** Restaurants this browser saved earlier that the online list doesn't have yet. */
function findLocal() {
  try {
    if (!state.session || !state.items) return setState({ localLeft: [] });
    const raw: Record<string, Stored> = JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}") || {};
    const left = Object.entries(raw)
      .filter(([id]) => !state.items![id])
      .map(([id, r]) => upgrade({ ...r, id }));
    setState({ localLeft: left });
  } catch {
    setState({ localLeft: [] });
  }
}

let started = false;
function start() {
  if (started) return;
  started = true;
  supabase.auth.getSession().then(({ data }) => { setState({ session: data.session }); findLocal(); loadPrivate(); });
  supabase.auth.onAuthStateChange((_event, session) => { setState({ session }); findLocal(); loadPrivate(); });
  reload();
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  start();
  return () => { listeners.delete(onChange); };
}
const getSnapshot = () => state;
const getServerSnapshot = () => SERVER_STATE;

// ---- Changing the list: update the screen at once, then save online ----
function saveOnline(id: string) {
  enqueue(async () => {
    const r = state.items?.[id]; // always the latest version
    if (!r) return;
    const { id: _id, ...data } = r;
    void _id;
    const { error } = await supabase.from("restaurants").upsert({ id, data });
    if (error) { fail("Couldn't save: " + error.message); await reload(); }
  });
}

function savePrivateOnline(id: string, note: string) {
  enqueue(async () => {
    const { error } = note
      ? await supabase.from("private_notes").upsert({ id, note })
      : await supabase.from("private_notes").delete().eq("id", id);
    if (error) { fail("Couldn't save the private note: " + error.message); await loadPrivate(); }
  });
}

function deleteOnline(id: string) {
  enqueue(async () => {
    const { error } = await supabase.from("restaurants").delete().eq("id", id);
    if (error) { fail("Couldn't delete: " + error.message); await reload(); }
  });
}

function write(fn: (prev: Items) => Items, ids: (prev: Items, next: Items) => { save?: string; del?: string }) {
  if (!state.session || !state.items) return; // visitors can't change the list
  const prev = state.items;
  const next = fn(prev);
  if (next === prev) return;
  setState({ items: next });
  const { save, del } = ids(prev, next);
  if (save) saveOnline(save);
  if (del) deleteOnline(del);
}

// ---- The hook the screens use ----
export function useLists() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const ready = s.items !== null;
  const items = s.items ?? {};
  const canEdit = !!s.session;

  const add = useCallback((input: RestaurantInput) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    write(
      (prev) => ({
        ...prev,
        [id]: { ...input, id, rating: 0, visited: input.status === "been" ? today() : "", addedAt: Date.now() },
      }),
      () => ({ save: id }),
    );
    return id;
  }, []);

  const edit = useCallback((id: string, patch: Partial<Restaurant>) => {
    write((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], ...patch } } : prev), () => ({ save: id }));
  }, []);

  const setPrivateNote = useCallback((id: string, note: string) => {
    if (!state.session || !state.privateNotes) return;
    setState({ privateNotes: { ...state.privateNotes, [id]: note } });
    savePrivateOnline(id, note);
  }, []);

  /** Moving a place to "Been there" fills in today's date if none is set. */
  const move = useCallback((id: string, status: ListStatus) => {
    write((prev) => {
      const cur = prev[id];
      if (!cur) return prev;
      return { ...prev, [id]: { ...cur, status, visited: status === "been" && !cur.visited ? today() : cur.visited } };
    }, () => ({ save: id }));
  }, []);

  const remove = useCallback((id: string) => {
    write((prev) => { if (!prev[id]) return prev; const next = { ...prev }; delete next[id]; return next; }, () => ({ del: id }));
  }, []);

  /** Copy the restaurants saved in this browser into the online list. */
  const importLocal = useCallback(async () => {
    const left = state.localLeft;
    if (!state.session || !left.length) return;
    const rows = left.map(({ id, ...data }) => ({ id, data }));
    const { error } = await supabase.from("restaurants").upsert(rows);
    if (error) { fail("Couldn't import: " + error.message); return; }
    setState({ items: { ...(state.items ?? {}), ...Object.fromEntries(left.map((r) => [r.id, r])) }, localLeft: [] });
    try { // keep a backup copy, and stop offering the import
      localStorage.setItem(IMPORTED_KEY, localStorage.getItem(LOCAL_KEY) || "{}");
      localStorage.removeItem(LOCAL_KEY);
    } catch { /* storage blocked */ }
  }, []);

  /** Email a one-time sign-in link. Returns an error message, or "" when the email was sent. */
  const signIn = useCallback(async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
    return error ? error.message : "";
  }, []);

  const signOut = useCallback(() => { supabase.auth.signOut(); }, []);
  const dismissError = useCallback(() => setState({ error: "" }), []);

  return {
    items, ready, canEdit,
    email: s.session?.user.email ?? "",
    error: s.error,
    localLeft: s.localLeft,
    privateNotes: s.privateNotes,
    add, edit, move, remove, setPrivateNote, importLocal, signIn, signOut, dismissError,
  };
}
