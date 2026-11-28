/**
 * Composición genérica guiada por guion.json (receta aprobada 2026-11-27).
 * Cada elemento de guion.elementos tiene un "tipo" y sus tiempos en segundos del video FINAL.
 * Ver GUIA_GUION.md en la plantilla para el formato completo.
 */
import React from "react";
import { AbsoluteFill, Easing, Freeze, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import "./fonts";
import edlJson from "./edl.json";
import guionJson from "./guion.json";
import pistaJson from "./cara_pista.json";

type Seg = { out_in: number; out_out: number; zoom: number };
type Palabra = { word: string; start: number; end: number; seg: number };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type El = Record<string, any>;
const edl = edlJson as unknown as { duracion: number; segmentos: Seg[]; palabras: Palabra[] };
const guion = guionJson as unknown as {
  cara?: { x: number; y: number };
  anclas?: [number, number, number][];
  filtros?: { a: number; b: number; sat: number; bri: number }[];
  correcciones?: Record<string, string>;
  subtitulos?: {
    estilo?: "premium" | "clasico";
    y?: number;
    size?: number;
    ocultar?: [number, number][];
    acentos?: { w: string; c?: string; t?: number }[];
    serif?: string[];
  };
  cuenta?: { titulo: string; banco: string; tipo: string; numero: string; titular: string };
  extra_final?: number;
  elementos: El[];
};

const W = 1080;
const H = 1920;
const FPS = 30;
const C = { oro: "#FFCF4A", oro2: "#FFB21E", papel: "#F3EADA", tinta: "#16130F", azul: "#3C5DA8", rojo: "#D6322E" };
const col = (c?: string) => (c && c in C ? C[c as keyof typeof C] : c ?? "#FFFFFF");
const SOMBRA = "0 4px 16px rgba(0,0,0,0.7)";
const els = (tipo: string) => guion.elementos.filter((e) => e.tipo === tipo);

// ───────────── utilidades ─────────────
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const entre = (t: number, a: number, b: number) => t >= a && t < b;
const CL = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };
function vida(t: number, a: number, b: number, ent = 0.3, sal = 0.3) {
  if (t < a || t > b) return 0;
  return Math.min(
    interpolate(t, [a, a + ent], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) }),
    interpolate(t, [b - sal, b], [1, 0], { ...CL, easing: Easing.in(Easing.cubic) })
  );
}
const pop = (t: number, a: number, dur = 0.38, desde = 0.6) =>
  interpolate(t, [a, a + dur], [desde, 1], { ...CL, easing: Easing.out(Easing.back(2.2)) });
function rnd(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}
function rasgado(seed: number, n = 22, amp = 2.2) {
  const top: string[] = [];
  const bot: string[] = [];
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * 100;
    top.push(`${x}% ${rnd(seed + i) * amp}%`);
    bot.push(`${100 - x}% ${100 - rnd(seed + 50 + i) * amp}%`);
  }
  return `polygon(${top.join(",")},${bot.join(",")})`;
}
const fuente = (e?: string) => (e === "mano" ? "Hand" : e === "serif" ? "Serif" : e === "mont" ? "Mont" : "Heavy");

