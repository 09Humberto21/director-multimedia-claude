// Plantilla "Invitación 16:9" (Noche de Gala, negro y oro). Todos los textos y tiempos salen de guion.json.
// Estructura: INTRO (número gigante dorado + títulos) → VIDEO de la persona (rótulo, subtítulos serif, tarjeta de fecha,
// barridos de luz) → CIERRE (columna de datos + flyers que se intercambian).
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import "./fonts";
import G from "./guion.json";

type Frase = { a: number; b: number; txt: string; oro?: string[] };
type Flyer = { src: string; ar: number }; // ar = alto / ancho
const g = G as unknown as {
  video: { inicio: number; dur: number; fin_util: number };
  intro: { numero: string; arriba: string; titulo: string; pre_nombre: string; nombre: string };
  rotulo?: { a: number; b: number; etiqueta: string; nombre: string; sub: string };
  frases: Frase[];
  fecha?: { a: number; b: number; dia_semana: string; dia: string; mes: string; hora_a: number; hora: string; hora_sub: string };
  luces?: number[];
  cierre: { dur: number; etiqueta: string; arriba: string; titulo: string; linea1: string; linea2?: string; datos: string; lugar: string;
    chip_txt?: string; chip_valor?: string; flyers: Flyer[]; cambio?: number };
};

// ── Tiempos (segundos) ──
export const FPS = 30;
export const VID0 = g.video.inicio;
const VDUR = g.video.dur;
export const OUT0 = VID0 + g.video.fin_util;
export const TOTAL = OUT0 + g.cierre.dur;
const SWAP = g.cierre.cambio ?? 4.6;

const W = 1920;
const H = 1080;
const ORO = "linear-gradient(100deg,#7a5418 0%,#e9c97a 18%,#fff1c2 30%,#d4af37 45%,#a67c2a 60%,#f3d78a 78%,#8a6420 100%)";
const MARFIL = "#F6EFE0";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const out3 = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const out5 = (x: number) => 1 - Math.pow(1 - clamp(x), 5);
const inout = (x: number) => { const c = clamp(x); return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2; };
const ap = (t: number, a: number, d = 0.8) => out3((t - a) / d);
const sale = (t: number, b: number, d = 0.5) => 1 - inout((t - b) / d);

const oro = (pos: number): React.CSSProperties => ({
  backgroundImage: ORO, backgroundSize: "300% 100%", backgroundPosition: `${pos}% 50%`,
  WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
});
const entra = (p: number, dy = 24): React.CSSProperties => ({
  opacity: p, transform: `translateY(${(1 - p) * dy}px)`, filter: p < 1 ? `blur(${(1 - p) * 10}px)` : undefined,
});

