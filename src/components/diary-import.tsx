"use client";

import { useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { ArrowUpRight, CloudUpload, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/i18n/provider";
import type { ImportResult } from "@/lib/model";

type ImportMode = "file" | "rss";

export function DiaryImport({ rssEnabled, onImport, headingRef }: {
  rssEnabled: boolean;
  onImport: (result: ImportResult) => void;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  const { language, dictionary: t } = useLanguage();
  const [username, setUsername] = useState("");
  const [sourceTab, setSourceTab] = useState<ImportMode>("file");
  const [loading, setLoading] = useState<ImportMode | null>(null);
  const [error, setError] = useState<{ mode: ImportMode; code: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function upload(file: File) {
    if (request.current) return;
    if (!/^diary\.csv$/i.test(file.name)) {
      setError({ mode: "file", code: "file-type" });
      if (fileInput.current) fileInput.current.value = "";
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setLoading("file"); setError(null);
    try {
      const { importExportFile } = await import("@/lib/import-export");
      const result = await importExportFile(file);
      if (!controller.signal.aborted) onImport(result);
    } catch (caught) {
      const code = typeof caught === "object" && caught && "code" in caught && typeof caught.code === "string" ? caught.code : "unknown";
      setError({ mode: "file", code });
    } finally {
      request.current = null;
      setLoading(null);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function loadRss(event: FormEvent) {
    event.preventDefault();
    if (request.current) return;
    setError(null);
    if (!/^[a-z0-9][a-z0-9_-]{0,39}$/i.test(username.trim())) { setError({ mode: "rss", code: "username-invalid" }); return; }
    setLoading("rss");
    const controller = new AbortController(); request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 12_000);
    try {
      const response = await fetch(`/api/rss?username=${encodeURIComponent(username.trim())}`, { signal: controller.signal });
      const result = await response.json();
      if (!response.ok) {
        const statusCode = response.status === 504 ? "rss-timeout" : response.status === 404 ? "rss-not-found" : response.status === 503 ? "rss-disabled" : "rss-network";
        setError({ mode: "rss", code: typeof result.code === "string" ? result.code : statusCode });
        return;
      }
      if (!controller.signal.aborted) onImport(result as ImportResult);
    } catch { setError({ mode: "rss", code: controller.signal.aborted ? "rss-timeout" : "rss-network" }); }
    finally { clearTimeout(timeout); request.current = null; setLoading(null); }
  }

  const errorMessage = error ? error.code === "username-invalid" ? t.usernameInvalid : t.errors[error.code] ?? (error.mode === "file" ? t.errorFallback : t.rssFallback) : "";

  return <div className="source-area"><div className="section-heading"><span className="step">01</span><h2 id="source-heading" ref={headingRef} tabIndex={-1}>{t.landing.start}</h2></div>
    <p className="muted">{t.landing.startNote}</p>
    <div className="source-tabs" role="tablist" aria-label={language === "en" ? "Choose data source" : "Pilih sumber data"}><Button variant="ghost" type="button" role="tab" aria-selected={sourceTab === "file"} onClick={() => setSourceTab("file")}><CloudUpload aria-hidden="true" size={14}/>{t.landing.uploadTab}</Button><Button variant="ghost" type="button" role="tab" aria-selected={sourceTab === "rss"} onClick={() => setSourceTab("rss")}><UserRound aria-hidden="true" size={14}/>Letterboxd username</Button></div>
    <div className="source-cards">
      <section className="source-card" aria-labelledby="upload-title" hidden={sourceTab !== "file"} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (file) void upload(file); }}><div className="card-icon" aria-hidden="true"><CloudUpload size={34} strokeWidth={2.3}/></div><h3 id="upload-title">{t.landing.uploadTitle}</h3><p>{t.landing.uploadBody}</p>
        <p className="source-scope">{t.landing.uploadScope}</p>
        <a className="text-link" href="https://letterboxd.com/user/exportdata/" target="_blank" rel="noopener noreferrer">{t.landing.exportLink.replace(/\s*↗$/, "")} <ArrowUpRight size={13} aria-hidden="true"/></a>
        <Button type="button" className="file-label" disabled={!!loading} onClick={() => fileInput.current?.click()}>{t.landing.chooseFile}</Button>
        <input ref={fileInput} id="diary-file" type="file" accept=".csv,text/csv" disabled={!!loading} aria-label={t.landing.chooseFile} aria-describedby={error?.mode === "file" ? "file-error file-help" : "file-help"} aria-invalid={error?.mode === "file"} onChange={event => { const file = event.target.files?.[0]; if (file) void upload(file); }}/>
        <p id="file-help" className="small muted">{t.landing.fileHelp}</p>
        {error?.mode === "file" && <div id="file-error" className="error" role="alert"><p>{errorMessage}</p><Button variant="link" className="text-button" onClick={() => fileInput.current?.click()}>{t.landing.chooseAnother}</Button></div>}
      </section>
      <section className="source-card" aria-labelledby="rss-title" hidden={sourceTab !== "rss"}><div className="card-icon" aria-hidden="true">@</div><h3 id="rss-title">{t.landing.usernameTitle}</h3><p>{t.landing.usernameBody}</p>
        <p className="source-scope">{t.landing.usernameScope}</p>
        {rssEnabled ? <form onSubmit={loadRss} noValidate><Field><FieldLabel htmlFor="username">{t.landing.usernameLabel}</FieldLabel><Input id="username" className="username-input" value={username} onChange={event => setUsername(event.target.value)} placeholder={t.landing.usernamePlaceholder} autoCapitalize="none" spellCheck={false} autoComplete="off" maxLength={40} disabled={!!loading} aria-invalid={error?.mode === "rss"} aria-describedby={error?.mode === "rss" ? "rss-error" : undefined}/></Field>
          <Button className="primary" type="submit" disabled={!!loading}>{loading === "rss" ? t.landing.loadingRss : error?.mode === "rss" ? t.landing.retry : t.landing.load}<ArrowUpRight size={16} aria-hidden="true"/></Button>
        </form> : <p className="notice">{t.landing.rssDisabled}</p>}
        {error?.mode === "rss" && <div id="rss-error" className="error" role="alert"><p>{errorMessage}</p><Button variant="link" className="text-button" onClick={() => setSourceTab("file")}>{t.landing.uploadInstead}</Button></div>}
      </section>
    </div>
    <p role="status" aria-live="polite" className="status">{loading === "file" ? t.landing.readingFile : loading === "rss" ? t.landing.loadingRss : t.landing.privacyStatus}</p>
  </div>;
}
