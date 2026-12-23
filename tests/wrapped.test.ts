import test from "node:test";
import assert from "node:assert/strict";
import { buildWrapped } from "../src/lib/wrapped";
import { en } from "../src/i18n/en";
import type { WatchEntry } from "../src/lib/model";
import { tmdbCacheKey, type TmdbMovieMetadata } from "../src/lib/tmdb";

test("Wrapped counts estimated minutes and directors per session, and genres per title", () => {
  const entries: WatchEntry[] = ["A", "A", "B", "C", "D"].map((title, i) => ({
    title, source: "export", filmKey: title, watchedDate: i === 4 ? "2024-01-01" : "2025-01-01",
    rating: i === 1 ? 5 : 4, rewatch: i === 1,
  }));
  const metadata = new Map<string, TmdbMovieMetadata>();
  for (const title of ["A", "B"]) {
    const key = tmdbCacheKey(title);
    metadata.set(key, { key, title, runtime: 92, genres: [{ id: 18, name: "Drama" }],
      directors: [{ id: 1, name: "Director A", profilePath: title === "A" ? "/portrait.jpg" : undefined }], status: "matched" });
  }
  const deck = buildWrapped(entries, metadata, "2025", "en", en);
  assert.deepEqual(deck.map(card => card.id), ["opening", "runtime", "genre-hero", "genres", "directors", "ratings", "summary"]);
  assert.equal(deck[0].headline, "3");
  assert.equal(deck[1].headline, "276");
  assert.equal(deck[1].caption, "estimated minutes watched");
  assert.equal(deck[1].detail, "4h 36m across 3 diary entries");
  assert.deepEqual(deck[2].rows[0], { label: "Drama", value: "2", genreId: 18 });
  assert.equal(deck[2].detail, "100% of your matched films this year.");
  assert.deepEqual(deck[3].rows, deck[2].rows);
  assert.equal(deck[4].rows[0].value, "3");
  assert.equal(deck[4].rows[0].profilePath, "/portrait.jpg");
  assert.equal(deck[5].rows.length, 3);
  assert.equal(deck[5].rows[0].value, "5 / 5");
  assert.deepEqual(deck[6].rows.map(row => row.value), ["Drama", "Director A", "A", "276 min"]);
  assert.deepEqual(deck[6].rows.map(row => row.sub), ["2 unique films", "3 diary entries", "5 / 5", "4h 36m"]);
  assert.equal(buildWrapped(entries, metadata, "2024", "en", en).length, 3);
  assert.deepEqual(buildWrapped(entries, metadata, "2020", "en", en), []);
  assert.equal(buildWrapped(entries, new Map(), "2025", "en", en)[1].id, "activity");
});

test("Wrapped caps tied genre and director rankings at five and unique rated films at ten", () => {
  const entries: WatchEntry[] = Array.from({ length: 12 }, (_, i) => ({
    title: `Film ${i}`, source: "export", filmKey: `film-${i}`, watchedDate: `2025-02-${String(i + 1).padStart(2, "0")}`, rating: 4,
  }));
  const metadata = new Map<string, TmdbMovieMetadata>(entries.map((entry, i) => {
    const key = tmdbCacheKey(entry.title), id = i % 6;
    return [key, { key, title: entry.title, genres: [{ id, name: `Genre ${id}` }],
      directors: [{ id, name: `Director ${id}` }], status: "matched" }];
  }));
  const deck = buildWrapped(entries, metadata, "2025", "en", en);
  assert.equal(deck.find(card => card.id === "genres")?.rows.length, 5);
  assert.equal(deck.find(card => card.id === "directors")?.rows.length, 5);
  assert.deepEqual(deck.find(card => card.id === "ratings")?.rows.map(row => row.label), entries.slice(2).reverse().map(entry => entry.title));
});
