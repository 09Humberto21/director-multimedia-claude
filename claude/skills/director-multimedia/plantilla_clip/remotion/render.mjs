// Uso:
//   node render.mjs stills 0.5,9,21.5,...   -> fotogramas de prueba en ../render/stills
//   node render.mjs video                   -> video completo (sin audio) en ../render/overlay.mp4
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition, openBrowser } from "@remotion/renderer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import os from "os";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, "..", "render");
const CFG = JSON.parse(fs.readFileSync(process.env.DM_CONFIG || path.join(os.homedir(), ".claude", "skills", "director-multimedia", "config.json"), "utf8").replace(/^\uFEFF/, ""));
// Chrome instalado si existe; si no, Remotion descarga su navegador la primera vez
const CHROME = CFG.chrome && fs.existsSync(CFG.chrome) ? CFG.chrome : undefined;
const [modo, lista, escala] = process.argv.slice(2);

const serveUrl = await bundle({ entryPoint: path.resolve(__dirname, "src/index.ts"), publicDir: path.resolve(__dirname, "public") });

if (modo === "bloques") {
  // Render por bloques: cada bloque abre un navegador NUEVO (evita que Chrome se sature)
  // y los bloques ya terminados se saltan, asi se puede retomar si algo falla.
  const dir = path.join(OUT, "bloques");
  fs.mkdirSync(dir, { recursive: true });
  const TAM = 600; // 20 s por bloque
  const b0 = await openBrowser("chrome", { browserExecutable: CHROME });
  const comp = await selectComposition({ serveUrl, id: "Clip", puppeteerInstance: b0, browserExecutable: CHROME });
  await b0.close({ silent: true });
  const total = comp.durationInFrames;
  const nombres = [];
  for (let ini = 0, k = 0; ini < total; ini += TAM, k++) {
    const fin = Math.min(total - 1, ini + TAM - 1);
    const out = path.join(dir, `b${String(k).padStart(2, "0")}.mp4`);
    nombres.push(out);
    if (fs.existsSync(out + ".ok")) { console.log(`bloque ${k} ya listo`); continue; }
    for (let intento = 1; intento <= 3; intento++) {
      const br = await openBrowser("chrome", { browserExecutable: CHROME });
      try {
        const c = await selectComposition({ serveUrl, id: "Clip", puppeteerInstance: br, browserExecutable: CHROME });
        await renderMedia({
          composition: c, serveUrl, codec: "h264", crf: 12, jpegQuality: 98, muted: true, frameRange: [ini, fin],
          outputLocation: out, puppeteerInstance: br, browserExecutable: CHROME, concurrency: 3,
          timeoutInMilliseconds: 120000,
        });
        fs.writeFileSync(out + ".ok", "ok");
        console.log(`bloque ${k} listo (${ini}-${fin}) ${new Date().toLocaleTimeString()}`);
        break;
      } catch (e) {
        console.log(`bloque ${k} intento ${intento} fallo: ${String(e.message).slice(0, 160)}`);
        if (intento === 3) throw e;
      } finally {
        await br.close({ silent: true }).catch(() => {});
      }
    }
  }
  fs.writeFileSync(path.join(OUT, "lista_bloques.txt"), nombres.map((n) => `file '${n.replace(/\\/g, "/")}'`).join("\n"));
  console.log("bloques ok");
  process.exit(0);
}

const browser = await openBrowser("chrome", { browserExecutable: CHROME });
try {
  const composition = await selectComposition({ serveUrl, id: "Clip", puppeteerInstance: browser, browserExecutable: CHROME });
  if (modo === "stills") {
    const dir = path.join(OUT, "stills");
    fs.mkdirSync(dir, { recursive: true });
    for (const s of lista.split(",")) {
      const frame = Math.round(parseFloat(s) * 30);
      const output = path.join(dir, `t_${s.replace(".", "_")}.jpg`);
      await renderStill({ composition, serveUrl, frame, output, imageFormat: "jpeg", jpegQuality: 90, puppeteerInstance: browser, browserExecutable: CHROME, scale: parseFloat(escala ?? "0.5") });
      console.log("still", s);
    }
  } else {
    let last = -1;
    await renderMedia({
      composition,
      serveUrl,
      codec: "h264",
      crf: 12,
      jpegQuality: 98,
      muted: true,
      outputLocation: path.join(OUT, "overlay.mp4"),
      puppeteerInstance: browser,
      browserExecutable: CHROME,
      concurrency: 3,
      timeoutInMilliseconds: 180000,
      offthreadVideoCacheSizeInBytes: 1024 * 1024 * 1024,
      onProgress: ({ progress }) => {
        const p = Math.floor(progress * 20);
        if (p !== last) { last = p; console.log(`render ${Math.round(progress * 100)}%`); }
      },
    });
    console.log("video ok");
  }
} finally {
  await browser.close({ silent: true });
}
