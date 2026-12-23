import { useId, useLayoutEffect, type RefObject } from "react";
import type { WrappedTicket } from "@/lib/wrapped";
import { GenreCharacter } from "./wrapped-genre-character";

const palettes = {
  cover: ["#f6efe6", "#ffb089", "#5c63d8", "#72b7ff"],
  light: ["#f1f3f8", "#f7d49e", "#4b66d4", "#8ce4ff"],
  blue: ["#f2f0ff", "#b2c2ff", "#5c4dd6", "#79d8ff"],
  red: ["#f8ece2", "#ffae92", "#8e446b", "#92a4ff"],
  cream: ["#f8eef3", "#f3c0d1", "#6862c7", "#ffb998"],
  summary: ["#f5efe7", "#f9d2a8", "#5064c9", "#8fd4ff"],
} as const;

function printLines(text: string, max: number, limit: number) {
  const lines: string[] = [];
  let remaining = text.trim().replace(/\s+/g, " ");
  while (remaining && lines.length < limit) {
    const characters = Array.from(remaining);
    if (characters.length <= max) { lines.push(remaining); break; }
    const slice = characters.slice(0, max).join("");
    if (lines.length === limit - 1) { lines.push(characters.slice(0, max - 1).join("").trimEnd() + "…"); break; }
    const space = slice.lastIndexOf(" ");
    const end = space > 0 ? space : slice.length;
    lines.push(remaining.slice(0, end).trim());
    remaining = remaining.slice(end).trim();
  }
  return lines;
}

function NumberedRows({ rows, accent, photos }: { rows: WrappedTicket["rows"]; accent: string; photos?: ReadonlyMap<string, string> }) {
  const hasThumbnails = rows.some(row => row.genreId !== undefined || (row.profilePath && photos?.has(row.profilePath)));
  return <g>{rows.map((row, i) => {
    const y = 343 + i * 39;
    const photo = row.profilePath && photos?.get(row.profilePath);
    return <g key={i} data-rank={i + 1}>
      <path d={`M26 ${y - 21}H334`} stroke="#ede2ff" opacity=".19"/>
      <text x="28" y={y + 3} fontSize="11" fill={accent}>{String(i + 1).padStart(2, "0")}</text>
      {row.genreId !== undefined && <g transform={`translate(50 ${y - 17}) scale(.44)`}><GenreCharacter genreId={row.genreId}/></g>}
      {photo && <image x="54" y={y - 15} width="25" height="28" href={photo} preserveAspectRatio="xMidYMid slice" overflow="hidden" aria-hidden="true" data-director-photo="rank"/>}
      <text x={hasThumbnails ? "88" : "56"} y={y + 4} fontSize="16" data-width={hasThumbnails ? "190" : "218"} lengthAdjust="spacingAndGlyphs">{printLines(row.label, 30, 1)[0]}</text>
      <text x="332" y={y + 4} fontSize="17" textAnchor="end" data-width="50" lengthAdjust="spacingAndGlyphs" fill={accent}>{row.value}</text>
    </g>;
  })}</g>;
}

function FilmRanking({ rows, accent }: { rows: WrappedTicket["rows"]; accent: string }) {
  return <g>
    {rows.length > 5 && <path d="M180 275V519" stroke="#ffe8f6" opacity=".22"/>}
    {rows.map((row, i) => {
      const x = i < 5 ? 24 : 192;
      const y = 285 + (i % 5) * 47;
      return <g key={i} data-rank={i + 1} data-column={i < 5 ? "left" : "right"}>
        <path d={`M${x} ${y - 10}h144`} stroke="#ffe8f6" opacity=".27"/>
        <text x={x} y={y + 4} fontSize="9.5" fill={accent}>{String(i + 1).padStart(2, "0")}</text>
        <text x={x + 143} y={y + 4} fontSize="10" fill={accent} textAnchor="end">{row.value}</text>
        {printLines(row.label, 21, 2).map((line, n) => <text key={n} x={x} y={y + 19 + n * 13} fontSize="12.5" data-width="143" lengthAdjust="spacingAndGlyphs">{line}</text>)}
      </g>;
    })}
  </g>;
}

