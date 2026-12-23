"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownToLine, ChevronLeft, ChevronRight, CloudUpload, Share2 } from "lucide-react";
import { Button } from "./ui/button";
import { DiaryImport } from "./diary-import";
import { WrappedArtwork } from "./wrapped-artwork";
import { useLanguage } from "@/i18n/provider";
import { formatNumber, formatRange } from "@/i18n";
import { availableDiaryYears } from "@/lib/diary-insights";
import { useDiary, useDiaryMetadata } from "@/lib/diary-provider";
import { loadTmdbPortrait, savePng, wrappedPng } from "@/lib/download";
import { buildWrapped } from "@/lib/wrapped";
import { tmdbCacheKey, type TmdbMovieMetadata } from "@/lib/tmdb";
import type { WatchEntry } from "@/lib/model";

const sampleFilms = [
  ["In the Mood for Love", 2000, 98, "Wong Kar-wai", "Drama", 18],
  ["Chungking Express", 1994, 102, "Wong Kar-wai", "Drama", 18],
  ["Perfect Days", 2023, 124, "Wim Wenders", "Drama", 18],
  ["Fallen Angels", 1995, 99, "Wong Kar-wai", "Crime", 80],
  ["Spirited Away", 2001, 125, "Hayao Miyazaki", "Animation", 16],
  ["Paris, Texas", 1984, 145, "Wim Wenders", "Drama", 18],
  ["Interstellar", 2014, 169, "Christopher Nolan", "Science Fiction", 878],
  ["Knives Out", 2019, 130, "Rian Johnson", "Mystery", 9648],
  ["Mad Max: Fury Road", 2015, 120, "George Miller", "Action", 28],
  ["The Grand Budapest Hotel", 2014, 100, "Wes Anderson", "Comedy", 35],
] as const;
const sampleYear = "2026";
const samplePortraits: Partial<Record<string, string>> = {
  "Wong Kar-wai": "/cHW4xmQaHkoXIg5TZ0om6XyHuSJ.jpg",
  "Wim Wenders": "/7Y4mkVstQxhegwlOwAsGRfZfHXC.jpg",
  "Hayao Miyazaki": "/ouhjt9KugzhWtdEyBPipihB3ic8.jpg",
  "Christopher Nolan": "/xuAIuYSmsUzKlUMBFGVZaWsY3DZ.jpg",
  "George Miller": "/35NQ8HjFXQlGYDz9UkhT08lKl5C.jpg",
};
const sampleMetadata = new Map<string, TmdbMovieMetadata>();
const sampleEntries: WatchEntry[] = sampleFilms.map(([title, releaseYear, runtime, director, genre, id], i) => {
  const key = tmdbCacheKey(title, releaseYear);
  sampleMetadata.set(key, { key, title, releaseYear, runtime, directors: [{ id: sampleFilms.findIndex(f => f[3] === director) + 1, name: director, profilePath: samplePortraits[director] }],
    genres: [{ id, name: genre }], status: "matched" });
  return { filmKey: key, title, releaseYear, watchedDate: `${sampleYear}-${String(i + 1).padStart(2, "0")}-14`, rating: [5, 4.5, 4, 4, 4.5, 4, 4.5, 4, 4.5, 4][i], source: "export" };
});
sampleEntries.push({ ...sampleEntries[0], watchedDate: sampleYear + "-06-18", rewatch: true });

