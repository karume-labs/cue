import Svg, { Circle, Rect } from "react-native-svg";
import { BACKGROUND, MIDNIGHT, PRIMARY } from "@/lib/colors";

interface CueLogoProps {
  size?: number;
  /** Draw the midnight tile behind the reel. */
  tile?: boolean;
}

// The Cue mark from the design system: a lavender reel with five midnight
// holes, on a midnight tile with a 22% corner radius.
export const CueLogo: React.FC<CueLogoProps> = ({ size = 32, tile = true }) => {
  const hole = tile ? MIDNIGHT : BACKGROUND;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {tile && <Rect width="100" height="100" rx="22" fill={MIDNIGHT} />}
      <Circle cx="50" cy="50" r="36" fill={PRIMARY} />
      <Circle cx="50" cy="26" r="8" fill={hole} />
      <Circle cx="74" cy="50" r="8" fill={hole} />
      <Circle cx="50" cy="74" r="8" fill={hole} />
      <Circle cx="26" cy="50" r="8" fill={hole} />
      <Circle cx="50" cy="50" r="7" fill={hole} />
    </Svg>
  );
};