// ───────────── cámara ─────────────
const CARA = guion.cara ?? { x: 540, y: 610 };
// Si existe cara_pista.json (seguir_cara.py), la cámara acompaña a la persona fotograma a fotograma
const PISTA = pistaJson as unknown as { x: number[]; y: number[] };
function caraEn(t: number) {
  if (!PISTA.x.length) return CARA;
  const i = clamp(Math.round(t * FPS), 0, PISTA.x.length - 1);
  return { x: PISTA.x[i], y: PISTA.y[i] };
}
function segActual(t: number) {
  const s = edl.segmentos;
  for (let i = 0; i < s.length; i++) if (t >= s[i].out_in && t < s[i].out_out) return s[i];
  return s[s.length - 1];
}
function ancla(t: number) {
  let v = 0.36;
  for (const [a, b, val] of guion.anclas ?? [])
    v += (val - 0.36) * interpolate(t, [a, a + 0.45, b - 0.45, b], [0, 1, 1, 0], { ...CL, easing: Easing.inOut(Easing.cubic) });
  return v;
}
function camParams(t: number) {
  const s = segActual(t);
  const p = clamp((t - s.out_in) / (s.out_out - s.out_in), 0, 1);
  const asiento = interpolate(t - s.out_in, [0, 0.22], [1.035, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const z = s.zoom * (1 + 0.04 * p) * asiento;
  const c = caraEn(t);
  const x0 = clamp(c.x - W / 2 / z, 0, W - W / z);
  const spl = splitEn(t); // en el panel dividido la cara se sube para quedar centrada dentro del marco
  const y0 = clamp(c.y - ((ancla(t) * (1 - spl) + 0.33 * spl) * H) / z, 0, H - H / z);
  return { z, x0, y0 };
}
function camara(t: number) {
  const { z, x0, y0 } = camParams(t);
  return `translate(${-x0 * z}px, ${-y0 * z}px) scale(${z})`;
}
function filtro(t: number) {
  let sat = 1;
  let bri = 1;
  for (const f of guion.filtros ?? []) {
    const k = interpolate(t, [f.a, f.a + 0.3, f.b - 0.4, f.b], [0, 1, 1, 0], CL);
    sat -= (1 - f.sat) * k;
    bri -= (1 - f.bri) * k;
  }
  return `saturate(${sat}) brightness(${bri})`;
}
const Camara: React.FC<{ t: number; children: React.ReactNode }> = ({ t, children }) => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <div style={{ position: "absolute", width: W, height: H, transformOrigin: "0 0", transform: camara(t), filter: filtro(t) }}>
      {children}
    </div>
  </AbsoluteFill>
);

// ───────────── subtítulos ─────────────
const DETRAS = els("palabra_detras").map((e) => [e.a, e.b] as [number, number]);
const OCULTAR = [...DETRAS, ...els("golpe").map((e) => [e.a, e.b] as [number, number]), ...(guion.subtitulos?.ocultar ?? [])];
const PAGINAS = (() => {
  const res: { palabras: Palabra[]; a: number; b: number }[] = [];
  let cur: Palabra[] = [];
  const cerrar = () => {
    if (cur.length) res.push({ palabras: cur, a: cur[0].start, b: cur[cur.length - 1].end });
    cur = [];
  };
  edl.palabras.forEach((w, i) => {
    const prev = edl.palabras[i - 1];
    if (cur.length >= 3 || (prev && (w.start - prev.end > 0.3 || w.seg !== prev.seg || /[.,?!…]$/.test(prev.word)))) cerrar();
    cur.push(w);
  });
  cerrar();
  for (let i = 0; i < res.length - 1; i++) {
    if (res[i + 1].a - res[i].b < 0.45) res[i].b = res[i + 1].a;
    else res[i].b += 0.15;
  }
  return res;
})();
// ───────────── subtítulos PREMIUM (referencias 07_Subtitulos_Premium, nov-2026) ─────────────
// Jerarquía por frase: palabra pequeña de entrada + palabra protagonista GRANDE (+ cola pequeña),
// a la altura del pecho siguiendo la cara, palabra por palabra con subida + desenfoque,
// acentos con resplandor (violeta = misión/espíritu, oro = dinero/meta) y serif cursiva en palabras de emoción.
const SUBS = guion.subtitulos ?? {};
const PALETA: Record<string, { fill: string; glow: string }> = {
  violeta: { fill: "#DCC8FF", glow: "150,88,255" },
  oro: { fill: "#FFD66B", glow: "255,168,36" },
  cian: { fill: "#C9F6FF", glow: "0,200,255" },
  fuego: { fill: "#FFC46B", glow: "255,122,24" },
  champan: { fill: "#F6E9CF", glow: "255,236,205" },
  perla: { fill: "#FFFFFF", glow: "210,225,255" },
  ambar: { fill: "#FFE2A8", glow: "245,158,11" },
  ...((guion.subtitulos as { paleta?: Record<string, { fill: string; glow: string }> } | undefined)?.paleta ?? {}),
};
const STOP = new Set(
  "a al algo como con de del el en es esa ese esta este esto ha he la las le les lo los me mi mis muy no nos o para pero por porque que se si sí su sus te tu tú un una uno y ya yo él son soy ser hay más".split(" ")
);
const corr = (w: string) => guion.correcciones?.[w] ?? w;
const limpia = (s: string) => corr(s).replace(/[.,;:…"“”]/g, "").trim();
const norm = (s: string) => limpia(s).toLowerCase().replace(/[¿?¡!]/g, "");
const SERIF_SET = new Set((SUBS.serif ?? []).map(norm));
const acentoDe = (w: Palabra) =>
  (SUBS.acentos ?? []).find((a) => norm(a.w) === norm(w.word) && (a.t === undefined || Math.abs(a.t - w.start) < 1.5));
type Pagina = { palabras: Palabra[]; a: number; b: number; hero: number };
const PAG_PREMIUM: Pagina[] = (() => {
  const res: Pagina[] = [];
  let cur: Palabra[] = [];
  const cerrar = () => {
    if (!cur.length) return;
    let hero = -1;
    let mejor = 0;
    cur.forEach((w, i) => {
      const n = norm(w.word);
      const sc = acentoDe(w) ? 100 : SERIF_SET.has(n) ? 90 : STOP.has(n) ? 0 : n.length >= 5 ? n.length : 0;
      if (sc > mejor) {
        mejor = sc;
        hero = i;
      }
    });
    res.push({ palabras: cur, a: cur[0].start, b: cur[cur.length - 1].end, hero });
    cur = [];
  };
  edl.palabras.forEach((w, i) => {
    const prev = edl.palabras[i - 1];
    const chars = cur.reduce((s, x) => s + limpia(x.word).length + 1, 0) + limpia(w.word).length;
    if (cur.length >= 4 || chars > 22 || (prev && (w.start - prev.end > 0.28 || w.seg !== prev.seg || /[.,?!…;:]$/.test(prev.word)))) cerrar();
    cur.push(w);
  });
  cerrar();
  for (let i = 0; i < res.length - 1; i++) {
    if (res[i + 1].a - res[i].b < 0.45) res[i].b = res[i + 1].a;
    else res[i].b += 0.2;
  }
  return res;
})();
const chipActivo = (t: number) =>
  els("cuenta_chip").some((e) => entre(t, e.a, e.b ?? 1e9) && !((e.ocultar ?? []) as [number, number][]).some(([a, b]) => entre(t, a, b)));
const SOMBRA_SUB = "0 1px 2px rgba(0,0,0,0.5), 0 3px 10px rgba(0,0,0,0.45), 0 8px 30px rgba(0,0,0,0.5)";
// "fondo" (0–1): fuerza del velo oscuro detrás de la frase (subirlo con paredes o camisas blancas); "color": color base del texto
const FONDO_SUB = (guion.subtitulos as { fondo?: number } | undefined)?.fondo ?? 0.3;
const COLOR_SUB = (guion.subtitulos as { color?: string } | undefined)?.color ?? "#FFFFFF";

const SubtitulosPremium: React.FC<{ t: number }> = ({ t }) => {
  if (OCULTAR.some(([a, b]) => entre(t, a, b))) return null;
  const idx = PAG_PREMIUM.findIndex((p) => t >= p.a - 0.06 && t < p.b);
  if (idx < 0) return null;
  const pg = PAG_PREMIUM[idx];
  const { z, y0 } = camParams(t);
  const caraY = (caraEn(t).y - y0) * z;
  const sp = splitEn(t);
  const cy = interpolate(sp, [0, 1], [clamp(caraY + 470, 1020, chipActivo(t) ? 1250 : 1460), 1700]);
  const salida = interpolate(t, [pg.b - 0.09, pg.b], [1, 0], CL);
  const entra = (w: Palabra) => interpolate(t, [w.start - 0.06, w.start + 0.14], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const palabra = (w: Palabra, i: number, st: React.CSSProperties, ultimo: boolean) => {
    const p = entra(w);
    return (
      <span key={i} style={{ display: "inline-block", whiteSpace: "pre", opacity: p, transform: `translateY(${(1 - p) * 26}px)`, filter: `blur(${(1 - p) * 7}px)`, ...st }}>
        {limpia(w.word) + (ultimo ? "" : " ")}
      </span>
    );
  };
  const linea = (ws: Palabra[], st: React.CSSProperties, align: React.CSSProperties["alignSelf"]) =>
    ws.length ? <div style={{ alignSelf: align, lineHeight: 1.02, whiteSpace: "nowrap" }}>{ws.map((w, i) => palabra(w, i, st, i === ws.length - 1))}</div> : null;

  let contenido: React.ReactNode;
  if (pg.hero < 0) {
    contenido = linea(pg.palabras, { fontFamily: "MontV", fontWeight: 700, fontSize: 62, color: COLOR_SUB, letterSpacing: -0.5, textShadow: SOMBRA_SUB }, "center");
  } else {
    const h = pg.palabras[pg.hero];
    const n = limpia(h.word).length;
    const ac = acentoDe(h);
    const pal = ac ? PALETA[ac.c ?? "violeta"] ?? PALETA.violeta : null;
    const esSerif = SERIF_SET.has(norm(h.word));
    const leadSerif = !esSerif && idx % 3 === 1;
    const lead: React.CSSProperties = leadSerif
      ? { fontFamily: "DMSerif", fontStyle: "italic", fontSize: 60, color: COLOR_SUB, textShadow: SOMBRA_SUB }
      : { fontFamily: "Inter", fontWeight: 500, fontSize: 48, color: COLOR_SUB, letterSpacing: -0.5, textShadow: SOMBRA_SUB };
    const cola: React.CSSProperties = { fontFamily: "Inter", fontWeight: 500, fontSize: 44, color: COLOR_SUB, opacity: 0.92, textShadow: SOMBRA_SUB };
    const ph = entra(h);
    const brillo = pal ? interpolate(t, [h.start, h.start + 0.35], [0.2, 1], CL) : 0;
    const heroSt: React.CSSProperties = {
      ...(esSerif
        ? { fontFamily: "Instrument", fontStyle: "italic", fontWeight: 400, fontSize: Math.min(140, 880 / (n * 0.46)), letterSpacing: -1 }
        : { fontFamily: "MontV", fontWeight: 800, fontSize: Math.min(118, 880 / (n * 0.66)), letterSpacing: -2.5 }),
      color: pal ? pal.fill : COLOR_SUB,
      lineHeight: 1,
      textShadow: pal
        ? `0 0 12px rgba(${pal.glow},${0.95 * brillo}), 0 0 32px rgba(${pal.glow},${0.75 * brillo}), 0 0 70px rgba(${pal.glow},${0.5 * brillo}), 0 4px 16px rgba(0,0,0,0.35)`
        : SOMBRA_SUB,
      transform: `translateY(${(1 - ph) * 26}px) scale(${interpolate(t, [h.start - 0.06, h.start + 0.3], [1.14, 1], { ...CL, easing: Easing.out(Easing.cubic) })})`,
    };
    contenido = (
      <>
        {linea(pg.palabras.slice(0, pg.hero), lead, "flex-start")}
        <div style={{ alignSelf: "center", lineHeight: 1, whiteSpace: "nowrap", margin: "-2px 0 2px" }}>{palabra(h, 0, heroSt, true)}</div>
        {linea(pg.palabras.slice(pg.hero + 1), cola, "flex-end")}
      </>
    );
  }
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: cy, display: "flex", justifyContent: "center", transform: "translateY(-50%)", opacity: salida }}>
      <div style={{ position: "relative", isolation: "isolate", display: "inline-flex", flexDirection: "column", alignItems: "center", maxWidth: 960, padding: "0 10px" }}>
        <div style={{ position: "absolute", inset: "-46px -80px", background: `radial-gradient(ellipse at center, rgba(10,8,18,${FONDO_SUB}) 0%, rgba(10,8,18,${FONDO_SUB * 0.47}) 45%, rgba(10,8,18,0) 72%)`, filter: "blur(6px)", zIndex: -1 }} />
        {contenido}
      </div>
    </div>
  );
};

const SubtitulosClasicos: React.FC<{ t: number }> = ({ t }) => {
  if (OCULTAR.some(([a, b]) => entre(t, a, b))) return null;
  const pg = PAGINAS.find((p) => t >= p.a && t < p.b);
  if (!pg) return null;
  const s = interpolate(t, [pg.a, pg.a + 0.12], [0.9, 1], { ...CL, easing: Easing.out(Easing.back(2)) });
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: guion.subtitulos?.y ?? 1250, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0 22px", transform: `scale(${s})` }}>
      {pg.palabras.map((w, i) => {
        const activa = t >= w.start - 0.03;
        return (
          <span
            key={i}
            style={{
              fontFamily: "Mont",
              fontSize: guion.subtitulos?.size ?? 66,
              lineHeight: 1.15,
              letterSpacing: -0.5,
              color: activa && t < w.end + 0.08 ? C.oro : "#FFFFFF",
              opacity: activa ? 1 : 0.62,
              WebkitTextStroke: "2px rgba(0,0,0,0.45)",
              paintOrder: "stroke fill",
              textShadow: "0 0 24px rgba(0,0,0,0.55), 0 4px 14px rgba(0,0,0,0.7), 0 2px 3px rgba(0,0,0,0.8)",
            }}
          >
            {(guion.correcciones?.[w.word] ?? w.word).toUpperCase()}
          </span>
        );
      })}
    </div>
  );
};
const Subtitulos: React.FC<{ t: number }> = ({ t }) =>
  SUBS.estilo === "clasico" ? <SubtitulosClasicos t={t} /> : <SubtitulosPremium t={t} />;

// ───────────── piezas ─────────────
const Cinta: React.FC<{ x: number; y: number; r: number; w?: number }> = ({ x, y, r, w = 150 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: 42, background: "rgba(255,228,150,0.78)", transform: `rotate(${r}deg)`, boxShadow: "0 2px 6px rgba(0,0,0,0.15)" }} />
);
const Papel: React.FC<{ x?: number; y?: number; w: number; r?: number; seed: number; pad?: string; bg?: string; children: React.ReactNode; style?: React.CSSProperties }> = ({
  x = 0, y = 0, w, r = 0, seed, pad = "34px 40px", bg = C.papel, children, style,
}) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, transform: `rotate(${r}deg)`, ...style }}>
    <div style={{ filter: "drop-shadow(0 10px 22px rgba(0,0,0,0.35))" }}>
      <div style={{ background: bg, padding: pad, clipPath: rasgado(seed) }}>{children}</div>
    </div>
  </div>
);
const Oro: React.CSSProperties = {
  backgroundImage: `linear-gradient(180deg, #FFF0B8 0%, ${C.oro} 45%, ${C.oro2} 100%)`,
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
};

