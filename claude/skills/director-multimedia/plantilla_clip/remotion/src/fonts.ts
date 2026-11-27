import { continueRender, delayRender, staticFile } from "remotion";

// [familia, archivo, peso, estilo]
const FUENTES: [string, string, string, string][] = [
  // Las fuentes se instalan con instalar.ps1 (Google Fonts OFL + Heavy/Hand copiadas de las fuentes de tu Windows)
  ["Mont", "fonts/Montserrat-VF.ttf", "700", "normal"],
  ["Heavy", "fonts/Heavy.ttf", "900", "normal"],
  ["Hand", "fonts/Hand.ttf", "400", "normal"],
  ["Serif", "fonts/CormorantGaramond.ttf", "300 700", "normal"],
  // ── Subtítulos premium (referencias 07_Subtitulos_Premium) ──
  ["MontV", "fonts/Montserrat-VF.ttf", "100 900", "normal"],
  ["Inter", "fonts/Inter-VF.ttf", "100 900", "normal"],
  ["DMSerif", "fonts/DMSerifDisplay-Italic.ttf", "400", "italic"],
  ["Playfair", "fonts/PlayfairDisplay-Italic-VF.ttf", "400 900", "italic"],
  ["Vibes", "fonts/GreatVibes-Regular.ttf", "400", "normal"],
  // Opcionales (en public/fonts). Activarlas SOLO si un guion las usa: cada fuente extra hace más lenta la carga.
  // ["MontV", "fonts/Montserrat-Italic-VF.ttf", "100 900", "italic"],
  // ["DMSerif", "fonts/DMSerifDisplay-Regular.ttf", "400", "normal"],
  // ["Instrument", "fonts/InstrumentSerif-Regular.ttf", "400", "normal"],
  // ["Instrument", "fonts/InstrumentSerif-Italic.ttf", "400", "italic"],
  // ["Anton", "fonts/Anton-Regular.ttf", "400", "normal"],
];

// 1) Declarar las fuentes por CSS (el navegador las conserva aunque se reutilice la pestaña)
const css = FUENTES.map(
  ([family, file, weight, style]) =>
    `@font-face{font-family:"${family}";src:url("${staticFile(file)}") format("truetype");font-weight:${weight};font-style:${style};font-display:block;}`
).join("\n");
const tag = document.createElement("style");
tag.textContent = css;
document.head.appendChild(tag);

// 2) Esperar a que estén listas, con tiempo límite y reintento: nunca dejar la pestaña colgada
const handle = delayRender("Cargando fuentes", { timeoutInMilliseconds: 110000, retries: 2 });
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const desc = (f: [string, string, string, string]) => `${f[3] === "italic" ? "italic " : ""}${f[2].split(" ")[0]} 40px "${f[0]}"`;
const cargar = async () => {
  for (let intento = 0; intento < 3; intento++) {
    try {
      await Promise.race([Promise.all(FUENTES.map((f) => document.fonts.load(desc(f)))), espera(8000)]);
      if (FUENTES.every((f) => document.fonts.check(desc(f)))) return;
    } catch (e) {
      console.warn("reintento fuentes", e);
    }
    await espera(500);
  }
};
cargar().finally(() => continueRender(handle));
