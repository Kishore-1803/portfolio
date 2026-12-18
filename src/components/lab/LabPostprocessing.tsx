"use client";

import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";

export default function LabPostprocessing() {
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        luminanceThreshold={1.05}
        luminanceSmoothing={0.25}
        intensity={0.36}
      />
      <Vignette eskil={false} offset={0.22} darkness={0.28} />
    </EffectComposer>
  );
}
