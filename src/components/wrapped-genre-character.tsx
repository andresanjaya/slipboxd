import { useId } from "react";

type Character = {
  kind: string;
  light: string;
  shade: string;
  trim: string;
  head?: string;
  costume: string;
  accent?: string;
  face?: "sad" | "serious" | "visor" | "happy";
};

const characters: Record<number, Character> = {
  12: { kind: "explorer", light: "#ffd391", shade: "#c47043", trim: "#f6c057",
    costume: "M14 30Q16 27 22 26L25 17Q27 13 35 15Q43 13 46 18L49 26L55 28Q58 32 52 34H19Q11 33 14 30Z M22 55Q36 61 50 55L47 62H39L35 66L31 62H24Z",
    accent: "M22 27Q36 29 49 27" },
  14: { kind: "wizard", light: "#e2d2ff", shade: "#a184d6", trim: "#8276d9",
    costume: "M15 32L23 27L29 12Q33 3 49 8L43 14L47 26L56 29Q59 34 52 35H19Q13 35 15 32Z",
    accent: "M35 18V24M32 21H38" },
  16: { kind: "toon", light: "#ffcaea", shade: "#dc75a9", trim: "#ef9cc9",
    head: "M16 34Q11 24 12 16Q12 10 18 10Q24 10 28 24Q35 22 43 24Q47 10 53 11Q60 12 58 20L54 34Q59 41 55 53Q51 62 36 63Q20 63 15 55Q10 44 16 34Z",
    costume: "M17 21Q15 14 19 16L24 27 M49 26L53 16Q56 14 54 21", face: "happy" },
  18: { kind: "performer", light: "#f6cee8", shade: "#ba80b7", trim: "#8d6abb",
    costume: "M16 36Q14 17 33 15Q51 13 56 31L52 39Q48 34 45 26Q35 35 16 36Z",
    accent: "M46 50q4 4 0 7q-4 -1 0 -7Z", face: "sad" },
  27: { kind: "ghost", light: "#f4f0ce", shade: "#8ebf9f", trim: "#aadaac",
    head: "M14 57L16 36Q17 16 35 16Q55 16 56 37L59 58Q58 62 53 60L47 57L42 62L35 58L29 62L22 57L17 60Q12 62 14 57Z",
    costume: "", face: "sad" },
  28: { kind: "racer", light: "#d0c9ff", shade: "#7067cd", trim: "#a58ce9",
    head: "M13 43Q12 19 36 17Q58 17 59 43L53 56L45 63H28L19 57Z",
    costume: "M15 37L22 25L33 20L30 29L48 29L43 21L53 29L58 37L49 34H23Z M24 53L32 57H41L49 53",
    face: "visor" },
  35: { kind: "jester", light: "#ffe18b", shade: "#d98b53", trim: "#f9b95b",
    costume: "M17 34Q11 27 11 17Q21 15 34 27Q46 16 59 18Q59 27 54 34Q37 29 17 34Z",
    accent: "M11 15h.1M59 16h.1", face: "happy" },
  36: { kind: "regent", light: "#f9dfac", shade: "#b6906e", trim: "#e5b96a",
    costume: "M19 33L16 18L27 23L35 13L44 23L54 18L52 33Q35 30 19 33Z",
    accent: "M35 21L38 25L35 29L32 25Z" },
  37: { kind: "cowboy", light: "#ffdb9f", shade: "#bc784e", trim: "#af7950",
    costume: "M12 30L21 27L25 17Q28 14 35 19L42 15Q47 15 50 27L59 29Q64 32 57 35H16Q9 34 12 30Z M23 55Q35 59 48 55L43 62L35 65Z",
    accent: "M22 28Q35 30 49 28" },
  53: { kind: "shadow", light: "#edb4b9", shade: "#ad727f", trim: "#70526e",
    head: "M12 58Q11 29 25 17Q36 9 46 17Q61 31 60 58L47 63H24Z",
    costume: "M15 55Q16 31 29 20Q36 15 44 20Q56 34 58 55L49 52Q50 35 36 27Q23 35 23 52Z", face: "serious" },
  80: { kind: "rogue", light: "#e8c7a3", shade: "#bd9270", trim: "#695a86",
    costume: "M15 32Q18 19 34 18Q50 17 56 28L51 32H22Z M21 52Q36 58 51 52L47 60L36 64L26 60Z",
    face: "visor" },
  99: { kind: "filmmaker", light: "#c7e8dc", shade: "#75a699", trim: "#7da8a0",
    costume: "M16 30Q20 17 35 17Q50 17 55 29L51 31H22Z M43 50H56Q59 50 59 54V58Q59 61 56 61H43Q40 61 40 58V54Q40 50 43 50Z M59 54L64 51V60L59 58Z",
    accent: "M46 53H51" },
  878: { kind: "astronaut", light: "#c3ecff", shade: "#7c9bcf", trim: "#a8bfdc",
    head: "M11 41Q11 16 35 16Q59 16 59 41Q59 59 45 63H25Q11 59 11 41Z",
    costume: "M28 58H43L47 63H23Z M35 16L39 11H45", accent: "M29 23Q35 21 42 23", face: "visor" },
  9648: { kind: "detective", light: "#cde3ea", shade: "#8ba5be", trim: "#778da7",
    costume: "M13 30L22 26L25 16L34 19L45 15L50 26L59 30L56 33H16Z M49 48a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z M58 53l7 7l-3 3l-7 -8Z",
    accent: "M51 47l4 -3", face: "serious" },
  10402: { kind: "musician", light: "#f2cfeb", shade: "#b28bd6", trim: "#9b78bf",
    costume: "M13 43V35Q13 16 35 16Q58 16 58 35V43H53V35Q53 22 35 22Q18 22 18 35V43Z M12 39H19V53H12Q9 51 9 46Q9 41 12 39Z M52 39H59Q62 41 62 46Q62 51 59 53H52Z",
    accent: "M30 26Q36 24 41 26", face: "happy" },
  10749: { kind: "heart", light: "#ffc9df", shade: "#db78a2", trim: "#ffa7cc",
    head: "M35 64Q14 54 11 39Q8 23 21 20Q30 18 35 27Q40 18 50 20Q63 23 60 39Q57 54 35 64Z",
    costume: "", accent: "M18 31Q20 25 25 25" },
  10751: { kind: "bear", light: "#f8deae", shade: "#be947c", trim: "#d6a68c",
    head: "M17 30Q9 25 13 17Q18 11 24 20Q35 16 46 20Q52 11 58 17Q63 24 54 30Q60 37 58 48Q56 63 35 63Q14 63 12 48Q10 37 17 30Z",
    costume: "M26 49Q35 44 44 49Q45 56 35 58Q25 56 26 49Z" },
  10752: { kind: "marshal", light: "#e2e9ae", shade: "#8fa26f", trim: "#a6b584",
    costume: "M14 34Q14 17 34 16Q53 16 56 32L53 35H18Z M49 52L50 57L45 61",
    accent: "M24 25l8 -2m9 3l6 -1", face: "serious" },
  10770: { kind: "television", light: "#cee1ff", shade: "#829fce", trim: "#8f9fe1",
    head: "M11 34Q11 23 24 23H47Q59 23 59 34V51Q59 61 47 61H23Q11 61 11 51Z",
    costume: "M28 23L22 14M41 23L49 14 M20 56H49",
    face: "visor" },
};

