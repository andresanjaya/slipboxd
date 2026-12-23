"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { useLanguage } from "@/i18n/provider";
import type { Language } from "@/i18n";

export function SiteHeader() {
  const pathname = usePathname();
  const { language, dictionary: t, setLanguage } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  return <>
    <a className="skip-link" href="#main">{t.nav.skip}</a>
    <header ref={headerRef} className="site-header shell">
      <Link href="/" className="wordmark" aria-label={t.nav.homeLabel}>slipboxd<span>.</span></Link>
      <span className="header-note">{t.header.note}</span>
      <div className="header-actions">
        <nav id="site-nav" className="site-nav" data-open={menuOpen ? "true" : "false"} aria-label={t.nav.primary}>
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined} onClick={() => setMenuOpen(false)}>{t.nav.create}</Link>
          <Link href="/charts" aria-current={pathname === "/charts" ? "page" : undefined} onClick={() => setMenuOpen(false)}>{t.nav.charts}</Link>
          <Link href="/wrapped" aria-current={pathname === "/wrapped" ? "page" : undefined} onClick={() => setMenuOpen(false)}>{t.nav.wrapped}</Link>
          <Link href="/about" aria-current={pathname === "/about" ? "page" : undefined} onClick={() => setMenuOpen(false)}>{t.nav.about}</Link>
        </nav>
        <div className="language-toggle" role="group" aria-label={t.nav.language}>
          {(["id", "en"] as Language[]).map(option => <span className="language-option" key={option}>{option === "en" && <span className="language-separator" aria-hidden="true">/</span>}<button type="button" aria-pressed={language === option} onClick={() => setLanguage(option)}>{option.toUpperCase()}</button></span>)}
        </div>
        <button ref={menuButtonRef} type="button" className="mobile-menu-toggle" aria-expanded={menuOpen} aria-controls="site-nav" aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu} onClick={() => setMenuOpen(open => !open)}>
          {menuOpen ? <X size={20} aria-hidden="true"/> : <Menu size={20} aria-hidden="true"/>}
        </button>
      </div>
    </header>
  </>;
}

export function SiteFooter() {
  const { dictionary: t } = useLanguage();
  return <footer className="site-footer shell">
    <div className="footer-brand"><span className="wordmark">slipboxd<span>.</span></span><p>{t.footer.note}</p></div>
    <p className="footer-credit">{t.footer.madeBy} <a href="https://www.instagram.com/skinnydookie/" target="_blank" rel="noopener noreferrer">Andre Sanjaya</a>.</p>
  </footer>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { dictionary: t } = useLanguage();
  useEffect(() => {
    const about = pathname === "/about";
    const charts = pathname === "/charts";
    const wrapped = pathname === "/wrapped";
    document.title = wrapped ? t.meta.wrappedTitle : about ? t.meta.aboutTitle : charts ? t.meta.chartsTitle : t.meta.homeTitle;
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) { description = document.createElement("meta"); description.name = "description"; document.head.append(description); }
    description.content = wrapped ? t.meta.wrappedDescription : about ? t.meta.aboutDescription : charts ? t.meta.chartsDescription : t.meta.homeDescription;
  }, [pathname, t]);
  return <div className="app-shell"><SiteHeader/>{children}<SiteFooter/></div>;
}
