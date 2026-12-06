import { Composition, Folder } from "remotion";
import { FPS, HEIGHT, WIDTH } from "./house";
import { Emblem } from "./scenes/Emblem";
import { Plate } from "./scenes/Plate";
import { Signature } from "./scenes/Signature";
import { Title } from "./scenes/Title";
import { TEASER_FRAMES, Teaser } from "./Teaser";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Teaser-Scenes">
        <Composition id="Emblem" component={Emblem} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={70} />
        <Composition id="Title" component={Title} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={80} />
        <Composition
          id="Plate"
          component={Plate}
          width={WIDTH}
          height={HEIGHT}
          fps={FPS}
          durationInFrames={84}
          defaultProps={{ photo: "hide-gi-front.jpg", numeral: "I", kicker: "Kimono", name: "Kimono Signature" }}
        />
        <Composition id="Signature" component={Signature} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={96} />
      </Folder>
      <Composition id="Teaser" component={Teaser} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={TEASER_FRAMES} />
    </>
  );
};