export function WrappedView({ tmdbEnabled, rssEnabled, currentYear }: { tmdbEnabled: boolean; rssEnabled: boolean; currentYear: number }) {
  const { data, metadata, setDiary } = useDiary();
  const { language, dictionary: t } = useLanguage();
  const w = t.wrapped;
  const years = useMemo(() => availableDiaryYears(data?.entries ?? sampleEntries), [data]);
  const [selectedYear, setYear] = useState("");
  const year = years.includes(selectedYear) ? selectedYear : years[0];
  const [chosen, setChosen] = useState("opening");
  const [importOpen, setImportOpen] = useState(false);
  const importButton = useRef<HTMLButtonElement>(null);
  const importHeading = useRef<HTMLHeadingElement>(null);
  const [status, setStatus] = useState<"saved" | "shared" | "failed" | null>(null);
  const [exporting, setExporting] = useState(false);
  const [portraits, setPortraits] = useState<{ key: string; photos: ReadonlyMap<string, string> }>();
  const [shareFile, setShareFile] = useState<{ key: string; file: File } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const entries = useMemo(() => (data?.entries ?? sampleEntries).filter(e => e.watchedDate.startsWith(year + "-")), [data, year]);
  const loading = useDiaryMetadata(entries, !!data && tmdbEnabled);
  const cards = useMemo(() => buildWrapped(entries, data ? metadata : sampleMetadata, year, language, t), [entries, data, metadata, year, language, t]);
  const index = Math.max(0, cards.findIndex(card => card.id === chosen));
  const card = cards[index];
  const portraitKey = [...new Set(card?.rows.flatMap(row => row.profilePath ? [row.profilePath] : []))].join("|");
  const waitingForPortraits = !!portraitKey && portraits?.key !== portraitKey;
  const photos = portraits?.key === portraitKey ? portraits.photos : undefined;
  const scope = [!data ? w.sample : data.source === "rss" ? w.scope : "Letterboxd Diary", year === String(currentYear) && w.soFar].filter(Boolean).join(" · ");
  const range = data?.source === "rss" ? formatRange(entries, t) : undefined;
  const filename = `slipboxd-wrapped-${data ? "" : "sample-"}${year}-${card?.id}-${language}.png`;
  const exportKey = JSON.stringify([filename, card, cards.length, index, scope, range, [...(photos?.keys() ?? [])]]);
  useEffect(() => { if (importOpen) importHeading.current?.focus(); }, [importOpen]);
  useEffect(() => {
    if (!portraitKey) return;
    let active = true;
    void Promise.all(portraitKey.split("|").map(async path => [path, await loadTmdbPortrait(path)] as const)).then(results => {
      if (active) setPortraits({ key: portraitKey, photos: new Map(results.flatMap(([path, url]) => url ? [[path, url]] : [])) });
    });
    return () => { active = false; };
  }, [portraitKey]);
  useEffect(() => {
    if (!svg.current || waitingForPortraits || !navigator.canShare || !navigator.share) return;
    let active = true;
    void wrappedPng(svg.current).then(blob => {
      const file = new File([blob], filename, { type: "image/png" });
      if (active && navigator.canShare({ files: [file] })) setShareFile({ key: exportKey, file });
    }).catch(() => {});
    return () => { active = false; };
  }, [exportKey, filename, waitingForPortraits]);

  function select(id: string) { setChosen(id); setStatus(null); }
  function step(delta: number) {
    const next = cards[index + delta];
    if (next) select(next.id);
  }
  async function download() {
    if (!svg.current || exporting || waitingForPortraits) return;
    setExporting(true); setStatus(null);
    try {
      const blob = shareFile?.key === exportKey ? shareFile.file : await wrappedPng(svg.current);
      savePng(blob, filename); setStatus("saved");
    } catch { setStatus("failed"); }
    finally { setExporting(false); }
  }
  async function share() {
    if (shareFile?.key !== exportKey || waitingForPortraits) return;
    try { await navigator.share({ files: [shareFile.file], title: "Slipboxd Wrapped " + year }); setStatus("shared"); }
    catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      savePng(shareFile.file, filename); setStatus("saved");
    }
  }

  return <main id="main" className="shell wrapped-page">
    <section className="editor" aria-labelledby="wrapped-heading">
      <header className="editor-top">
        <div><p className="eyebrow"><span className="dot"/> WRAPPED</p>
          <h1 id="wrapped-heading">{w.intro}</h1><p className="editor-intro">{w.description}</p></div>
        <Button ref={importButton} variant="outline" className="secondary wrapped-source" aria-expanded={importOpen} aria-controls={importOpen ? "wrapped-import" : undefined}
          onClick={() => setImportOpen(open => !open)}><CloudUpload size={16} aria-hidden="true"/>{data ? t.editor.switchSource.replace(/\s*↗$/, "") : w.importDiary}</Button>
      </header>
      {importOpen && <section id="wrapped-import" className="wrapped-import-panel" aria-labelledby="source-heading">
        <DiaryImport rssEnabled={rssEnabled} headingRef={importHeading} onImport={result => {
          setDiary(result);
          setYear("");
          select("opening");
          setImportOpen(false);
          importButton.current?.focus();
        }}/>
      </section>}
      <div className="import-summary">
        <strong>{data ? data.source === "rss" ? t.editor.rssSource : t.editor.exportSource : w.sample}</strong>
        <span>{t.editor.available(formatNumber(entries.length, t), formatRange(entries, t))}</span>
        {data?.source === "rss" && <p>{t.charts.rssNote}</p>}
      </div>
      {card && <div className="editor-grid wrapped-studio">
        <section className="controls wrapped-preview">
          <h2 className="controls-heading">{w.story}<span className="wrapped-counter">{String(index + 1).padStart(2,"0")} / {String(cards.length).padStart(2,"0")}</span></h2>
          <div className="wrapped-stage" tabIndex={0} role="region" aria-label={w.story}
          onKeyDown={e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); step(e.key === "ArrowLeft" ? -1 : 1); } }}
          onTouchStart={e => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
          onTouchEnd={e => { if (!touch.current) return; const dx = e.changedTouches[0].clientX - touch.current.x, dy = e.changedTouches[0].clientY - touch.current.y;
            touch.current = null; if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1); }}>
            <WrappedArtwork ticket={card} year={year} scope={scope} range={range} position={index + 1} count={cards.length} artworkRef={svg} photos={photos}/>
            <div className="wrapped-pager">
              <Button variant="outline" aria-label={w.prev} disabled={index === 0} onClick={() => step(-1)}><ChevronLeft size={17}/></Button>
              <span aria-live="polite">{card.title}</span>
              <Button variant="outline" aria-label={w.next} disabled={index === cards.length - 1} onClick={() => step(1)}><ChevronRight size={17}/></Button>
            </div>
          </div>
        </section>
        <section className="controls wrapped-settings">
          <h2 className="controls-heading">{w.chapters}</h2>
          <div className="controls-body">
            {data && <div className="wrapped-year"><label htmlFor="wrapped-year">{w.year}</label>
              <select id="wrapped-year" value={year} onChange={e => { setYear(e.target.value); select("opening"); }}>{years.map(y => <option key={y}>{y}</option>)}</select>
            </div>}
            <div className="wrapped-chapters">{cards.map((item, i) => <Button key={item.id} variant="outline" onClick={() => select(item.id)} aria-pressed={item.id === card.id}>
              <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>{item.title}<ChevronRight size={15} aria-hidden="true"/></Button>)}</div>
            {loading && <p className="enrichment-status" role="status">{t.charts.loadingMetadata}</p>}
            <div className="download-panel wrapped-export">
              <small>PNG · 1080 × 1920</small>
              <Button className="download" onClick={() => void download()} disabled={exporting || waitingForPortraits}><ArrowDownToLine size={16}/>{w.download}</Button>
              {!waitingForPortraits && shareFile?.key === exportKey && <Button className="share" variant="outline" onClick={() => void share()}><Share2 size={16}/>{w.share}</Button>}
              {status && <p role="status" className="wrapped-note">{w[status]}</p>}
            </div>
          </div>
        </section>
      </div>}
    </section>
  </main>;
}
