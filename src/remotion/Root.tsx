import React from "react";
import { Composition } from "remotion";
import { defaultProject, totalDuration } from "./build";
import { InvitationComposition } from "./InvitationComposition";
import type { InvitationProps } from "./schema";
import { TEMPLATES } from "./templates";

const first = TEMPLATES[0];
const project = defaultProject(first);

/** One composition renders any template: size and length come from the props. */
export const RemotionRoot: React.FC = () => (
  <Composition
    id="Invitation"
    component={InvitationComposition}
    defaultProps={{ template: first, project } satisfies InvitationProps}
    durationInFrames={totalDuration(first, project)}
    fps={first.fps}
    width={first.width}
    height={first.height}
    calculateMetadata={({ props }) => ({
      durationInFrames: totalDuration(props.template, props.project),
      fps: props.template.fps,
      width: props.template.width,
      height: props.template.height,
    })}
  />
);