// titulo_papel: {a,b,arriba,l1,l2,y}
const TituloPapel: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b, 0.25, 0.3);
  if (v <= 0) return null;
  const shake = t < e.a + 0.4 ? Math.sin(t * 90) * (e.a + 0.4 - t) * 18 : 0;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: e.y ?? 150, opacity: v, transform: `translateX(${shake}px)` }}>
      <Papel x={95} y={70} w={890} seed={3} pad="36px 44px 30px" style={{ transform: `rotate(-2deg) scale(${pop(t, e.a, 0.42, 1.4)})` }}>
        {e.l1 && <div style={{ fontFamily: "Heavy", fontSize: 98, lineHeight: 0.95, color: C.tinta, textAlign: "center" }}>{e.l1}</div>}
        <div style={{ fontFamily: "Heavy", fontSize: e.size2 ?? 150, lineHeight: 0.95, color: C.tinta, textAlign: "center", letterSpacing: 2 }}>{e.l2}</div>
      </Papel>
      <Cinta x={150} y={58} r={-12} />
      <Cinta x={800} y={60} r={9} w={130} />
      {e.arriba && (
        <div style={{ position: "absolute", left: 110, top: -40, fontFamily: "Hand", fontSize: 72, color: C.oro, transform: `rotate(-5deg) scale(${pop(t, e.a + 0.55, 0.4, 0.4)})`, textShadow: SOMBRA }}>
          {e.arriba}
        </div>
      )}
    </div>
  );
};

// nombre: {a,b,l1,l2,sub,sub_acento,sub_at,y}
const Nombre: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b);
  if (v <= 0) return null;
  const x = interpolate(t, [e.a, e.a + 0.35], [-700, 0], { ...CL, easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: "absolute", left: 0, top: e.y ?? 210, opacity: v, transform: `translateX(${x}px)` }}>
      <Papel x={60} w={640} r={-3} seed={11} pad="26px 38px 22px">
        <div style={{ fontFamily: "Heavy", fontSize: 76, lineHeight: 1, color: C.tinta }}>{e.l1}</div>
        {e.l2 && <div style={{ fontFamily: "Heavy", fontSize: 76, lineHeight: 1, color: C.tinta }}>{e.l2}</div>}
      </Papel>
      <Cinta x={80} y={-14} r={-18} w={120} />
      {e.sub && (
        <div style={{ position: "absolute", left: 110, top: e.l2 ? 235 : 160, fontFamily: "Hand", fontSize: 56, color: "#FFF", whiteSpace: "nowrap", transform: `rotate(-3deg) scale(${pop(t, e.sub_at ?? e.a + 1, 0.35, 0.3)})`, textShadow: SOMBRA }}>
          {e.sub_acento && <span style={{ color: C.oro }}>{e.sub_acento} </span>}
          {e.sub}
        </div>
      )}
    </div>
  );
};

// palabras_flotantes: {fin, items:[{at,txt,x,y,r,estilo,size,color,tiembla}]}
const Flotantes: React.FC<{ t: number; e: El }> = ({ t, e }) => (
  <>
    {(e.items as El[]).map((it, i) => {
      const v = vida(t, it.at - 0.05, e.fin, 0.25, 0.3);
      if (v <= 0) return null;
      const jit = it.tiembla ? Math.sin(t * 70) * 3 : 0;
      return (
        <div key={i} style={{ position: "absolute", left: it.x + jit, top: it.y, fontFamily: fuente(it.estilo), fontSize: it.size ?? 100, color: col(it.color), opacity: v, transform: `rotate(${it.r ?? 0}deg) scale(${pop(t, it.at - 0.05, 0.35, 0.4)})`, textShadow: SOMBRA, whiteSpace: "nowrap" }}>
          {it.txt}
        </div>
      );
    })}
  </>
);

// palabra_detras: {a,b,lineas,y,size}
const PalabraDetras: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b, 0.22, 0.3);
  if (v <= 0) return null;
  const s = interpolate(t, [e.a, e.a + 0.32], [1.35, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: e.y, textAlign: "center", opacity: v, transform: `scale(${s})` }}>
      {(e.lineas as string[]).map((l, i) => (
        <div key={i} style={{ fontFamily: "Heavy", fontSize: e.size, lineHeight: 0.92, letterSpacing: interpolate(t, [e.a, e.b], [0, 6]), ...Oro, filter: "drop-shadow(0 0 28px rgba(255,180,40,0.55)) drop-shadow(0 6px 10px rgba(0,0,0,0.35))" }}>
          {l}
        </div>
      ))}
    </div>
  );
};
const Recorte: React.FC<{ frame: number; t: number }> = ({ frame, t }) => {
  if (!DETRAS.some(([a, b]) => entre(t, a, b))) return null;
  if (els("escena").some((e) => entre(t, e.a, e.b))) return null;
  return <Img src={staticFile(`cut/${String(frame).padStart(5, "0")}.webp`)} style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />;
};

// calendario: {a,b,mes,dia,anio,x,y, etiqueta:{at,titulo,texto,nota}}
const Calendario: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b);
  if (v <= 0) return null;
  const y = interpolate(t, [e.a, e.a + 0.45], [-520, 0], { ...CL, easing: Easing.out(Easing.back(1.4)) });
  const et = e.etiqueta as El | undefined;
  const ve = et ? vida(t, et.at, e.b) : 0;
  return (
    <div style={{ position: "absolute", left: e.x ?? 60, top: e.y ?? 230, opacity: v, transform: `translateY(${y}px)` }}>
      <div style={{ width: 330, transform: "rotate(-5deg)", borderRadius: 26, overflow: "hidden", boxShadow: "0 18px 40px rgba(0,0,0,0.45)", background: "#FFF" }}>
        <div style={{ background: C.rojo, color: "#fff", fontFamily: "Heavy", fontSize: 50, textAlign: "center", padding: "14px 0 10px", letterSpacing: 4 }}>{e.mes}</div>
        <div style={{ fontFamily: "Heavy", fontSize: 220, lineHeight: 1, textAlign: "center", color: C.tinta, padding: "8px 0 4px" }}>{e.dia}</div>
        <div style={{ fontFamily: "Mont", fontSize: 30, textAlign: "center", color: "#777", paddingBottom: 18, letterSpacing: 6 }}>{e.anio}</div>
      </div>
      {et && ve > 0 && (
        <div style={{ position: "absolute", left: 10, top: 430, width: 360, opacity: ve, transform: `scale(${pop(t, et.at, 0.35, 0.7)})` }}>
          <Papel w={360} r={3} seed={21} pad="20px 26px">
            <div style={{ fontFamily: "Heavy", fontSize: 54, color: C.azul, lineHeight: 1 }}>{et.titulo}</div>
            {et.texto && <div style={{ fontFamily: "Mont", fontSize: 25, color: C.tinta, lineHeight: 1.2, marginTop: 6 }}>{et.texto}</div>}
            {et.nota && <div style={{ fontFamily: "Hand", fontSize: 30, color: "#6b5a3c", marginTop: 6 }}>{et.nota}</div>}
          </Papel>
        </div>
      )}
    </div>
  );
};

