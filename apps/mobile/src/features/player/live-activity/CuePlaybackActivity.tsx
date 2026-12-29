// guardrails-ignore-file component-export-match: expo-widgets live activity module, not a React component.
import { HStack, Image, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import { createLiveActivity } from "expo-widgets";

// The iOS Live Activity: what is playing, whether it is playing, and how far
// in it is. It shows in the Dynamic Island (compact, minimal and expanded) and
// on the Lock Screen. The widget target is made by the expo-widgets config
// plugin, and the name here must match `widgets[].name` in app.json.

export interface CuePlaybackProps {
  title: string;
  subtitle: string;
  playing: boolean;
  /** Elapsed time as "1:02:03", made in JS so the widget stays simple. */
  elapsed: string;
  /** "of 42:10" when the length is known. */
  total: string;
}

export const cuePlaybackActivity = createLiveActivity<CuePlaybackProps>(
  "CuePlayback",
  (props) => {
    const glyph = props.playing ? "play.fill" : "pause.fill";
    const clock = props.total
      ? `${props.elapsed} ${props.total}`
      : props.elapsed;
    return {
      banner: (
        <VStack alignment="leading" spacing={2}>
          <Text>{props.title}</Text>
          <Text>{`${props.playing ? "Playing" : "Paused"} · ${clock}`}</Text>
        </VStack>
      ),
      compactLeading: <Image systemName={glyph} />,
      compactTrailing: <Text>{props.elapsed}</Text>,
      minimal: <Image systemName={glyph} />,
      expandedLeading: <Image systemName={glyph} />,
      expandedCenter: <Text>{props.title}</Text>,
      expandedTrailing: <Spacer />,
      expandedBottom: (
        <HStack spacing={8}>
          <Text>{props.subtitle}</Text>
          <Spacer />
          <Text>{clock}</Text>
        </HStack>
      ),
    };
  },
);
