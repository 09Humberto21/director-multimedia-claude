import React from "react";
import { Composition } from "remotion";
import { Main } from "./Main";
import edl from "./edl.json";
import guion from "./guion.json";

// Duración = video editado + segundos extra de cierre (último cuadro congelado), si guion.extra_final existe
const total = (edl as { duracion: number }).duracion + ((guion as { extra_final?: number }).extra_final ?? 0);

export const Root: React.FC = () => {
  return <Composition id="Clip" component={Main} width={1080} height={1920} fps={30} durationInFrames={Math.round(total * 30)} />;
};
