import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { buildScenes, slideValues } from "./build";
import { TypographyContext } from "./context";
import { ensureFonts } from "./fonts";
import { Music } from "./Music";
import { GuestGreeting } from "./GuestGreeting";
import { UserPhotoLayer } from "./UserPhotoLayer";
import { QrCode } from "./QrCode";
import { directionsUrl } from "./maps";
import { Watermark } from "./Watermark";
import { Fingerprint } from "./Fingerprint";
import {
  BackgroundLayerView,
  ImageLayerView,
  OrnamentLayerView,
  ParticleLayerView,
  PhotoLayerView,
  PropLayerView,
  TextLayerView,
  type Camera,
} from "./layers";
import type { InvitationProps, Layer, Scene } from "./schema";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const LayerView: React.FC<{ layer: Layer; camera: Camera }> = ({ layer, camera }) => {
  switch (layer.kind) {
    case "background":
      return <BackgroundLayerView layer={layer} />;
    case "ornament":
      return <OrnamentLayerView layer={layer} camera={camera} />;
    case "image":
      return <ImageLayerView layer={layer} camera={camera} />;
    case "prop":
      return <PropLayerView layer={layer} camera={camera} />;
    case "photo":
      return <PhotoLayerView layer={layer} camera={camera} />;
    case "particles":
      return <ParticleLayerView layer={layer} camera={camera} />;
    case "text":
      return <TextLayerView layer={layer} camera={camera} />;
  }
};

const SceneView: React.FC<{ scene: Scene; fadeIn: number; fadeOut: number }> = ({ scene, fadeIn, fadeOut }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const d = scene.durationInFrames;
  const t = interpolate(frame, [0, d], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const unit = width / 1080;
  const camera: Camera = { x: scene.camera.driftX * t * unit, y: scene.camera.driftY * t * unit };
  const zoom = interpolate(t, [0, 1], [scene.camera.zoomFrom, scene.camera.zoomTo]);

  const opacity = Math.min(
    fadeIn > 0 ? interpolate(frame, [0, fadeIn], [0, 1], clamp) : 1,
    fadeOut > 0 ? interpolate(frame, [d - fadeOut, d], [1, 0], clamp) : 1,
  );

  const photos = [...(scene.photos ?? [])].sort((a, b) => a.z - b.z);
  const behind = photos.filter((p) => !p.front);
  const front = photos.filter((p) => p.front);

  // Backgrounds sit outside the zoom so edges never show.
  return (
    <AbsoluteFill style={{ opacity }}>
      {scene.layers
        .filter((l) => l.kind === "background")
        .map((l) => (
          <LayerView key={l.id} layer={l} camera={camera} />
        ))}
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        {/* Design layers, then the user's photos, then text, then anything pinned in front of the text */}
        {scene.layers
          .filter((l) => l.kind !== "background" && l.kind !== "text")
          .map((l) => (
            <LayerView key={l.id} layer={l} camera={camera} />
          ))}
        {behind.map((p) => (
          <UserPhotoLayer key={p.id} item={p} camera={camera} />
        ))}
        {scene.layers
          .filter((l) => l.kind === "text")
          .map((l) => (
            <LayerView key={l.id} layer={l} camera={camera} />
          ))}
        {front.map((p) => (
          <UserPhotoLayer key={p.id} item={p} camera={camera} />
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** "Scan for directions": the map QR add-on, on a function's slide. */
const MapQrCard: React.FC<{ url: string; preview: boolean }> = ({ url, preview }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const size = Math.round(width * 0.17);
  const opacity = interpolate(frame, [20, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          right: width * 0.05,
          bottom: width * 0.05,
          opacity,
          background: "#fff",
          borderRadius: width * 0.02,
          padding: width * 0.012,
          boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: width * 0.006,
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <QrCode value={url} size={size} />
        <div style={{ fontSize: width * 0.018, color: "#1c1917", fontWeight: 600 }}>Scan for directions</div>
        {preview && <div style={{ fontSize: width * 0.014, color: "#9b2335" }}>Add-on</div>}
      </div>
    </AbsoluteFill>
  );
};

export const InvitationComposition: React.FC<InvitationProps> = ({ template, project, music, watermark, guestName, mapQr, fingerprint }) => {
  // Build and resolve scenes once per edit, not every frame.
  const { scenes, fontSet, dir } = useMemo(() => buildScenes(template, project), [template, project]);
  useMemo(() => ensureFonts(fontSet), [fontSet]);
  const typography = useMemo(() => ({ fontSet, dir }), [fontSet, dir]);
  const overlap = template.transitionFrames;

  // Directions link per function slide, for the map QR add-on.
  const maps = useMemo(
    () =>
      mapQr
        ? new Map(
            project.slides
              .filter((sl) => sl.type === "event")
              .map((sl) => {
                const v = slideValues(template, project, sl);
                return [sl.id, v.venue || v.address || v.mapLink ? directionsUrl(v) : ""] as const;
              }),
          )
        : null,
    [mapQr, template, project],
  );

  const starts = scenes.map((_, i) =>
    scenes.slice(0, i).reduce((acc, s) => acc + s.durationInFrames - overlap, 0),
  );
  return (
    <TypographyContext.Provider value={typography}>
      <AbsoluteFill style={{ backgroundColor: "#000" }}>
        {music && <Music music={music} />}
        {scenes.map((scene, i) => (
          <Sequence key={scene.id} from={starts[i]} durationInFrames={scene.durationInFrames} name={scene.name}>
            <SceneView
              scene={scene}
              fadeIn={i === 0 ? 0 : overlap}
              // The incoming scene fades in on top, so the outgoing one stays opaque.
              fadeOut={i === scenes.length - 1 ? 20 : 0}
            />
            {maps?.get(scene.id) && <MapQrCard url={maps.get(scene.id)!} preview={mapQr === "preview"} />}
          </Sequence>
        ))}
        {guestName && <GuestGreeting name={guestName} />}
        {watermark && <Watermark />}
        {!watermark && fingerprint && <Fingerprint id={fingerprint} />}
      </AbsoluteFill>
    </TypographyContext.Provider>
  );
};