const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const Bokeh: React.FC<{ t: number; n?: number; fuerza?: number }> = ({ t, n = 26, fuerza = 1 }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    {Array.from({ length: n }).map((_, i) => {
      const s = 30 + rnd(i) * 130;
      const x = rnd(i + 50) * W;
      const y = ((rnd(i + 90) * H - t * (8 + rnd(i + 7) * 22)) % (H + 200) + H + 200) % (H + 200) - 100;
      const o = (0.08 + rnd(i + 3) * 0.22) * fuerza * (0.75 + 0.25 * Math.sin(t * 1.3 + i));
      return <div key={i} style={{ position: "absolute", left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: "50%", opacity: o,
        background: "radial-gradient(circle, rgba(255,214,140,0.95) 0%, rgba(240,180,80,0.45) 40%, rgba(240,180,80,0) 70%)" }} />;
    })}
  </AbsoluteFill>
);
const Grano: React.FC<{ f: number; o?: number }> = ({ f, o = 0.07 }) => (
  <AbsoluteFill style={{ opacity: o, mixBlendMode: "overlay", pointerEvents: "none",
    backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='${f % 7}'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")` }} />
);
const Linea: React.FC<{ p: number; w: number; centro?: boolean }> = ({ p, w, centro }) => (
  <div style={{ height: 1.5, width: w * out5(p), margin: centro ? "0 auto" : undefined,
    background: "linear-gradient(90deg, rgba(212,175,55,0), #E9C97A 20%, #FFF1C2 50%, #E9C97A 80%, rgba(212,175,55,0))" }} />
);

// ───────────── INTRO (0 a ~5.8 s) ─────────────
const Intro: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const I = g.intro;
  const fuera = 1 - inout((t - (VID0 - 0.7)) / 0.9);
  const pn = out5((t - 0.25) / 1.3);
  const barrido = 140 - clamp((t - 0.6) / 2.4) * 160;
  const trazo = clamp((t - 0.7) / 1.6);
  const tamNum = I.numero.length > 1 ? 620 : 860;
  return (
    <AbsoluteFill style={{ opacity: fuera, transform: `scale(${1 + (1 - fuera) * 0.05})` }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 80% at 32% 48%, #2b1d0d 0%, #140d07 45%, #060405 85%)" }} />
      <Bokeh t={t} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="tz" x1="0" x2="1"><stop offset="0" stopColor="#d4af37" stopOpacity="0" /><stop offset="0.5" stopColor="#fff1c2" /><stop offset="1" stopColor="#d4af37" stopOpacity="0" /></linearGradient>
        </defs>
        <ellipse cx={600} cy={560} rx={430} ry={150} fill="none" stroke="url(#tz)" strokeWidth={2.5} transform="rotate(-18 600 560)"
          strokeDasharray="2800" strokeDashoffset={2800 * (1 - trazo)} opacity={0.85} />
      </svg>
      <div style={{ position: "absolute", left: 600 - 450, top: 40 + (860 - tamNum) / 2, width: 900, textAlign: "center", fontFamily: "Didone", fontSize: tamNum, lineHeight: 1,
        opacity: pn, transform: `scale(${1.22 - 0.22 * pn})`, filter: `blur(${(1 - pn) * 26}px) drop-shadow(0 0 40px rgba(233,190,100,${0.35 * pn}))`, ...oro(barrido) }}>{I.numero}</div>
      <div style={{ position: "absolute", left: 960, top: 280, width: 900 }}>
        <div style={{ fontFamily: "Cormorant", fontWeight: 600, fontSize: 50, color: MARFIL, letterSpacing: `${0.62 - 0.22 * ap(t, 1.0, 1.4)}em`, whiteSpace: "nowrap", ...entra(ap(t, 1.0)) }}>{I.arriba}</div>
        <div style={{ fontFamily: "Didone", fontSize: 80, lineHeight: 1.1, marginTop: 6, whiteSpace: "nowrap", ...entra(ap(t, 1.4)), ...oro(barrido + 40) }}>{I.titulo}</div>
        <div style={{ marginTop: 34, marginBottom: 30 }}><Linea p={(t - 2.0) / 1.0} w={560} /></div>
        <div style={{ fontFamily: "Playfair", fontStyle: "italic", fontSize: 38, color: "rgba(246,239,224,0.85)", ...entra(ap(t, 2.5)) }}>{I.pre_nombre}</div>
        <div style={{ fontFamily: "Vibes", fontSize: 112, lineHeight: 1.15, whiteSpace: "nowrap", paddingRight: 30,
          clipPath: `inset(-20% ${100 - out3((t - 2.9) / 1.3) * 100}% -20% 0)`, filter: "drop-shadow(0 0 18px rgba(233,190,100,0.35))", ...oro(barrido + 80) }}>{I.nombre}</div>
      </div>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 100%)" }} />
      <Grano f={f} />
    </AbsoluteFill>
  );
};

// ───────────── SUBTÍTULOS serif (con velo oscuro debajo para fondos claros o dorados) ─────────────
const Subtitulos: React.FC<{ vt: number }> = ({ vt }) => {
  const fr = g.frases.find((x) => vt >= x.a - 0.05 && vt < x.b + 0.12);
  if (!fr) return null;
  const palabras = fr.txt.split(" ");
  const paso = Math.min(0.11, (fr.b - fr.a) * 0.5 / palabras.length);
  const fuera = sale(vt, fr.b + 0.02, 0.12);
  const oroIdx = new Set<number>(); // secuencia contigua de palabras doradas (primera aparición)
  if (fr.oro) {
    for (let s = 0; s + fr.oro.length <= palabras.length; s++) {
      if (fr.oro.every((w, k) => palabras[s + k] === w)) { fr.oro.forEach((_, k) => oroIdx.add(s + k)); break; }
    }
  }
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 74, textAlign: "center", opacity: fuera }}>
      <div style={{ display: "inline-block", maxWidth: 1400, fontFamily: "Cormorant", fontWeight: 700, fontSize: 64, lineHeight: 1.2, color: "#FFFFFF",
        textShadow: "0 1px 2px rgba(0,0,0,0.9), 0 3px 10px rgba(0,0,0,0.75), 0 6px 30px rgba(0,0,0,0.6)" }}>
        {palabras.map((w, i) => {
          const p = out3((vt - fr.a - i * paso) / 0.35);
          return (
            <span key={i} style={{ display: "inline-block", marginRight: "0.26em", opacity: p, transform: `translateY(${(1 - p) * 14}px)`,
              ...(oroIdx.has(i) ? { fontFamily: "Playfair", fontStyle: "italic", fontWeight: 600, color: "#FFE3A0", textShadow: "0 1px 2px rgba(0,0,0,0.95), 0 3px 12px rgba(0,0,0,0.8), 0 0 26px rgba(255,200,110,0.35)" } : {}) }}>{w}</span>
          );
        })}
      </div>
    </div>
  );
};

