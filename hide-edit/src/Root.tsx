import { Composition } from "remotion";
import { DURATION, HideEdit } from "./HideEdit";
import { FPS, HEIGHT, WIDTH } from "./theme";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="HideEdit"
      component={HideEdit}
      durationInFrames={DURATION}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  );
};
