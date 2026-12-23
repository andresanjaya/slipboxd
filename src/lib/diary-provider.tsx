"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import type { ImportResult, WatchEntry } from "@/lib/model";
import { tmdbCacheKey, type TmdbMovieMetadata, type TmdbMovieQuery } from "@/lib/tmdb";

type DiaryContextValue = {
  data: ImportResult | null;
  metadata: ReadonlyMap<string, TmdbMovieMetadata>;
  metadataCache: RefObject<Map<string, TmdbMovieMetadata>>;
  setDiary: (result: ImportResult) => void;
  clearDiary: () => void;
  publishMetadata: (results?: TmdbMovieMetadata[]) => void;
};

const DiaryContext = createContext<DiaryContextValue | null>(null);

export function DiaryProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ImportResult | null>(null);
  const [metadata, setMetadata] = useState<ReadonlyMap<string, TmdbMovieMetadata>>(new Map());
  const metadataCache = useRef(new Map<string, TmdbMovieMetadata>());

  const clearDiary = useCallback(() => {
    metadataCache.current.clear();
    setMetadata(new Map());
    setData(null);
  }, []);

  const setDiary = useCallback((result: ImportResult) => {
    metadataCache.current.clear();
    setMetadata(new Map());
    setData(result);
  }, []);

  const publishMetadata = useCallback((results: TmdbMovieMetadata[] = []) => {
    for (const result of results) metadataCache.current.set(result.key, result);
    setMetadata(new Map(metadataCache.current));
  }, []);

  const value = useMemo(() => ({ data, metadata, metadataCache, setDiary, clearDiary, publishMetadata }),
    [data, metadata, setDiary, clearDiary, publishMetadata]);
  return <DiaryContext.Provider value={value}>{children}</DiaryContext.Provider>;
}

export function useDiary() {
  const context = useContext(DiaryContext);
  if (!context) throw new Error("useDiary must be used inside DiaryProvider");
  return context;
}

export function useDiaryMetadata(selectedEntries: WatchEntry[], tmdbEnabled: boolean) {
  const { metadataCache, publishMetadata } = useDiary();
  const [loadingMetadata, setLoadingMetadata] = useState(false);
  useEffect(() => {
    if (!tmdbEnabled || !selectedEntries.length) { setLoadingMetadata(false); return; }
    const unique = new Map<string, TmdbMovieQuery>();
    for (const entry of selectedEntries) {
      const key = tmdbCacheKey(entry.title, entry.releaseYear);
      unique.set(key, { key, title: entry.title, releaseYear: entry.releaseYear });
    }
    const missing = [...unique.values()].filter(movie => {
      const cached = metadataCache.current.get(movie.key);
      return !cached || (cached.status === "matched" && cached.directors === undefined);
    });
    if (!missing.length) { setLoadingMetadata(false); return; }
    const controller = new AbortController();
    setLoadingMetadata(true);
    void (async () => {
      try {
        for (let offset = 0; offset < missing.length; offset += 25) {
          const response = await fetch("/api/tmdb", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ movies: missing.slice(offset, offset + 25) }), signal: controller.signal,
          });
          if (!response.ok) throw new Error("TMDB enrichment unavailable");
          const payload = await response.json() as { results?: TmdbMovieMetadata[] };
          if (!controller.signal.aborted) publishMetadata(payload.results ?? []);
        }
      } catch { /* Cards show their available coverage and empty states. */ }
      finally { if (!controller.signal.aborted) setLoadingMetadata(false); }
    })();
    return () => controller.abort();
  }, [selectedEntries, tmdbEnabled, metadataCache, publishMetadata]);

  return loadingMetadata;
}