// ───────────── RÓTULO CON EL NOMBRE (abajo a la izquierda) ─────────────
const Rotulo: React.FC<{ vt: number }> = ({ vt }) => {
  const R = g.rotulo;
  if (!R || vt < R.a - 0.1 || vt > R.b + 0.8) return null;
  const s = sale(vt, R.b, 0.6);
  return (
    <div style={{ position: "absolute", left: 0, top: 640, width: 760, height: 230, opacity: s,
      background: `linear-gradient(90deg, rgba(8,6,4,${0.62 * ap(vt, R.a, 0.6)}) 0%, rgba(8,6,4,0.35) 55%, rgba(8,6,4,0) 100%)` }}>
      <div style={{ position: "absolute", left: 110, top: 46 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, ...entra(ap(vt, R.a + 0.1), 14) }}>
          <div style={{ width: 70 * out5((vt - R.a) / 0.8), height: 1.5, background: "#E9C97A" }} />
          <div style={{ fontFamily: "MontV", fontWeight: 600, fontSize: 21, letterSpacing: "0.38em", color: "#E9C97A" }}>{R.etiqueta}</div>
        </div>
        <div style={{ fontFamily: "Vibes", fontSize: 76, lineHeight: 1.25, whiteSpace: "nowrap", paddingRight: 30,
          clipPath: `inset(-25% ${100 - out3((vt - R.a - 0.35) / 1.1) * 100}% -25% 0)`, filter: "drop-shadow(0 2px 10px rgba(0,0,0,0.6))", ...oro(30) }}>{R.nombre}</div>
        <div style={{ fontFamily: "MontV", fontWeight: 500, fontSize: 20, letterSpacing: "0.3em", color: "rgba(246,239,224,0.8)", marginTop: 2, ...entra(ap(vt, R.a + 1.0), 10) }}>{R.sub}</div>
      </div>
    </div>
  );
};

// ───────────── TARJETA DE FECHA (vidrio, arriba a la izquierda) ─────────────
const Fecha: React.FC<{ vt: number }> = ({ vt }) => {
  const F = g.fecha;
  if (!F || vt < F.a - 0.1 || vt > F.b + 0.7) return null;
  const p = ap(vt, F.a, 0.9);
  const s = sale(vt, F.b, 0.6);
  const ph = ap(vt, F.hora_a, 0.8);
  return (
    <div style={{ position: "absolute", left: 130, top: 120, width: 380, padding: "34px 0 36px", textAlign: "center", borderRadius: 20,
      background: "rgba(12,9,6,0.42)", backdropFilter: "blur(16px)", border: "1px solid rgba(240,210,140,0.38)",
      boxShadow: "0 30px 70px rgba(0,0,0,0.45)", opacity: p * s, transform: `translateY(${(1 - p) * 30}px) scale(${0.97 + 0.03 * p})` }}>
      <div style={{ fontFamily: "MontV", fontWeight: 600, fontSize: 22, letterSpacing: "0.42em", color: "#E9C97A", paddingLeft: "0.42em" }}>{F.dia_semana}</div>
      <div style={{ fontFamily: "Didone", fontSize: 210, lineHeight: 1, marginTop: 4, filter: "drop-shadow(0 0 22px rgba(233,190,100,0.3))", ...oro(140 - clamp((vt - F.a) / 3) * 120) }}>{F.dia}</div>
      <div style={{ fontFamily: "MontV", fontWeight: 600, fontSize: 30, letterSpacing: "0.3em", color: MARFIL, paddingLeft: "0.3em" }}>{F.mes}</div>
      <div style={{ margin: "26px 0 20px" }}><Linea p={(vt - F.hora_a + 0.15) / 0.8} w={240} centro /></div>
      <div style={{ ...entra(ph, 14) }}>
        <div style={{ fontFamily: "Didone", fontSize: 64, color: MARFIL, lineHeight: 1 }}>{F.hora}</div>
        <div style={{ fontFamily: "Playfair", fontStyle: "italic", fontSize: 24, color: "rgba(246,239,224,0.75)", marginTop: 8 }}>{F.hora_sub}</div>
      </div>
    </div>
  );
};