const refraction = "M-70 116C-14 40 62 128 144 82C216 42 256 -10 342 18C388 34 406 112 456 76L442 -58H-70Z";
const streakWave = "M-48 76C30 14 102 104 186 58C262 16 320 68 412 36L406 86C318 118 258 62 180 104C98 148 24 62 -46 118Z";
const star = "M0 -36L9 -10L36 0L9 10L0 36L-9 10L-36 0L-9 -10Z";

type Props = { ticket: WrappedTicket; year: string; position: number; count: number; scope: string; range?: string; artworkRef: RefObject<SVGSVGElement | null>; photos?: ReadonlyMap<string, string> };

export function WrappedArtwork({ ticket, year, position, count, scope, range, artworkRef, photos }: Props) {
  const [ink, accent, glow, prism] = palettes[ticket.style];
  const exposure = useId(), ribbon = useId(), halo = useId(), blur = useId(), streak = useId(), texture = useId(), foil = useId(), portrait = useId(), distortion = useId(), liquid = useId();
  const genre = ticket.id === "genres";
  const genreHero = ticket.id === "genre-hero";
  const runtime = ticket.id === "runtime";
  const credits = ticket.id === "directors" || ticket.id === "decades";
  const ratings = ticket.id === "ratings";
  const portraitHeadingLimit = credits ? 11 : 13;
  const profilePath = credits ? ticket.rows[0]?.profilePath : undefined;
  const leadPhoto = profilePath && photos?.get(profilePath);
  const title = [ticket.title, year, ticket.headline, ticket.caption, ticket.detail, ...ticket.rows.map(row => row.label + " " + row.value), scope, range].filter(Boolean).join(". ");
  useLayoutEffect(() => {
    const svg = artworkRef.current;
    let active = true;
    function fitText() {
      if (!active || !svg) return;
      for (const node of svg.querySelectorAll<SVGTextElement>("text[data-width]")) {
        node.removeAttribute("textLength");
        const width = node.dataset.width!;
        if (node.getComputedTextLength() > Number(width)) node.setAttribute("textLength", width);
      }
    }
    fitText();
    void document.fonts.ready.then(fitText);
    return () => { active = false; };
  }, [ticket, scope, range, artworkRef, photos]);

  const heading = (x: number, y: number, width: number, size: number, max: number, lines = 2) => printLines(ticket.headline, max, lines).map((line, i) =>
    <text key={i} x={x} y={y + i * (size + 1)} fontSize={size} letterSpacing="-1.3" data-width={width} lengthAdjust="spacingAndGlyphs">{line}</text>);
  const label = { fontFamily: "'Merchant Copy', monospace", fontWeight: 400, fill: "#e9e1f1" };
  return <svg ref={artworkRef} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 640" width="360" height="640" role="img" aria-label={title}
    data-testid="wrapped-artwork" fontFamily="Archivo, Arial, sans-serif" fontWeight="800" fill={ink}>
    <title>{title}</title>
    <defs>
      <linearGradient id={exposure} x1="0" y1="0" x2=".88" y2="1">
        <stop stopColor="#1c2254"/><stop offset=".24" stopColor={glow}/><stop offset=".5" stopColor={prism}/><stop offset=".72" stopColor={accent}/><stop offset=".9" stopColor={glow} stopOpacity=".48"/><stop offset="1" stopColor="#12131b" stopOpacity="0"/>
      </linearGradient>
      <linearGradient id={ribbon} x1="0" y1=".2" x2="1" y2=".85">
        <stop stopColor={prism} stopOpacity="0"/><stop offset=".22" stopColor={prism} stopOpacity=".85"/><stop offset=".52" stopColor="#ffffff" stopOpacity=".72"/><stop offset=".78" stopColor={accent} stopOpacity=".82"/><stop offset="1" stopColor={glow} stopOpacity="0"/>
      </linearGradient>
      <linearGradient id={foil} x1="0" y1="0" x2="1" y2="1"><stop stopColor={ink}/><stop offset=".36" stopColor={accent}/><stop offset=".76" stopColor={glow}/><stop offset="1" stopColor={prism}/></linearGradient>
      <radialGradient id={halo}><stop stopColor={glow} stopOpacity=".78"/><stop offset=".55" stopColor={prism} stopOpacity=".24"/><stop offset="1" stopColor={glow} stopOpacity="0"/></radialGradient>
      <filter id={blur} x="-35%" y="-35%" width="170%" height="170%"><feGaussianBlur stdDeviation="11 4"/></filter>
      <filter id={streak} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22 5"/></filter>
      <filter id={distortion} x="-45%" y="-50%" width="190%" height="200%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".011 .024" numOctaves="3" seed="17" result="warp"/>
        <feDisplacementMap in="SourceGraphic" in2="warp" scale="62" xChannelSelector="R" yChannelSelector="G"/>
        <feGaussianBlur stdDeviation="11 4"/>
      </filter>
      <filter id={liquid} x="-45%" y="-45%" width="190%" height="190%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".015 .019" numOctaves="3" seed="29" result="swirl"/>
        <feDisplacementMap in="SourceGraphic" in2="swirl" scale="52" xChannelSelector="R" yChannelSelector="B"/>
        <feGaussianBlur stdDeviation="7 4"/>
      </filter>
      <filter id={texture} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".68" numOctaves="3" seed="8"/>
        <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .30 .33 .27 0 -.44"/>
      </filter>
      <clipPath id={portrait}><rect x="209" y="169" width="108" height="120" rx="5"/></clipPath>
    </defs>
    <rect width="360" height="640" fill="#12131b"/>
    <ellipse cx={position % 2 ? 348 : 244} cy="40" rx="250" ry="228" fill={`url(#${halo})`} opacity=".88"/>
    <ellipse cx="64" cy="642" rx="252" ry="168" fill={`url(#${halo})`} opacity=".78"/>
    <g aria-hidden="true">
      <g transform={`translate(${position % 2 ? -24 : 26} ${runtime ? 6 : -4}) rotate(${position % 2 ? -10 : 8} 180 46)`} filter={`url(#${distortion})`} opacity={runtime || genreHero ? ".9" : ".72"}>
        <path d={refraction} fill={`url(#${exposure})`}/>
        <path d={streakWave} fill={`url(#${ribbon})`} opacity=".66"/>
        <path d="M-40 62C34 8 88 106 172 54S244 -6 296 28S358 76 416 48" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeOpacity=".44"/>
      </g>
      <g transform={`translate(${position % 2 ? 12 : -22} ${runtime ? 68 : 64})`} filter={`url(#${streak})`} opacity={runtime ? ".44" : ".26"}>
        <ellipse cx="180" cy="18" rx="188" ry="20" fill={`url(#${ribbon})`}/>
      </g>
      <g transform="translate(366 672) rotate(168)" filter={`url(#${distortion})`} opacity=".5">
        <path d={refraction} fill={`url(#${exposure})`}/>
        <path d={streakWave} fill={`url(#${ribbon})`} opacity=".55"/>
      </g>
      <path d="M335 103V118H320M25 103V118H40M25 594V608H40M335 594V608H320" fill="none" stroke={ink} strokeOpacity=".28"/>
      <path d="M0 112H108L116 107H216M184 606H262L271 602H360" fill="none" stroke={accent} strokeOpacity=".16"/>
    </g>
    <rect width="360" height="640" filter={`url(#${texture})`} opacity=".44"/>
    <g>
      <text x="24" y="92" fontSize="21" letterSpacing="-1.05" stroke="#12131b" strokeWidth="3" strokeOpacity=".42" paintOrder="stroke">slipboxd<tspan fill={accent}>.</tspan></text>
      <text x="335" y="90" textAnchor="end" fontSize="11" fill={ink} letterSpacing="1.3" stroke="#12131b" strokeWidth="2.4" strokeOpacity=".42" paintOrder="stroke">{year} / WRAPPED</text>
    </g>
    {ticket.style === "cover" ? <>
      <g aria-hidden="true" transform="translate(180 275) rotate(-18)">
        <ellipse rx="138" ry="62" fill={`url(#${halo})`}/>
        {[0, 1, 2, 3, 4, 5, 6].map(i => <ellipse key={i} rx={138 - i * 10} ry={49 - i * 5} fill="none"
          stroke={`url(#${foil})`} strokeWidth={i % 3 === 0 ? 6 : 2.3} opacity={1 - i * .08}/>)}
        <path d={star} fill={accent} transform="translate(102 -28) scale(.55)"/>
      </g>
      <text x="180" y="180" textAnchor="middle" fontSize="62" fontStyle="italic" letterSpacing="-5" fill={accent}>{year}</text>
      <text x="180" y="282" textAnchor="middle" fontSize="31" letterSpacing="-1.9" stroke="#13111c" strokeWidth="6" paintOrder="stroke">Cinema Wrapped</text>
      <text x="180" y="434" textAnchor="middle" fontSize="80" letterSpacing="-4" fill={accent} data-width="308" lengthAdjust="spacingAndGlyphs">{ticket.headline}</text>
      <text x="180" y="464" textAnchor="middle" fontSize="20">{ticket.caption}</text>
      <text x="180" y="492" textAnchor="middle" {...label} fontSize="17">{ticket.rows[0].value} {ticket.rows[0].label}</text>
    </> : ticket.style === "summary" ? <>
      <text x="24" y="144" fontSize="32" letterSpacing="-1.3" fill={ink} data-width="306" lengthAdjust="spacingAndGlyphs">{ticket.headline}</text>
      <g aria-hidden="true">
        <g filter={`url(#${liquid})`} opacity=".88">
          <path d="M-36 286C34 156 122 140 198 206C262 260 322 146 392 188L396 322C312 378 232 296 154 336C80 374 16 318 -34 348Z" fill={`url(#${exposure})`}/>
          <path d="M-24 268C58 196 138 286 226 226C296 178 340 232 394 214L390 256C328 286 276 232 212 274C132 326 56 244 -20 302Z" fill={`url(#${ribbon})`} opacity=".82"/>
        </g>
        {ticket.rows.map((row, i) => {
          const [x, y] = [[88, 156], [202, 170], [28, 232], [148, 246]][i];
          const photo = row.profilePath && photos?.get(row.profilePath);
          const trim = [prism, accent, "#8ea4ff", "#f6c993"][i];
          return <g key={row.label} transform={`translate(${x} ${y})`}>
            <rect x="3" y="6" width="102" height="92" rx="7" fill="#090a10" opacity=".68"/>
            <rect width="102" height="92" rx="7" fill="#191b2b" stroke={trim} strokeWidth="1.8" strokeOpacity=".86"/>
            <svg x="3" y="3" width="96" height="86" viewBox="0 0 96 86" overflow="hidden">
              <rect width="96" height="86" rx="5" fill="#1c1f34"/>
              <ellipse cx="48" cy="43" rx="46" ry="38" fill={trim} opacity=".14"/>
              {row.genreId !== undefined ? <g transform="translate(14 6) scale(.94)"><GenreCharacter genreId={row.genreId}/></g>
                : photo ? <image href={photo} width="96" height="86" preserveAspectRatio="xMidYMid slice"/>
                : <>
                  <path d="M0 15H96M0 71H96" fill="none" stroke={trim} strokeWidth="4" strokeDasharray="6 5" opacity=".52"/>
                  {i === 3 ? <>
                    <text x="48" y="45" textAnchor="middle" fontSize="17" fill={ink} data-width="82" lengthAdjust="spacingAndGlyphs">{printLines(row.value, 12, 1)[0]}</text>
                    {row.sub && <text x="48" y="60" textAnchor="middle" fontSize="10" fill={trim} data-width="80" lengthAdjust="spacingAndGlyphs">{row.sub}</text>}
                  </> : <>
                    <path d={star} transform="translate(48 39) scale(.58)" fill={`url(#${foil})`}/>
                    {row.sub && <text x="48" y="64" textAnchor="middle" fontSize="10" fill={trim} data-width="80" lengthAdjust="spacingAndGlyphs">{row.sub}</text>}
                  </>}
                </>}
            </svg>
          </g>;
        })}
      </g>
      {ticket.rows.map((row, i) => {
        const x = i % 2 ? 190 : 25, y = i < 2 ? 386 : 472;
        const lines = printLines(row.value, 16, 2);
        return <g key={row.label} data-summary-fact="">
          <path d={`M${x} ${y - 16}h144`} stroke={ink} strokeOpacity=".26"/>
          <text x={x} y={y} fontSize="11" fill={accent} data-width="145" lengthAdjust="spacingAndGlyphs">{row.label}</text>
          {lines.map((line, n) => <text key={n} x={x} y={y + 22 + n * 18} fontSize="17.5" letterSpacing="-.4" data-width="144" lengthAdjust="spacingAndGlyphs">{line}</text>)}
          {row.sub && <text x={x} y={y + 23 + lines.length * 18} {...label} fontSize="13.5" fill="#d4d2e8" data-width="144" lengthAdjust="spacingAndGlyphs">{row.sub}</text>}
        </g>;
      })}
    </> : genreHero || runtime ? <>
      <text x="180" y={runtime ? "244" : "162"} textAnchor="middle" fontSize={runtime ? "21" : "17"} fill={accent} letterSpacing=".45">{ticket.title}</text>
      {runtime ? <>
        <ellipse aria-hidden="true" cx="180" cy="316" rx="156" ry="74" fill={`url(#${halo})`} opacity=".52"/>
        <ellipse aria-hidden="true" cx="180" cy="316" rx="136" ry="26" fill={prism} opacity=".16" filter={`url(#${streak})`}/>
        <text x="180" y="344" textAnchor="middle" fontSize="92" letterSpacing="-5" fill={ink} data-width="314" lengthAdjust="spacingAndGlyphs">{ticket.headline}</text>
        <text x="180" y="388" textAnchor="middle" fontSize="18" fill={accent} data-width="306" lengthAdjust="spacingAndGlyphs">{ticket.caption}</text>
        {ticket.detail && <text x="180" y="422" textAnchor="middle" {...label} fontSize="16" fill="#d8dcf2" data-width="306" lengthAdjust="spacingAndGlyphs">{ticket.detail}</text>}
      </> : <>
        {printLines(ticket.headline, 18, 2).map((line, i) => <text key={i} x="180" y={212 + i * 36} textAnchor="middle" fontSize="40" letterSpacing="-1.6"
          data-width="311" lengthAdjust="spacingAndGlyphs">{line}</text>)}
        <g aria-hidden="true">
          <ellipse cx="180" cy="356" rx="146" ry="86" fill={`url(#${halo})`} opacity=".55"/>
          <g filter={`url(#${liquid})`} opacity=".85">
            <path d="M-24 374C38 292 114 282 184 314C254 346 312 288 386 324C396 368 346 418 286 414C220 410 182 448 110 428C46 410 6 426 -24 374Z" fill={`url(#${exposure})`}/>
            <path d="M-10 364C64 316 128 384 206 340C272 302 324 344 378 332L372 368C310 390 258 348 194 382C120 422 58 358 -8 394Z" fill={`url(#${ribbon})`} opacity=".78"/>
          </g>
          <g transform="translate(72 246) scale(3)" data-genre-hero=""><GenreCharacter genreId={ticket.rows[0].genreId}/></g>
        </g>
        <text x="180" y="492" textAnchor="middle" fontSize="19" fill={accent}>{ticket.caption}</text>
        {ticket.detail && printLines(ticket.detail, 36, 2).map((line, i) => <text key={i} x="180" y={518 + i * 18} textAnchor="middle" {...label} fontSize="15.5" fill="#dad8ef" data-width="306" lengthAdjust="spacingAndGlyphs">{line}</text>)}
      </>}
    </> : <>
      <text x="25" y="151" fontSize="13" letterSpacing="1.3" fill={accent}>{ticket.title.toUpperCase()}</text>
      {genre || credits ? <>
        <g aria-hidden="true" data-wrapped-portrait-frame="">
          <rect x="205" y="165" width="119" height="133" rx="7" fill={glow} opacity=".64" filter={`url(#${blur})`}/>
          <rect x="204" y="164" width="118" height="130" rx="8" fill="#22212b" stroke={accent} strokeOpacity=".72"/>
          <rect x="209" y="169" width="108" height="120" rx="5" fill={`url(#${halo})`} stroke={ink} strokeOpacity=".18"/>
          {genre
            ? <g transform="translate(219 185) scale(1.22)"><GenreCharacter genreId={ticket.rows[0].genreId}/></g>
            : leadPhoto ? <image x="209" y="169" width="108" height="120" href={leadPhoto} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${portrait})`} data-director-photo="hero"/>
            : <g transform="translate(262 229)" stroke={`url(#${foil})`} fill="none" data-director-fallback="">
              <circle r="39" strokeWidth="3"/><circle r="31" strokeWidth="1" opacity=".7"/>
              {[0, 60, 120, 180, 240, 300].map(angle => <path key={angle} d="M0 -30L20 -12L9 5L-19 -12Z" transform={`rotate(${angle})`}
                fill={glow} fillOpacity=".36" strokeWidth="1.4"/>)}
              <circle r="10" fill="#13121b" stroke={accent}/><circle cx="15" cy="-13" r="4" fill={accent} stroke="none"/>
            </g>}
        </g>
        {heading(24, 205, 163, 30, portraitHeadingLimit, 3)}
        <text x="26" y={232 + (printLines(ticket.headline, portraitHeadingLimit, 3).length - 1) * 31} {...label} fontSize="15" data-width="162" lengthAdjust="spacingAndGlyphs">{ticket.caption}</text>
        <NumberedRows rows={ticket.rows} accent={accent} photos={photos}/>
      </> : ratings ? <>
        <g aria-hidden="true" transform="translate(281 207) rotate(13)">
          <path d={star} fill={`url(#${foil})`} stroke={accent} strokeWidth="1.2"/>
          <path d={star} transform="translate(40 -29) scale(.26)" fill={ink}/>
          <path d={star} transform="translate(-39 32) scale(.19)" fill={ink}/>
        </g>
        {heading(24, 193, 222, 25, 18, 2)}
        <text x="26" y="249" {...label} fontSize="16">{ticket.caption}</text>
        <FilmRanking rows={ticket.rows} accent={accent}/>
      </> : <>
        {ticket.activity ? <>
          <g aria-hidden="true">
            {ticket.activity.map((n, i, all) => {
              const max = Math.max(1, ...all), h = Math.max(3, n / max * 138);
              return <g key={i}><rect x={29 + i * 25.5} y={456 - h} width="17" height={h} rx="4" fill={n === max ? accent : glow}/>
                <text x={37.5 + i * 25.5} y="477" textAnchor="middle" fontSize="11">{i + 1}</text></g>;
            })}
          </g>
          {heading(24, 218, 308, 53, 11)}
          <text x="26" y="282" {...label} fontSize="17">{ticket.caption}</text>
        </> : <>
          {heading(24, 205, 308, 35, 18, 3)}
          <g aria-hidden="true" transform="translate(180 404) rotate(-17)">
            <path d={star} transform="scale(1.85)" fill={`url(#${foil})`}/>
            <path d={star} transform="translate(72 -34) scale(.58)" fill={accent}/>
            <path d={star} transform="translate(-69 29) scale(.42)" fill={ink}/>
          </g>
          <text x="26" y="314" {...label} fontSize="17" data-width="308" lengthAdjust="spacingAndGlyphs">{ticket.caption}</text>
        </>}
      </>}
    </>}
    <path d="M25 557H335" stroke={ink} strokeOpacity=".44"/>
    <text x="26" y="579" {...label} fontSize="16" data-width="260" lengthAdjust="spacingAndGlyphs">{scope}</text>
    {range && <text x="26" y="596" {...label} fontSize="15" data-width="308" lengthAdjust="spacingAndGlyphs">{range}</text>}
    <text x="334" y="579" fontSize="11" fill={accent} textAnchor="end">{String(position).padStart(2, "0")} / {String(count).padStart(2, "0")}</text>
  </svg>;
}
