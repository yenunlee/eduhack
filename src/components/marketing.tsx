"use client";

import { About } from "./about";
import { Home, Method } from "./landing";
import { useStage } from "./stage";

/** The marketing pages: scenes of the single "/" route, switched in place by the stage. */
export function Marketing() {
  const { scene, begin } = useStage();
  return (
    <>
      {scene === "home" && <Home onBegin={begin} />}
      {scene === "method" && <Method />}
      {scene === "about" && <About onBegin={begin} />}
    </>
  );
}