const Luz: React.FC<{ vt: number; a: number }> = ({ vt, a }) => {
  const p = (vt - a) / 1.1;
  if (p < 0 || p > 1) return null;
  const x = -40 + p * 180;
  return <AbsoluteFill style={{ mixBlendMode: "screen", opacity: Math.sin(p * Math.PI) * 0.55,
    background: `linear-gradient(105deg, rgba(0,0,0,0) ${x - 25}%, rgba(255,200,110,0.55) ${x}%, rgba(0,0,0,0) ${x + 25}%)` }} />;
};

// caja de un flyer dentro de 700 × 885 px según su proporción
const caja = (ar: number) => (ar >= 885 / 700 ? { w: 885 / ar, h: 885 } : { w: 700, h: 700 * ar });

// ───────────── CIERRE ─────────────
const Cierre: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const C = g.cierre;
  const c = t - OUT0;
  const p = ap(c, 0, 0.9);
  const fin = 1 - inout((t - (TOTAL - 0.9)) / 0.9);
  const pf = out5((c - 0.25) / 1.3);
  const it = (k: number) => entra(ap(c, 0.5 + k * 0.22, 0.9));
  const [f1, f2] = C.flyers;
  const b1 = caja(f1.ar);
  const b2 = f2 ? caja(f2.ar) : null;
  const sw = f2 ? inout((c - SWAP) / 1.0) : 0;
  const ent = out5((c - SWAP + 0.1) / 1.1);
  return (
    <AbsoluteFill style={{ opacity: p * fin }}>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <Img src={staticFile(f1.src)} style={{ width: W, height: H, objectFit: "cover", filter: "blur(34px) brightness(0.32) saturate(1.1)", transform: `scale(${1.2 + c * 0.006})` }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(6,4,3,0.85) 0%, rgba(6,4,3,0.55) 45%, rgba(6,4,3,0.1) 100%)" }} />
      <Bokeh t={t} n={18} fuerza={0.7} />
      <div style={{ position: "absolute", left: 1390 - b1.w / 2, top: 540 - b1.h / 2, width: b1.w, height: b1.h, borderRadius: 8, overflow: "hidden",
        boxShadow: "0 50px 110px rgba(0,0,0,0.7), 0 0 0 1px rgba(240,210,140,0.35)", opacity: pf,
        filter: sw > 0 ? `brightness(${1 - 0.45 * sw})` : undefined,
        transform: `translate(${-170 * sw}px, ${(1 - pf) * 90 - 20 * sw}px) scale(${(0.95 + 0.05 * pf) * (1 - 0.12 * sw)}) rotate(${(1 - pf) * 2 - 6 * sw}deg)` }}>
        <Img src={staticFile(f1.src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1 + c * 0.004})` }} />
      </div>
      {f2 && b2 && c > SWAP - 0.2 && (
        <div style={{ position: "absolute", left: 1430 - b2.w / 2, top: 580 - b2.h / 2, width: b2.w, height: b2.h, borderRadius: 8, overflow: "hidden",
          boxShadow: "0 50px 120px rgba(0,0,0,0.75), 0 0 0 1px rgba(240,210,140,0.4)", opacity: clamp(ent * 1.6),
          transform: `translate(${(1 - ent) * 620}px, ${(1 - ent) * 40}px) rotate(${3 + (1 - ent) * 8}deg)` }}>
          <Img src={staticFile(f2.src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.02 + (c - SWAP) * 0.004})` }} />
        </div>
      )}
      <div style={{ position: "absolute", left: 140, top: 170, width: 860 }}>
        <div style={{ fontFamily: "MontV", fontWeight: 600, fontSize: 22, letterSpacing: "0.45em", color: "#E9C97A", ...it(0) }}>{C.etiqueta}</div>
        <div style={{ fontFamily: "Cormorant", fontWeight: 600, fontSize: 56, letterSpacing: "0.32em", color: MARFIL, marginTop: 26, whiteSpace: "nowrap", ...it(1) }}>{C.arriba}</div>
        <div style={{ fontFamily: "Didone", fontSize: 82, lineHeight: 1.1, whiteSpace: "nowrap", ...it(2), ...oro(120 - clamp(c / 4) * 100) }}>{C.titulo}</div>
        <div style={{ position: "relative", height: 99 }}>
          <div style={{ position: "absolute", fontFamily: "Vibes", fontSize: 76, lineHeight: 1.3, whiteSpace: "nowrap", ...it(3), ...oro(60),
            opacity: ap(c, 0.5 + 3 * 0.22, 0.9) * (C.linea2 && f2 ? 1 - inout((c - SWAP) / 0.6) : 1) }}>{C.linea1}</div>
          {C.linea2 && f2 && (
            <div style={{ position: "absolute", top: 18, fontFamily: "Playfair", fontStyle: "italic", fontSize: 44, lineHeight: 1.3, whiteSpace: "nowrap", color: MARFIL,
              ...entra(ap(c, SWAP + 0.35, 0.9)) }}>{C.linea2}</div>
          )}
        </div>
        <div style={{ margin: "30px 0 34px" }}><Linea p={(c - 1.5) / 1.0} w={620} /></div>
        <div style={{ fontFamily: "MontV", fontWeight: 600, fontSize: 34, letterSpacing: "0.1em", color: MARFIL, whiteSpace: "nowrap", ...it(5) }}>{C.datos}</div>
        <div style={{ fontFamily: "MontV", fontWeight: 500, fontSize: 24, letterSpacing: "0.32em", color: "rgba(246,239,224,0.72)", marginTop: 14, ...it(6) }}>{C.lugar}</div>
        {C.chip_valor && (
          <div style={{ display: "inline-flex", alignItems: "center", gap: 20, marginTop: 40, padding: "14px 34px", borderRadius: 999,
            border: "1.5px solid rgba(240,210,140,0.7)", background: "rgba(212,175,55,0.08)", ...it(7.5) }}>
            <span style={{ fontFamily: "MontV", fontWeight: 600, fontSize: 22, letterSpacing: "0.3em", color: MARFIL }}>{C.chip_txt}</span>
            <span style={{ fontFamily: "Didone", fontSize: 52, lineHeight: 1, ...oro(40) }}>{C.chip_valor}</span>
          </div>
        )}
      </div>
      <Grano f={f} o={0.06} />
    </AbsoluteFill>
  );
};

