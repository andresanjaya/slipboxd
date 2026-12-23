import { buildAnnualRecap } from "./diary-insights";
import { buildCharts } from "./charts";
import { genreLabel, metadataFor, type TmdbMovieMetadata } from "./tmdb";
import type { WatchEntry } from "./model";
import { formatCalendarDate, formatNumber, type Dictionary, type Language } from "@/i18n";

type WrappedRow = { label: string; value: string; sub?: string; genreId?: number; profilePath?: string };

export type WrappedTicket = {
  id: string;
  style: "cover" | "light" | "blue" | "red" | "cream" | "summary";
  title: string;
  headline: string;
  caption: string;
  detail?: string;
  rows: WrappedRow[];
  activity?: number[];
};

export function buildWrapped(entries: WatchEntry[], metadata: ReadonlyMap<string, TmdbMovieMetadata>, year: string, lang: Language, t: Dictionary): WrappedTicket[] {
  const selected = entries.filter(entry => entry.watchedDate.startsWith(year + "-"));
  if (!selected.length) return [];
  const recap = buildAnnualRecap(selected, metadata, year);
  const charts = buildCharts(selected, metadata, `year:${year}`, Number(year));
  const w = t.wrapped;
  const num = (n: number) => formatNumber(n, t);
  const sessionsText = `${num(recap.sessions)} ${recap.sessions === 1 ? w.oneEntry : w.sessions}`;
  const sessions = { label: recap.sessions === 1 ? w.oneEntry : w.sessions, value: num(recap.sessions) };
  const filmLabel = recap.uniqueFilms === 1 ? w.oneFilm : w.films;
  const films = { label: filmLabel, value: num(recap.uniqueFilms) };
  const cover: WrappedTicket = { id: "opening", style: "cover", title: w.opening, headline: films.value, caption: filmLabel, rows: [sessions] };
  let minutes = 0, known = 0;
  const ratings = new Map<string, WatchEntry>();
  const rewatches = new Map<string, { title: string; count: number }>();
  for (const entry of selected) {
    const meta = metadataFor(entry, metadata);
    if (meta?.status === "matched" && meta.runtime && meta.runtime > 0) { minutes += meta.runtime; known++; }
    const best = ratings.get(entry.filmKey);
    if (entry.rating !== undefined && (!best || entry.rating > best.rating! || (entry.rating === best.rating && entry.watchedDate > best.watchedDate))) ratings.set(entry.filmKey, entry);
    if (entry.rewatch) rewatches.set(entry.filmKey, { title: entry.title, count: (rewatches.get(entry.filmKey)?.count ?? 0) + 1 });
  }
  const tickets = [cover];
  const month = charts.activity.find(item => item.month === recap.mostActiveMonth)!;
  const monthName = formatCalendarDate(month.month + "-01", t, { month: "long" });
  const monthCaption = `${num(month.count)} ${month.count === 1 ? w.oneEntry : w.sessions}`;
  const hours = Math.floor(minutes / 60), remMinutes = minutes % 60;
  const hasRuntime = known > 0 && known * 2 >= recap.sessions;
  if (hasRuntime) {
    tickets.push({ id: "runtime", style: "light", title: w.runtime, headline: num(minutes), caption: w.runtimeUnit,
      detail: w.runtimeBreakdown(num(hours), num(remMinutes), `${num(known)} ${known === 1 ? w.oneEntry : w.sessions}`), rows: [] });
  } else {
    tickets.push({ id: "activity", style: "light", title: w.activity, headline: monthName, caption: monthCaption,
      rows: [], activity: charts.activity.map(item => item.count) });
  }

  const hasLeader = (items: { count: number }[]) => items.length > 0 && (items.length === 1 || items[0].count > items[1].count);
  const highlights: WrappedRow[] = [];
  if (recap.genresAvailable * 2 >= recap.uniqueFilms && recap.topGenres.length) {
    const top = recap.topGenres[0];
    const name = genreLabel(top, lang);
    const share = Math.round((top.count / Math.max(1, recap.genresAvailable)) * 100);
    const topGenreCaption = `${num(top.count)} ${top.count === 1 ? w.oneFilm : w.films}`;
    tickets.push({ id: "genre-hero", style: "blue", title: w.topGenre, headline: name,
      caption: topGenreCaption, detail: w.genreShare(num(share)), rows: [{ label: name, value: num(top.count), genreId: top.id }] });
    tickets.push({ id: "genres", style: "blue", title: w.genre, headline: name,
      caption: w.films, rows: recap.topGenres.map(g => ({ label: genreLabel(g, lang), value: num(g.count), genreId: g.id })) });
    highlights.push({ label: w.topGenre, value: name, sub: topGenreCaption, genreId: top.id });
  }
  if (charts.directorCoverage * 2 >= recap.sessions && charts.topDirectors.length) {
    const top = charts.topDirectors[0];
    const topDirSub = `${num(top.count)} ${top.count === 1 ? w.oneEntry : w.sessions}`;
    tickets.push({ id: "directors", style: "red", title: w.director, headline: top.name, caption: w.sessions,
      rows: charts.topDirectors.map(d => ({ label: d.name, value: num(d.count), profilePath: d.profilePath })) });
    highlights.push({ label: w.topDirector, value: top.name, sub: topDirSub, profilePath: top.profilePath });
  } else {
    const decades = [...charts.decades].sort((a, b) => b.count - a.count || a.decade - b.decade);
    if (hasLeader(decades)) tickets.push({ id: "decades", style: "red", title: w.decade, headline: t.charts.decadeLabel(decades[0].decade),
      caption: w.sessions, rows: decades.slice(0, 3).map(d => ({ label: t.charts.decadeLabel(d.decade), value: num(d.count) })) });
  }

  const rated = [...ratings.values()].sort((a, b) => b.rating! - a.rating! || b.watchedDate.localeCompare(a.watchedDate) || a.title.localeCompare(b.title));
  const repeat = [...rewatches.values()].sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
  let highlight: WrappedTicket | undefined;
  let highlightSub: string | undefined;
  if (rated.length) {
    const topRating = `${formatNumber(rated[0].rating!, t, Number.isInteger(rated[0].rating) ? 0 : 1)} / 5`;
    highlight = { id: "ratings", style: "cream", title: w.highlights, headline: rated[0].title, caption: `${num(recap.ratingsCount)} ${w.rated}`,
      rows: rated.slice(0, 10).map(f => ({ label: f.title, value: `${formatNumber(f.rating!, t, Number.isInteger(f.rating) ? 0 : 1)} / 5` })) };
    highlightSub = topRating;
  } else if (hasLeader(repeat)) {
    highlightSub = `${num(repeat[0].count)} ${repeat[0].count === 1 ? w.oneRewatch : w.rewatches}`;
    highlight = { id: "rewatch", style: "cream", title: w.rewatch, headline: repeat[0].title, caption: highlightSub, rows: [] };
  } else {
    const firstDate = selected.reduce((earliest, entry) => entry.watchedDate < earliest ? entry.watchedDate : earliest, selected[0].watchedDate);
    const first = selected.filter(entry => entry.watchedDate === firstDate);
    if (first.length === 1) {
      highlightSub = formatCalendarDate(firstDate, t);
      highlight = { id: "first", style: "cream", title: w.first, headline: first[0].title, caption: highlightSub, rows: [] };
    }
  }
  if (highlight) tickets.push(highlight);
  if (highlight) highlights.push({ label: highlight.title, value: highlight.headline, sub: highlightSub });
  if (hasRuntime) highlights.push({ label: w.estimatedTime, value: `${num(minutes)} ${w.minutes}`, sub: w.hoursShort(num(hours), num(remMinutes)) });
  const summary: WrappedTicket = { id: "summary", style: "summary", title: w.summary, headline: w.summaryTitle, caption: year,
    rows: [...highlights, { ...films, sub: year }, { ...sessions, sub: sessionsText }, { label: w.activity, value: monthName, sub: monthCaption }].slice(0, 4) };
  return recap.sessions <= 2 ? [cover, highlight ?? tickets[1], summary] : [...tickets, summary];
}
