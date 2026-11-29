import React from "react";
import { Composition } from "remotion";
import { Main, TOTAL } from "./Main";
export const Root: React.FC = () => <Composition id="Clip" component={Main} width={1920} height={1080} fps={30} durationInFrames={Math.round(TOTAL * 30)} />;