// collage: {a,b,titulo,logo,logo_at,fotos:[{at,src,x,y,w,h,r,desde}],lema:{at,txt}}
const Collage: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b, 0.25, 0.35);
  if (v <= 0) return null;
  const salida = interpolate(t, [e.b - 0.35, e.b], [0, -260], { ...CL, easing: Easing.in(Easing.cubic) });
  const ls = pop(t, e.logo_at ?? e.a + 0.15, 0.45, 0.2);
  const vl = e.lema ? vida(t, e.lema.at, e.b) : 0;
  return (
    <AbsoluteFill style={{ opacity: v }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,14,30,0.72) 0%, rgba(10,14,30,0.45) 34%, rgba(10,14,30,0) 46%)" }} />
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${salida}px)` }}>
        {(e.fotos as El[]).map((f, i) => {
          if (t < f.at) return null;
          const p = interpolate(t, [f.at, f.at + 0.4], [0, 1], { ...CL, easing: Easing.out(Easing.back(1.3)) });
          return (
            <div key={i} style={{ position: "absolute", left: f.x + (1 - p) * (f.desde ?? (f.x < 540 ? -500 : 500)), top: f.y, background: "#FBFAF6", padding: "12px 12px 40px", transform: `rotate(${f.r + (1 - p) * f.r * 3}deg)`, boxShadow: "0 14px 30px rgba(0,0,0,0.45)" }}>
              <Img src={staticFile(f.src)} style={{ width: f.w, height: f.h, objectFit: "cover", display: "block" }} />
            </div>
          );
        })}
        {e.logo && <Img src={staticFile(e.logo)} style={{ position: "absolute", left: 540 - 175, top: 130, width: 350, height: 350, transform: `scale(${ls}) rotate(${(1 - ls) * -40}deg)`, filter: "drop-shadow(0 12px 26px rgba(0,0,0,0.5))" }} />}
        {e.titulo && <div style={{ position: "absolute", left: 0, right: 0, top: 60, textAlign: "center", fontFamily: "Hand", fontSize: 52, color: "#FFF", textShadow: SOMBRA, opacity: vida(t, e.a + 0.45, e.b) }}>{e.titulo}</div>}
      </div>
      {vl > 0 && (
        <div style={{ opacity: vl, transform: `scale(${pop(t, e.lema.at, 0.35, 0.8)})` }}>
          <Papel x={150} y={1060} w={780} r={-1.5} seed={31} pad="18px 30px" bg="#FFFFFF">
            <div style={{ fontFamily: "Hand", fontSize: 46, color: C.azul, textAlign: "center" }}>{e.lema.txt}</div>
          </Papel>
        </div>
      )}
    </AbsoluteFill>
  );
};

// etiquetas: {fin, y0, items:[{at,txt,bg,color}]}
const Etiquetas: React.FC<{ t: number; e: El }> = ({ t, e }) => (
  <>
    {(e.items as El[]).map((it, i) => {
      const v = vida(t, it.at, e.fin, 0.25, 0.3);
      if (v <= 0) return null;
      const x = interpolate(t, [it.at, it.at + 0.3], [-600, 0], { ...CL, easing: Easing.out(Easing.cubic) });
      return (
        <div key={i} style={{ position: "absolute", left: 60 + x, top: (e.y0 ?? 250) + i * 100, opacity: v, transform: `rotate(${[-3, 2, -2, 3][i % 4]}deg)` }}>
          <div style={{ background: col(it.bg ?? "oro"), color: col(it.color ?? "tinta"), fontFamily: "Heavy", fontSize: 50, padding: "12px 26px 10px", clipPath: rasgado(40 + i, 14, 6), boxShadow: "0 8px 18px rgba(0,0,0,0.3)" }}>{it.txt}</div>
        </div>
      );
    })}
  </>
);

// texto_serif: {a,b,txt,y,size}
const TextoSerif: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b, 0.4, 0.4);
  if (v <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: e.y ?? 260, textAlign: "center", fontFamily: "Serif", fontWeight: 500, fontSize: e.size ?? 120, color: "#F2F2F2", opacity: v, letterSpacing: interpolate(t, [e.a, e.b], [0, 10]), textShadow: "0 4px 24px rgba(0,0,0,0.7)" }}>
      {e.txt}
    </div>
  );
};

// frase: {a,b,arriba,grande,y,estilo_arriba:"serif"|"mano"}
const Frase: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b, 0.35, 0.3);
  if (v <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: e.y ?? 245, textAlign: "center", opacity: v, transform: `scale(${pop(t, e.a, 0.4, 0.75)})` }}>
      {e.arriba && <div style={{ fontFamily: fuente(e.estilo_arriba ?? "mano"), fontWeight: 500, fontSize: e.estilo_arriba === "serif" ? 74 : 64, color: "#FFF", textShadow: SOMBRA }}>{e.arriba}</div>}
      <div style={{ fontFamily: "Heavy", fontSize: e.size ?? 128, color: C.oro, lineHeight: 0.98, textShadow: "0 0 30px rgba(255,180,40,0.45), 0 4px 12px rgba(0,0,0,0.5)" }}>{e.grande}</div>
    </div>
  );
};

// golpe: {a,b,txt,y,size} (oculta subtítulos mientras dura)
const Golpe: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b, 0.12, 0.2);
  if (v <= 0) return null;
  const shake = Math.sin(t * 95) * Math.max(0, e.a + 0.35 - t) * 22;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: e.y ?? 230, textAlign: "center", fontFamily: "Heavy", fontSize: e.size ?? 210, color: C.oro, opacity: v, transform: `translateX(${shake}px) scale(${pop(t, e.a, 0.22, 1.6)})`, textShadow: "0 8px 30px rgba(0,0,0,0.6)" }}>
      {e.txt}
    </div>
  );
};

// tarjetas: {fin,y,items:[{at,n,txt}],nota:{at,txt}}
const Tarjetas: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const n = (e.items as El[]).length;
  const ancho = n >= 3 ? 320 : 400;
  const paso = (W - 90) / n;
  const vn = e.nota ? vida(t, e.nota.at, e.fin) : 0;
  return (
    <>
      {(e.items as El[]).map((it, i) => {
        const v = vida(t, it.at, e.fin, 0.25, 0.3);
        if (v <= 0) return null;
        return (
          <div key={i} style={{ position: "absolute", left: 45 + i * paso + (paso - ancho) / 2, top: e.y ?? 250, width: ancho, opacity: v, transform: `rotate(${[-4, 2, -2, 3][i % 4]}deg) scale(${pop(t, it.at, 0.38, 0.4)})` }}>
            <Papel w={ancho} seed={60 + i} pad="22px 18px 26px">
              {it.n && <div style={{ fontFamily: "Hand", fontSize: 54, color: C.oro2, textAlign: "center", lineHeight: 1 }}>{it.n}</div>}
              <div style={{ fontFamily: "Heavy", fontSize: 54, color: C.tinta, textAlign: "center", lineHeight: 1.1 }}>{it.txt}</div>
            </Papel>
          </div>
        );
      })}
      {vn > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: (e.y ?? 250) + 270, textAlign: "center", fontFamily: "Hand", fontSize: 60, color: "#FFF", opacity: vn, transform: `rotate(-2deg) scale(${pop(t, e.nota.at, 0.35, 0.6)})`, textShadow: SOMBRA }}>
          {e.nota.txt}
        </div>
      )}
    </>
  );
};

// contador: {a,b,etiqueta,desde,hasta,prefijo,sufijo,cuenta:[t0,t1],latido, chip:{at,txt,acento}, items:[{at,txt,icono}], extra:{at,txt}}
const Icono: React.FC<{ tipo: string }> = ({ tipo }) => {
  const st = { fill: "none", stroke: C.tinta, strokeWidth: 7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const P: Record<string, React.ReactNode> = {
    comida: (<><path d="M30 12 v30 M22 12 v20 q0 10 8 10 q8 0 8 -10 v-20 M30 42 v46" {...st} /><path d="M70 12 q-12 10 -12 32 h12 v44" {...st} /></>),
    casa: <path d="M14 48 L50 16 L86 48 M24 40 v46 h52 v-46 M42 86 v-24 h16 v24" {...st} />,
    libro: <path d="M50 24 q-16 -10 -36 -6 v62 q20 -4 36 6 q16 -10 36 -6 v-62 q-20 -4 -36 6 z M50 24 v62" {...st} />,
    avion: <path d="M10 55 L90 20 L60 85 L48 60 Z M48 60 L90 20" {...st} />,
    corazon: <path d="M50 84 C10 58 12 22 34 20 C44 19 50 28 50 34 C50 28 56 19 66 20 C88 22 90 58 50 84 Z" {...st} />,
    biblia: <path d="M22 12 h52 v76 h-52 z M48 30 v30 M36 42 h24" {...st} />,
    transporte: <path d="M14 62 v-26 h48 l14 14 h10 v12 z M28 70 a6 6 0 1 0 0.1 0 M70 70 a6 6 0 1 0 0.1 0" {...st} />,
  };
  return <svg width="88" height="88" viewBox="0 0 100 100">{P[tipo] ?? P.corazon}</svg>;
};
const Contador: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b, 0.3, 0.35);
  if (v <= 0) return null;
  const [c0, c1] = e.cuenta ?? [e.a + 1.5, e.a + 2.7];
  const valor = Math.round(interpolate(t, [c0, c1], [e.desde ?? 0, e.hasta], { ...CL, easing: Easing.out(Easing.cubic) }));
  const latido = e.latido ? interpolate(t, [e.latido, e.latido + 0.25, e.latido + 0.95], [1, 1.12, 1], CL) : 1;
  const aterriza = interpolate(t, [c1 - 0.05, c1 + 0.1, c1 + 0.35], [1, 1.1, 1], CL);
  const glow = interpolate(t, [c1 - 0.2, c1 + 0.2, c1 + 2], [0.3, 1, 0.55], CL);
  const chip = e.chip as El | undefined;
  const vc = chip ? vida(t, chip.at, e.b) : 0;
  const vx = e.extra ? vida(t, e.extra.at, e.b) : 0;
  return (
    <AbsoluteFill style={{ opacity: v }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(8,8,10,0.78) 0%, rgba(8,8,10,0.5) 30%, rgba(8,8,10,0) 44%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center" }}>
        {e.etiqueta && <div style={{ fontFamily: "Mont", fontSize: 34, letterSpacing: 14, color: "#FFF", opacity: 0.9 }}>{e.etiqueta}</div>}
        <div style={{ fontFamily: "Heavy", fontSize: 200, lineHeight: 1, ...Oro, transform: `scale(${latido * aterriza * pop(t, e.a, 0.4, 0.7)})`, filter: `drop-shadow(0 0 ${30 * glow}px rgba(255,180,40,${0.8 * glow}))` }}>
          {e.prefijo ?? ""}{valor.toLocaleString("en-US")}
        </div>
        {e.sufijo && <div style={{ fontFamily: "Mont", fontSize: 30, letterSpacing: 8, color: "#FFF", opacity: 0.8, marginTop: -6 }}>{e.sufijo}</div>}
      </div>
      {chip && vc > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 410, display: "flex", justifyContent: "center", opacity: vc, transform: `scale(${pop(t, chip.at, 0.35, 0.6)})` }}>
          <div style={{ background: "#FFF", color: C.tinta, fontFamily: "Heavy", fontSize: 40, padding: "10px 26px", borderRadius: 40 }}>
            {chip.txt}{chip.acento && <span style={{ color: C.oro2 }}> · {chip.acento}</span>}
          </div>
        </div>
      )}
      <div style={{ position: "absolute", left: 0, right: 0, top: 500, display: "flex", justifyContent: "center", gap: 22 }}>
        {((e.items ?? []) as El[]).map((it, i) => (
          <div key={i} style={{ width: 250, height: 150, position: "relative", opacity: vida(t, it.at - 0.05, e.b), transform: `rotate(${[-3, 2, -2, 3][i % 4]}deg) scale(${pop(t, it.at - 0.05, 0.35, 0.4)})` }}>
            <Papel w={250} seed={80 + i} pad="10px 10px 12px">
              <div style={{ display: "flex", justifyContent: "center", transform: "scale(0.8)", height: 74 }}><Icono tipo={it.icono} /></div>
              <div style={{ fontFamily: "Heavy", fontSize: 36, color: C.tinta, textAlign: "center" }}>{it.txt}</div>
            </Papel>
          </div>
        ))}
      </div>
      {vx > 0 && (
        <div style={{ position: "absolute", left: 640, right: 0, top: 680, textAlign: "center", fontFamily: "Hand", fontSize: 58, color: C.oro, opacity: vx, transform: `rotate(-2deg) scale(${pop(t, e.extra.at, 0.3, 0.6)})`, textShadow: SOMBRA }}>
          {e.extra.txt}
        </div>
      )}
    </AbsoluteFill>
  );
};

// encabezado (deja espacio libre debajo para editar en Edits): {a,b,arriba,txt,acento,y}
const Encabezado: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b, 0.35, 0.35);
  if (v <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: e.y ?? 150, opacity: v, transform: `scale(${pop(t, e.a, 0.4, 0.7)})` }}>
      {e.arriba && <div style={{ textAlign: "center", fontFamily: "Hand", fontSize: 62, color: "#FFF", textShadow: SOMBRA }}>{e.arriba}</div>}
      <Papel x={130} y={78} w={820} r={-1.5} seed={91} pad="18px 30px 14px">
        <div style={{ fontFamily: "Heavy", fontSize: 64, color: C.tinta, textAlign: "center", lineHeight: 1.05 }}>
          {e.txt} {e.acento && <span style={{ color: C.oro2 }}>{e.acento}</span>}
        </div>
      </Papel>
    </div>
  );
};

// ───────────── cuenta para sembrar (datos en guion.cuenta) ─────────────
const CUENTA = guion.cuenta;
const Semilla: React.FC<{ size?: number; color?: string }> = ({ size = 36, color = "#FFFFFF" }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <path d="M50 92 V52 M50 58 C50 36 34 26 14 28 C14 48 28 60 50 58 Z M50 50 C50 26 66 12 88 14 C88 38 72 52 50 50 Z" fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Brillo: React.FC<{ t: number; a: number; cada?: number; dur?: number }> = ({ t, a, cada = 6, dur = 1.1 }) => {
  const k = ((t - a) % cada) / dur;
  if (t < a || k > 1) return null;
  const x = interpolate(k, [0, 1], [-60, 160]);
  return <div style={{ position: "absolute", inset: 0, background: `linear-gradient(105deg, rgba(255,255,255,0) ${x - 18}%, rgba(255,255,255,0.22) ${x}%, rgba(255,255,255,0) ${x + 18}%)`, pointerEvents: "none" }} />;
};
// Vidrio ahumado neutro: transparente, sin color, para no saturar ni tapar a la persona
const VIDRIO: React.CSSProperties = {
  background: "linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.06) 100%), rgba(18,14,12,0.34)",
  backdropFilter: "blur(16px) saturate(1.1)",
  border: "1px solid rgba(255,255,255,0.32)",
  boxShadow: "0 10px 28px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.25)",
};
// cuenta_chip: {a,b,y,ocultar:[[a,b]]} — cuadrito sutil en la esquina inferior izquierda (zona segura IG/TikTok)
const CuentaChip: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  if (!CUENTA) return null;
  let v = vida(t, e.a, e.b ?? 1e9, 0.5, 0.35);
  for (const [a, b] of (e.ocultar ?? []) as [number, number][]) v = Math.min(v, 1 - interpolate(t, [a, a + 0.35, b - 0.35, b], [0, 1, 1, 0], CL));
  if (v <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 46, top: e.y ?? 1405, opacity: v, transform: `translateY(${(1 - v) * 34}px)`, filter: `blur(${(1 - v) * 6}px)` }}>
      <div style={{ ...VIDRIO, position: "relative", overflow: "hidden", display: "flex", alignItems: "center", gap: 14, padding: "11px 22px 11px 12px", borderRadius: 22 }}>
        <div style={{ width: 48, height: 48, borderRadius: 14, background: "rgba(255,255,255,0.16)", border: "1px solid rgba(255,255,255,0.28)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Semilla size={28} />
        </div>
        <div>
          <div style={{ fontFamily: "Inter", fontWeight: 600, fontSize: 15, letterSpacing: 3.5, color: "rgba(255,255,255,0.72)" }}>{CUENTA.titulo}</div>
          <div style={{ fontFamily: "MontV", fontWeight: 700, fontSize: 31, color: "#FFFFFF", letterSpacing: 1, lineHeight: 1.12, textShadow: "0 1px 6px rgba(0,0,0,0.3)" }}>{CUENTA.numero}</div>
          <div style={{ fontFamily: "Inter", fontWeight: 500, fontSize: 17, color: "rgba(255,255,255,0.78)" }}>
            {CUENTA.banco} · {CUENTA.tipo} · {CUENTA.titular}
          </div>
        </div>
        <Brillo t={t} a={e.a + 0.6} cada={8} />
      </div>
    </div>
  );
};
// Tarjeta grande tipo tarjeta bancaria. modo "fijo" = sin animación de entrada (para el cierre)
const Tarjeta: React.FC<{ t: number; a: number; fijo?: boolean }> = ({ t, a, fijo }) => {
  if (!CUENTA) return null;
  const grupos = CUENTA.numero.split(" ");
  return (
    <div style={{ ...VIDRIO, position: "relative", overflow: "hidden", width: 620, borderRadius: 30, padding: "24px 32px 22px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontFamily: "Inter", fontWeight: 700, fontSize: 20, letterSpacing: 6, color: "rgba(255,255,255,0.9)" }}>{CUENTA.banco.toUpperCase()}</div>
        <div style={{ width: 46, height: 46, borderRadius: 14, background: "rgba(255,255,255,0.16)", border: "1px solid rgba(255,255,255,0.28)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Semilla size={28} />
        </div>
      </div>
      <div style={{ fontFamily: "Inter", fontWeight: 600, fontSize: 16, letterSpacing: 5, color: "rgba(255,255,255,0.7)", marginTop: 12 }}>{CUENTA.tipo.toUpperCase()}</div>
      <div style={{ display: "flex", gap: 16, marginTop: 2 }}>
        {grupos.map((g, i) => {
          const p = fijo ? 1 : interpolate(t, [a + 0.45 + i * 0.16, a + 0.75 + i * 0.16], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
          return (
            <span key={i} style={{ fontFamily: "MontV", fontWeight: 700, fontSize: 50, color: "#FFFFFF", letterSpacing: 1.5, opacity: p, transform: `translateY(${(1 - p) * 16}px)`, filter: `blur(${(1 - p) * 5}px)`, textShadow: "0 2px 10px rgba(0,0,0,0.3)" }}>
              {g}
            </span>
          );
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 12 }}>
        <div>
          <div style={{ fontFamily: "Inter", fontWeight: 600, fontSize: 14, letterSpacing: 4, color: "rgba(255,255,255,0.62)" }}>TITULAR</div>
          <div style={{ fontFamily: "Playfair", fontStyle: "italic", fontWeight: 600, fontSize: 38, color: "#FFFFFF", lineHeight: 1.1 }}>{CUENTA.titular}</div>
        </div>
        <div style={{ fontFamily: "Vibes", fontSize: 36, color: "rgba(255,236,190,0.95)" }}>Dios te bendiga</div>
      </div>
      <Brillo t={t} a={a + 1.1} cada={5} dur={1.2} />
    </div>
  );
};
// cuenta_tarjeta: {a,b,y}
const CuentaTarjeta: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b, 0.55, 0.35);
  if (v <= 0) return null;
  const rx = interpolate(t, [e.a, e.a + 0.6], [14, 0], { ...CL, easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: e.y ?? 380, display: "flex", justifyContent: "center", perspective: 1400, opacity: v }}>
      <div style={{ transform: `rotateX(${rx}deg) translateY(${(1 - v) * 60}px) scale(${e.escala ?? 0.98})`, transformOrigin: "50% 0%", filter: `blur(${(1 - v) * 8}px)` }}>
        <Tarjeta t={t} a={e.a} />
      </div>
    </div>
  );
};
// final: {a,arriba,titulo,sub,chips,logo} — tarjeta de cierre sobre el último cuadro congelado
const Final: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  if (t < e.a) return null;
  const v = interpolate(t, [e.a, e.a + 0.5], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const sube = (d: number) => {
    const p = interpolate(t, [e.a + d, e.a + d + 0.45], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
    return { opacity: p, transform: `translateY(${(1 - p) * 30}px)`, filter: `blur(${(1 - p) * 6}px)` };
  };
  return (
    <AbsoluteFill style={{ opacity: v }}>
      <AbsoluteFill style={{ background: "rgba(10,7,18,0.72)", backdropFilter: "blur(12px)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, display: "flex", flexDirection: "column", alignItems: "center" }}>
        {e.arriba && <div style={{ fontFamily: "Inter", fontWeight: 500, fontSize: 40, color: "rgba(255,255,255,0.85)", ...sube(0.1) }}>{e.arriba}</div>}
        <div style={{ fontFamily: "Instrument", fontWeight: 400, fontSize: e.size ?? 120, color: "#FFFFFF", letterSpacing: -2, lineHeight: 1.0, textAlign: "center", padding: "0 50px", textShadow: "0 0 18px rgba(255,255,255,0.35), 0 6px 24px rgba(0,0,0,0.4)", ...sube(0.2) }}>{e.titulo}</div>
        {e.serif && <div style={{ fontFamily: "Playfair", fontStyle: "italic", fontWeight: 600, fontSize: 62, color: COLOR_SUB, marginTop: -4, ...sube(0.3) }}>{e.serif}</div>}
        <div style={{ marginTop: 50, ...sube(0.45) }}>
          <Tarjeta t={t} a={e.a} fijo />
        </div>
        {e.sub && <div style={{ fontFamily: "Inter", fontWeight: 500, fontSize: 34, letterSpacing: 2, color: "rgba(255,255,255,0.85)", marginTop: 44, ...sube(0.7) }}>{e.sub}</div>}
        <div style={{ display: "flex", gap: 18, marginTop: 26, ...sube(0.85) }}>
          {((e.chips ?? []) as string[]).map((h, i) => (
            <div key={i} style={{ background: "rgba(255,255,255,0.95)", color: C.tinta, fontFamily: "Inter", fontWeight: 600, fontSize: 30, padding: "10px 24px", borderRadius: 40 }}>{h}</div>
          ))}
        </div>
        {e.logo && <Img src={staticFile(e.logo)} style={{ width: 120, height: 120, marginTop: 40, ...sube(1.0) }} />}
      </div>
    </AbsoluteFill>
  );
};

// collage_papel: fotos grandes que llegan como mazo de papel según lo que dice la persona
// {a,b,titulo,logo,logo_at,badge_at,fotos:[{at,src,x,y,w,ar,r}]}
const CollagePapel: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b, 0.25, 0.4);
  if (v <= 0) return null;
  const salida = interpolate(t, [e.b - 0.4, e.b], [0, -300], { ...CL, easing: Easing.in(Easing.cubic) });
  const fotos = e.fotos as El[];
  const llegadas = fotos.map((f) => f.at as number);
  const ls = pop(t, e.logo_at ?? e.a + 0.15, 0.45, 0.2);
  const kb = interpolate(t, [e.badge_at ?? e.a + 1.5, (e.badge_at ?? e.a + 1.5) + 0.5], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const logoX = interpolate(kb, [0, 1], [540 - 165, 905]);
  const logoY = interpolate(kb, [0, 1], [170, 26]);
  const logoW = interpolate(kb, [0, 1], [330, 140]);
  return (
    <AbsoluteFill style={{ opacity: v }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(12,10,24,0.78) 0%, rgba(12,10,24,0.5) 34%, rgba(12,10,24,0) 47%)" }} />
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${salida}px)` }}>
        {fotos.map((f, i) => {
          if (t < f.at - 0.02) return null;
          const p = interpolate(t, [f.at, f.at + 0.5], [0, 1], { ...CL, easing: Easing.out(Easing.back(1.2)) });
          const encima = llegadas.filter((x, j) => j > i && t >= x).length;
          const atras = interpolate(t, [llegadas[i + 1] ?? 1e9, (llegadas[i + 1] ?? 1e9) + 0.4], [0, 1], CL) + Math.max(0, encima - 1);
          const h = f.w * (f.ar ?? 1);
          const desdeX = f.x + f.w / 2 < 540 ? -420 : 420;
          const kbS = interpolate(t, [f.at, e.b], [1.0, 1.08]);
          return (
            <div key={i} style={{ position: "absolute", left: f.x + (1 - p) * desdeX, top: f.y + (1 - p) * 120, width: f.w, transform: `rotate(${(f.r ?? 0) * (1 + (1 - p) * 2.5)}deg) scale(${(1 - atras * 0.06) * interpolate(p, [0, 1], [0.85, 1])})`, filter: `brightness(${1 - atras * 0.22}) blur(${(1 - Math.min(1, p * 1.4)) * 8}px)` }}>
              <div style={{ filter: "drop-shadow(0 16px 30px rgba(0,0,0,0.5))" }}>
                <div style={{ background: "#FBF8F1", padding: 14, clipPath: rasgado(120 + i * 7, 26, 1.6) }}>
                  <div style={{ width: f.w - 28, height: h - 28, overflow: "hidden" }}>
                    <Img src={staticFile(f.src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${kbS})` }} />
                  </div>
                </div>
              </div>
              <Cinta x={f.w / 2 - 70} y={-18} r={(f.r ?? 0) * -2 + (i % 2 ? 6 : -6)} w={140} />
            </div>
          );
        })}
        {e.titulo && (
          <div style={{ position: "absolute", left: 0, right: 0, top: 46, textAlign: "center", fontFamily: "Playfair", fontStyle: "italic", fontWeight: 600, fontSize: 50, color: "#FFF", textShadow: SOMBRA, opacity: vida(t, e.a + 0.35, e.b) }}>{e.titulo}</div>
        )}
        {e.logo && <Img src={staticFile(e.logo)} style={{ position: "absolute", left: logoX, top: logoY, width: logoW, height: logoW, transform: `scale(${ls}) rotate(${(1 - ls) * -40}deg)`, filter: "drop-shadow(0 12px 26px rgba(0,0,0,0.5))" }} />}
      </div>
    </AbsoluteFill>
  );
};

// cierre: {a,b,arriba,titulo,fecha,chips:[...],logo}
const Cierre: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b ?? edl.duracion + 1);
  if (v <= 0) return null;
  return (
    <AbsoluteFill style={{ opacity: v }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(8,10,20,0.78) 0%, rgba(8,10,20,0.4) 32%, rgba(0,0,0,0) 44%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", transform: `scale(${pop(t, e.a, 0.4, 0.8)})` }}>
        {e.arriba && <div style={{ fontFamily: "Hand", fontSize: 54, color: "#FFF" }}>{e.arriba}</div>}
        <div style={{ fontFamily: "Heavy", fontSize: e.size ?? 76, color: C.oro, lineHeight: 1 }}>{e.titulo}</div>
        {e.fecha && <div style={{ fontFamily: "Mont", fontSize: 34, color: "#FFF", letterSpacing: 10, marginTop: 10 }}>{e.fecha}</div>}
        <div style={{ display: "flex", justifyContent: "center", gap: 18, marginTop: 30 }}>
          {((e.chips ?? []) as string[]).map((h, i) => (
            <div key={i} style={{ background: "#FFF", color: C.tinta, fontFamily: "Mont", fontSize: 32, padding: "10px 22px", borderRadius: 40 }}>{h}</div>
          ))}
        </div>
      </div>
      {e.logo && <Img src={staticFile(e.logo)} style={{ position: "absolute", right: 60, top: 560, width: 150, height: 150 }} />}
    </AbsoluteFill>
  );
};

// luz: {a,dur}  destello: {a,dur,fuerza}
const Luz: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const p = (t - e.a) / (e.dur ?? 1.6);
  if (p < 0 || p > 1) return null;
  return <AbsoluteFill style={{ mixBlendMode: "screen", opacity: Math.sin(p * Math.PI) * 0.75, background: `radial-gradient(ellipse 55% 40% at ${interpolate(p, [0, 1], [-20, 120])}% 30%, rgba(255,190,70,0.95), rgba(255,140,30,0.35) 45%, rgba(0,0,0,0) 75%)` }} />;
};
const Destello: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const d = e.dur ?? 0.3;
  const o = interpolate(t, [e.a, e.a + 0.04, e.a + d], [0, e.fuerza ?? 0.85, 0], CL);
  return o > 0 ? <AbsoluteFill style={{ background: "#FFF6DF", opacity: o }} /> : null;
};

// ───────────── material de Google Flow (importar_flow.py → public/flow/) ─────────────
const esVideo = (s: string) => /\.(mp4|mov|webm)$/i.test(s);
const Medio: React.FC<{ src: string; desde?: number; style: React.CSSProperties }> = ({ src, desde, style }) =>
  esVideo(src) ? (
    <OffthreadVideo src={staticFile(src)} muted trimBefore={Math.round((desde ?? 0) * FPS)} style={style} />
  ) : (
    <Img src={staticFile(src)} style={style} />
  );

// escena: toma de Flow a PANTALLA COMPLETA mientras la voz sigue.
// {a,b,src,desde?,ajuste:"cover"|"marco",mov:"acercar"|"alejar"|"izq"|"der"|"quieto",entrada:"zoom"|"fundido"|"barrido",oscurecer?}
const Escena: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const d = 0.35;
  const p = interpolate(t, [e.a, e.a + d], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const q = interpolate(t, [e.b - d, e.b], [1, 0], { ...CL, easing: Easing.in(Easing.cubic) });
  const v = Math.min(p, q);
  const k = clamp((t - e.a) / (e.b - e.a), 0, 1);
  const mov = e.mov ?? "acercar";
  const s = mov === "acercar" ? 1 + 0.08 * k : mov === "alejar" ? 1.08 - 0.08 * k : mov === "quieto" ? 1 : 1.07;
  const tx = mov === "izq" ? 30 - 60 * k : mov === "der" ? -30 + 60 * k : 0;
  const ent = e.entrada ?? "zoom";
  const capa: React.CSSProperties =
    ent === "barrido"
      ? { clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`, opacity: q }
      : ent === "fundido"
        ? { opacity: v }
        : { opacity: v, transform: `scale(${1 + (1 - p) * 0.14})`, filter: `blur(${(1 - v) * 12}px)` };
  const mueve: React.CSSProperties = { transform: `translateX(${tx}px) scale(${s})`, transformOrigin: "50% 45%" };
  const cubrir: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };
  return (
    <AbsoluteFill style={{ overflow: "hidden", ...capa }}>
      {e.ajuste === "marco" ? (
        <>
          <AbsoluteFill style={{ filter: "blur(38px) brightness(0.55) saturate(1.1)", transform: "scale(1.2)" }}>
            <Medio src={e.src} desde={e.desde} style={cubrir} />
          </AbsoluteFill>
          {/* el video horizontal va en el tercio de arriba: los subtítulos quedan libres debajo */}
          <AbsoluteFill style={{ ...mueve, display: "flex", alignItems: "flex-start", justifyContent: "center", paddingTop: e.y ?? 330 }}>
            <Medio src={e.src} desde={e.desde} style={{ width: "100%", height: "auto", boxShadow: "0 30px 80px rgba(0,0,0,0.5)" }} />
          </AbsoluteFill>
        </>
      ) : (
        <AbsoluteFill style={mueve}>
          <Medio src={e.src} desde={e.desde} style={cubrir} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(0,0,0,${0.25 + (e.oscurecer ?? 0.1)}) 0%, rgba(0,0,0,${e.oscurecer ?? 0.1}) 35%, rgba(0,0,0,${0.18 + (e.oscurecer ?? 0.1)}) 100%)` }} />
    </AbsoluteFill>
  );
};

// superpuesta: imagen o video de Flow en una tarjeta, papel o círculo, en la franja de arriba (sin tapar la cara)
// {a,b,src,w=600,x?(centrada),y=150,ar?(alto/ancho; obligatorio en video),forma:"tarjeta"|"papel"|"circulo",r?,desde?}
const Superpuesta: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  const v = vida(t, e.a, e.b, 0.45, 0.35);
  if (v <= 0) return null;
  const w = e.w ?? 600;
  const forma = e.forma ?? "tarjeta";
  const h = forma === "circulo" ? w : e.ar ? w * e.ar : undefined;
  const x = e.x ?? (W - w) / 2;
  const kb = interpolate(t, [e.a, e.b], [1.0, 1.07]);
  const r = (e.r ?? (forma === "papel" ? -3 : 0)) * (1 + (1 - v) * 2);
  const interior = (
    <div style={{ width: forma === "papel" ? w - 28 : w, height: h ? (forma === "papel" ? h - 28 : h) : undefined, overflow: "hidden", borderRadius: forma === "circulo" ? "50%" : forma === "tarjeta" ? 28 : 0 }}>
      <Medio src={e.src} desde={e.desde} style={{ width: "100%", height: h ? "100%" : "auto", objectFit: "cover", display: "block", transform: `scale(${kb})` }} />
    </div>
  );
  return (
    <div style={{ position: "absolute", left: x, top: (e.y ?? 150) + (1 - v) * 50, width: w, opacity: v, filter: `blur(${(1 - v) * 8}px)`, transform: `rotate(${r}deg)` }}>
      {forma === "papel" ? (
        <>
          <div style={{ filter: "drop-shadow(0 16px 30px rgba(0,0,0,0.5))" }}>
            <div style={{ background: "#FBF8F1", padding: 14, clipPath: rasgado(200 + Math.round(e.a), 26, 1.6) }}>{interior}</div>
          </div>
          <Cinta x={w / 2 - 70} y={-18} r={-6} w={140} />
        </>
      ) : (
        <div style={{ borderRadius: forma === "circulo" ? "50%" : 30, padding: 3, background: "linear-gradient(140deg, rgba(255,255,255,0.55), rgba(255,255,255,0.12))", boxShadow: "0 22px 50px rgba(0,0,0,0.45)" }}>
          {interior}
        </div>
      )}
    </div>
  );
};

// ═════════════════ SISTEMA "REINO EDITORIAL" (v3, nov-2026) ═════════════════
// Inspirado en diseño de lujo (UI/UX premium): calma, tipografía editorial serif,
// etiquetas pequeñas espaciadas, vidrio esmerilado con filo de 1 px y movimiento suave (expo, sin rebotes).
// Los textos grandes van ARRIBA de la persona (nunca detrás ni encima de la cara): usar anclas 0.55–0.6.
const EXPO = Easing.bezier(0.16, 1, 0.3, 1);
const ESTILO_V = ((guion as unknown as { estilo_visual?: string }).estilo_visual ?? "editorial") as "editorial" | "cine" | "split";
const TONOS = {
  editorial: { champan: "#F4E6C8", perla: "#FFFFFF", tinta: "rgba(255,255,255,0.72)", filo: "rgba(255,255,255,0.28)", grad: "linear-gradient(180deg, #FFFFFF 35%, #F4E6C8 100%)" },
  cine: { champan: "#E8C67A", perla: "#FFF6E2", tinta: "rgba(255,240,214,0.78)", filo: "rgba(232,198,122,0.55)", grad: "linear-gradient(180deg, #FFF8E8 0%, #F2D58E 55%, #C9993F 100%)" },
  split: { champan: "#9C7633", perla: "#15120F", tinta: "rgba(21,18,15,0.58)", filo: "rgba(21,18,15,0.22)", grad: "linear-gradient(180deg, #15120F 0%, #15120F 100%)" },
};
const TONO = TONOS[ESTILO_V];
// Paneles que activan el diseño dividido (estilo "split"): el contenido arriba, el predicador en un marco abajo
const PANEL = ["titular", "numero", "vidrio", "cita", "escena"];
function splitEn(t: number) {
  if (ESTILO_V !== "split") return 0;
  let s = 0;
  for (const e of guion.elementos) if (PANEL.includes(e.tipo)) s = Math.max(s, vida(t, e.a, e.b, 0.55, 0.5));
  return s;
}
const entrar = (t: number, a: number, d = 0.7) => interpolate(t, [a, a + d], [0, 1], { ...CL, easing: EXPO });
const salir = (t: number, b: number, d = 0.45) => interpolate(t, [b - d, b], [1, 0], { ...CL, easing: Easing.in(Easing.cubic) });
const Etiqueta: React.FC<{ txt: string; v: number; centro?: boolean }> = ({ txt, v, centro = true }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: centro ? "center" : "flex-start", gap: 18, opacity: v }}>
    <div style={{ width: 46 * v, height: 1, background: TONO.filo }} />
    <div style={{ fontFamily: "Inter", fontWeight: 500, fontSize: 21, letterSpacing: 7, color: TONO.tinta, textTransform: "uppercase" }}>{txt}</div>
    <div style={{ width: 46 * v, height: 1, background: TONO.filo }} />
  </div>
);
const VeloSuperior: React.FC<{ alto?: number }> = ({ alto = 820 }) => ESTILO_V === "split" ? null : (
  <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: alto, background: "linear-gradient(180deg, rgba(6,6,9,0.8) 0%, rgba(6,6,9,0.52) 45%, rgba(6,6,9,0) 100%)" }} />
);
const lineaRevela = (t: number, a: number, i: number): React.CSSProperties => {
  const p = entrar(t, a + i * 0.12, 0.9);
  return { opacity: p, transform: `translateY(${(1 - p) * 40}px)`, filter: `blur(${(1 - p) * 10}px)` };
};
const DEGRADE_PERLA: React.CSSProperties = {
  backgroundImage: TONO.grad,
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
};

// titular: titular editorial ARRIBA de la persona. {a,b,etiqueta,antes,grande,despues,estilo:"serif"|"sans",size,y,velo}
const Titular: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  if (t < e.a || t > e.b) return null;
  const v = Math.min(entrar(t, e.a, 0.5), salir(t, e.b));
  const serif = (e.estilo ?? (ESTILO_V === "cine" ? "sans" : "serif")) === "serif";
  const nch = String(e.grande ?? "").length || 1; // ajuste automático para que nunca se salga del ancho
  const grande: React.CSSProperties = serif
    ? { fontFamily: "Instrument", fontSize: Math.min(e.size ?? 168, 940 / (nch * 0.44)), lineHeight: 0.92, letterSpacing: -2 }
    : { fontFamily: "MontV", fontWeight: 300, fontSize: Math.min(e.size ?? 110, 900 / (nch * 0.74)), lineHeight: 0.98, letterSpacing: 8, textTransform: "uppercase" };
  return (
    <AbsoluteFill style={{ opacity: v }}>
      <VeloSuperior alto={e.velo ?? 860} />
      <div style={{ position: "absolute", left: 60, right: 60, top: e.y ?? 150, textAlign: "center" }}>
        {e.etiqueta && <div style={{ marginBottom: 26 }}><Etiqueta txt={e.etiqueta} v={entrar(t, e.a, 0.8)} /></div>}
        {e.antes && <div style={{ fontFamily: "Instrument", fontStyle: "italic", fontSize: e.size_antes ?? 64, color: TONO.tinta, ...lineaRevela(t, e.a, 0) }}>{e.antes}</div>}
        <div style={{ ...grande, ...DEGRADE_PERLA, filter: ESTILO_V === "split" ? "none" : "drop-shadow(0 10px 30px rgba(0,0,0,0.35))", ...lineaRevela(t, e.a, 1) }}>{e.grande}</div>
        {e.despues && <div style={{ fontFamily: "Instrument", fontStyle: "italic", fontSize: e.size_despues ?? 58, color: TONO.champan, marginTop: 8, ...lineaRevela(t, e.a, 2) }}>{e.despues}</div>}
      </div>
    </AbsoluteFill>
  );
};

// Vidrio esmerilado con filo de 1 px (liquid glass)
const vidrioCss = (r = 34): React.CSSProperties => ESTILO_V === "split" ? ({
  borderRadius: r, background: "#FFFFFF", border: `1px solid ${TONO.filo}`, boxShadow: "0 1px 0 rgba(255,255,255,0.9) inset, 0 24px 50px rgba(60,40,10,0.12)",
}) : ({
  borderRadius: r,
  background: "linear-gradient(160deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.05) 60%), rgba(14,12,18,0.4)",
  backdropFilter: "blur(26px) saturate(1.25)",
  border: `1px solid ${TONO.filo}`,
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35), 0 30px 60px rgba(0,0,0,0.35)",
});

// numero: cifra editorial gigante que cuenta. {a,b,etiqueta,desde,hasta,cuenta:[t0,t1],unidad,nota:{at,valor,txt},y,size}
const Numero: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  if (t < e.a || t > e.b) return null;
  const v = Math.min(entrar(t, e.a, 0.5), salir(t, e.b));
  const [c0, c1] = e.cuenta ?? [e.a + 0.3, e.a + 1.4];
  const val = Math.round(interpolate(t, [c0, c1], [e.desde ?? 0, e.hasta], { ...CL, easing: EXPO }));
  const nota = e.nota as El | undefined;
  const vn = nota ? entrar(t, nota.at, 0.8) : 0;
  return (
    <AbsoluteFill style={{ opacity: v }}>
      <VeloSuperior alto={e.velo ?? 900} />
      <div style={{ position: "absolute", left: 0, right: 0, top: e.y ?? 120, textAlign: "center" }}>
        {e.etiqueta && <Etiqueta txt={e.etiqueta} v={entrar(t, e.a, 0.8)} />}
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 18, marginTop: 4 }}>
          <span style={{ fontFamily: "Instrument", fontSize: e.size ?? 330, lineHeight: 0.95, letterSpacing: -6, ...DEGRADE_PERLA, filter: "drop-shadow(0 14px 40px rgba(0,0,0,0.4))", fontVariantNumeric: "tabular-nums" }}>{val}</span>
          {e.unidad && <span style={{ fontFamily: "Instrument", fontStyle: "italic", fontSize: 92, color: TONO.champan, ...lineaRevela(t, c1 - 0.2, 0) }}>{e.unidad}</span>}
        </div>
        {nota && vn > 0 && (
          <div style={{ display: "inline-flex", alignItems: "center", gap: 16, marginTop: 10, padding: "16px 30px", ...vidrioCss(60), opacity: vn, transform: `translateY(${(1 - vn) * 24}px)`, filter: `blur(${(1 - vn) * 6}px)` }}>
            <span style={{ fontFamily: "Instrument", fontSize: 52, color: TONO.perla, lineHeight: 1 }}>{nota.valor}</span>
            <span style={{ width: 1, height: 34, background: TONO.filo }} />
            <span style={{ fontFamily: "Inter", fontWeight: 500, fontSize: 21, letterSpacing: 5, color: TONO.tinta, textTransform: "uppercase" }}>{nota.txt}</span>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// vidrio: tarjetas de vidrio (pasos, áreas, comparaciones). {a,b,etiqueta,y,items:[{at,k,v,sub,size}]}
const Vidrio: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  if (t < e.a || t > e.b) return null;
  const v = Math.min(entrar(t, e.a, 0.5), salir(t, e.b));
  const items = e.items as El[];
  const n = items.length;
  const ancho = n <= 2 ? 440 : n === 3 ? 300 : n === 4 ? 230 : 182;
  const ultimo = items.filter((x) => t >= x.at).length - 1;
  return (
    <AbsoluteFill style={{ opacity: v }}>
      <VeloSuperior alto={e.velo ?? 900} />
      <div style={{ position: "absolute", left: 0, right: 0, top: e.y ?? 140 }}>
        {e.etiqueta && <div style={{ marginBottom: 30 }}><Etiqueta txt={e.etiqueta} v={entrar(t, e.a, 0.8)} /></div>}
        <div style={{ display: "flex", justifyContent: "center", gap: 22 }}>
          {items.map((it, i) => {
            const p = entrar(t, it.at, 0.9);
            return (
              <div key={i} style={{ width: ancho, padding: "28px 26px 30px", ...vidrioCss(30), opacity: p, transform: `translateY(${(1 - p) * 50}px) scale(${0.96 + 0.04 * p})`, filter: `blur(${(1 - p) * 10}px)`, border: `1px solid ${ultimo === i ? "rgba(244,230,200,0.75)" : TONO.filo}` }}>
                {it.k && <div style={{ fontFamily: "Inter", fontWeight: 500, fontSize: 18, letterSpacing: 5, color: TONO.tinta, textTransform: "uppercase" }}>{it.k}</div>}
                <div style={{ fontFamily: "Instrument", fontSize: it.size ?? (n <= 2 ? 84 : 64), lineHeight: 1, color: TONO.perla, marginTop: 10 }}>{it.v}</div>
                {it.sub && <div style={{ fontFamily: "Instrument", fontStyle: "italic", fontSize: 32, color: TONO.champan, marginTop: 10 }}>{it.sub}</div>}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// cita: versículo en vidrio. {a,b,ref,txt,y,w,size}
const Cita: React.FC<{ t: number; e: El }> = ({ t, e }) => {
  if (t < e.a || t > e.b) return null;
  const v = Math.min(entrar(t, e.a, 0.6), salir(t, e.b));
  const w = e.w ?? 900;
  return (
    <AbsoluteFill style={{ opacity: v }}>
      <VeloSuperior alto={e.velo ?? 900} />
      <div style={{ position: "absolute", left: (W - w) / 2, top: e.y ?? 150, width: w, padding: "44px 52px 46px", ...vidrioCss(38), transform: `translateY(${(1 - v) * 40}px)`, filter: `blur(${(1 - v) * 8}px)` }}>
        <Etiqueta txt={e.ref} v={entrar(t, e.a + 0.2, 0.8)} centro={false} />
        <div style={{ fontFamily: "Instrument", fontStyle: "italic", fontSize: e.size ?? 58, lineHeight: 1.12, color: TONO.perla, marginTop: 22, ...lineaRevela(t, e.a + 0.15, 1) }}>“{e.txt}”</div>
      </div>
    </AbsoluteFill>
  );
};

const COMPONENTES: Record<string, React.FC<{ t: number; e: El }>> = {
  superpuesta: Superpuesta, titular: Titular, numero: Numero, vidrio: Vidrio, cita: Cita,
  titulo_papel: TituloPapel, nombre: Nombre, palabras_flotantes: Flotantes, calendario: Calendario, collage: Collage,
  etiquetas: Etiquetas, texto_serif: TextoSerif, frase: Frase, golpe: Golpe, tarjetas: Tarjetas, contador: Contador,
  encabezado: Encabezado, cierre: Cierre, collage_papel: CollagePapel, cuenta_chip: CuentaChip,
  cuenta_tarjeta: CuentaTarjeta, final: Final,
};

// Estilo "cine": grado cálido de película, viñeta profunda y franjas de cine finas
const Cine: React.FC = () => (
  <>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 65% at 50% 42%, rgba(0,0,0,0) 40%, rgba(5,3,1,0.62) 100%)" }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(60,32,6,0.22), rgba(20,12,4,0.18))", mixBlendMode: "multiply" }} />
    <AbsoluteFill style={{ background: "rgba(255,190,110,0.07)", mixBlendMode: "soft-light" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 96, background: "#000" }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 96, background: "#000" }} />
  </>
);
const ULTIMO = Math.round(edl.duracion * FPS) - 1;
export const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const video = <OffthreadVideo src={staticFile("base.mp4")} muted style={{ width: W, height: H }} />;
  const sp = splitEn(t);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {sp > 0 && <AbsoluteFill style={{ background: "linear-gradient(180deg, #F3EEE6 0%, #ECE4D8 100%)", opacity: sp }} />}
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${680 * sp}px)`, clipPath: sp > 0 ? `inset(${180 * sp}px ${40 * sp}px ${720 * sp}px ${40 * sp}px round ${44 * sp}px)` : undefined }}>
        <Camara t={t}>{frame > ULTIMO ? <Freeze frame={ULTIMO}>{video}</Freeze> : video}</Camara>
        {els("palabra_detras").map((e, i) => <PalabraDetras key={i} t={t} e={e} />)}
        <Camara t={t}>
          <Recorte frame={frame} t={t} />
        </Camara>
        {ESTILO_V === "cine" && <Cine />}
      </div>
      {els("escena").map((e, i) => (
        <Sequence key={`esc${i}`} from={Math.round(e.a * FPS)} durationInFrames={Math.max(1, Math.round((e.b - e.a) * FPS))} layout="none">
          {ESTILO_V === "split" ? (
            <div style={{ position: "absolute", left: 40, top: 70, width: 1000, height: 740, borderRadius: 36, overflow: "hidden", boxShadow: "0 30px 60px rgba(60,40,10,0.18)" }}>
              <Escena t={t} e={{ ...e, oscurecer: 0 }} />
            </div>
          ) : (
            <Escena t={t} e={e} />
          )}
        </Sequence>
      ))}
      {guion.elementos.map((e, i) => {
        const Comp = COMPONENTES[e.tipo];
        return Comp ? <Comp key={i} t={t} e={e} /> : null;
      })}
      {els("luz").map((e, i) => <Luz key={i} t={t} e={e} />)}
      {els("destello").map((e, i) => <Destello key={i} t={t} e={e} />)}
      <Subtitulos t={t} />
    </AbsoluteFill>
  );
};