export const Main: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const vt = t - VID0;
  const vin = out3(vt / 0.6);
  const vout = 1 - inout((t - OUT0) / 0.8);
  const enVideo = vt > -0.1 && t < OUT0 + 0.9;
  return (
    <AbsoluteFill style={{ backgroundColor: "#060405" }}>
      {enVideo && (
        <AbsoluteFill style={{ opacity: vin * vout, filter: vin < 1 || vout < 1 ? `blur(${(1 - vin * vout) * 14}px)` : undefined,
          transform: `scale(${1.045 - 0.045 * vin + clamp(vt / VDUR) * 0.05})` }}>
          <Sequence from={Math.round(VID0 * FPS)} layout="none">
            <OffthreadVideo src={staticFile("base.mp4")} muted style={{ width: W, height: H }} />
          </Sequence>
          <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 80% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)" }} />
          {(g.luces ?? []).map((a) => <Luz key={a} vt={vt} a={a} />)}
        </AbsoluteFill>
      )}
      {enVideo && (
        <AbsoluteFill style={{ opacity: vout }}>
          <Rotulo vt={vt} />
          <Fecha vt={vt} />
          <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 62%, rgba(5,4,3,0.45) 80%, rgba(5,4,3,0.78) 100%)" }} />
          <Subtitulos vt={vt} />
        </AbsoluteFill>
      )}
      {t < VID0 + 0.4 && <Intro t={t} f={f} />}
      {t >= OUT0 && <Cierre t={t} f={f} />}
    </AbsoluteFill>
  );
};
