import { continueRender, delayRender, staticFile } from "remotion";
const FUENTES: [string, string, string, string][] = [
  ["MontV", "fonts/Montserrat-VF.ttf", "100 900", "normal"],
  ["Cormorant", "fonts/CormorantGaramond.ttf", "300 700", "normal"],
  ["Didone", "fonts/DMSerifDisplay-Regular.ttf", "400", "normal"],
  ["Playfair", "fonts/PlayfairDisplay-Italic-VF.ttf", "400 900", "italic"],
  ["Vibes", "fonts/GreatVibes-Regular.ttf", "400", "normal"],
];
const css = FUENTES.map(([f, file, w, s]) => `@font-face{font-family:"${f}";src:url("${staticFile(file)}") format("truetype");font-weight:${w};font-style:${s};font-display:block;}`).join("\n");
const tag = document.createElement("style"); tag.textContent = css; document.head.appendChild(tag);
const handle = delayRender("Cargando fuentes", { timeoutInMilliseconds: 110000, retries: 2 });
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const desc = (f: [string, string, string, string]) => `${f[3] === "italic" ? "italic " : ""}${f[2].split(" ")[0]} 40px "${f[0]}"`;
(async () => {
  for (let i = 0; i < 3; i++) {
    try { await Promise.race([Promise.all(FUENTES.map((f) => document.fonts.load(desc(f)))), espera(8000)]); if (FUENTES.every((f) => document.fonts.check(desc(f)))) return; } catch {}
    await espera(500);
  }
})().finally(() => continueRender(handle));