const defaultCharacter: Character = {
  kind: "cinephile", light: "#e0cefa", shade: "#a68acb", trim: "#af92d9", costume: "M18 32Q16 18 33 16Q48 14 54 30L47 33H23Z",
};

export function GenreCharacter({ genreId }: { genreId?: number }) {
  const gradient = useId();
  const c = characters[genreId ?? 0] ?? defaultCharacter;
  const visor = c.face === "visor";
  return <svg width="72" height="72" viewBox="0 0 72 72" overflow="hidden" aria-hidden="true" data-genre-character={c.kind}>
    <defs><radialGradient id={gradient} cx=".35" cy=".32" r=".71">
      <stop stopColor="#fff5e9"/><stop offset=".45" stopColor={c.light}/><stop offset="1" stopColor={c.shade}/>
    </radialGradient></defs>
    <ellipse cx="36" cy="65" rx="22" ry="3" fill="#111520" opacity=".28"/>
    <path d={c.head ?? "M14 42Q14 19 35 19Q57 19 57 42Q57 62 35 63Q14 62 14 42Z"} fill={`url(#${gradient})`} stroke="#241f2a" strokeWidth="1.5"/>
    {c.costume && <path d={c.costume} fill={c.trim} stroke="#241f2a" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/>}
    {visor && <rect x="22" y="36" width="27" height="14" rx="6" fill="#28283a" stroke={c.light} strokeWidth="1"/>}
    <g fill={visor ? c.light : "#29222c"}>
      <ellipse cx="29" cy="42.5" rx="2" ry="2.7"/><ellipse cx="42" cy="42.5" rx="2" ry="2.7"/>
      {!visor && <path d={c.face === "sad" ? "M32 51q3.5 -4 7 0" : c.face === "serious" ? "M33 51h5" : c.face === "happy" ? "M31 49q4.5 7 9 0Z" : "M32 50q3.5 4 7 0"}
        fill={c.face === "happy" ? "#29222c" : "none"} stroke="#29222c" strokeWidth="1.35" strokeLinecap="round"/>}
    </g>
    {c.accent && <path d={c.accent} stroke="#fff0e2" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" fill="none"/>}
  </svg>;
}
