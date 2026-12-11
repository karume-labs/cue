import { Hand, Highlighter, Scissors } from "lucide-react-native";
import type React from "react";
import { useState } from "react";
import { Modal, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

// Three short cards: how the player answers taps, how a clip is made, and how
// a highlight is saved. The tour is skippable at every step, and Settings can
// replay it.
const STEPS = [
  {
    icon: Hand,
    title: "The player answers your taps",
    body: "Tap the picture to show or hide the controls. Double tap the middle to play or pause. Double tap the left or right side to jump back or forward. Swipe up or down on a side for brightness or volume.",
  },
  {
    icon: Scissors,
    title: "Cut a clip",
    body: "In the player, tap the scissors, watch to the end point, then mark the end and export. The clip saves to your gallery and to Highlights.",
  },
  {
    icon: Highlighter,
    title: "Keep a moment",
    body: "Tap the highlight button to save the moment you are watching with a short note. It appears as a marker on the seek bar and in Highlights.",
  },
] as const;

interface FeatureTourProps {
  onDone: () => void;
}

const FeatureTour: React.FC<FeatureTourProps> = ({ onDone }) => {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  const { icon, title, body } = STEPS[step];

  const finish = () => {
    setStep(0);
    onDone();
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={finish}>
      <View className="flex-1 bg-black/70 items-center justify-center px-6">
        <View className="w-full bg-card border border-border rounded-xl p-6">
          <View className="items-center">
            <View className="size-16 rounded-full bg-primary/15 items-center justify-center mb-4">
              <Icon as={icon} size={28} className="text-primary" />
            </View>
            <Text className="text-foreground font-bold text-[19px] leading-[26px] text-center">
              {title}
            </Text>
            <Text className="text-muted-foreground text-[15px] leading-[22px] text-center mt-2">
              {body}
            </Text>
          </View>

          <View className="flex-row justify-center gap-1.5 mt-5">
            {STEPS.map((item, index) => (
              <View
                key={item.title}
                className={`h-1.5 rounded-full ${
                  index === step ? "w-6 bg-primary" : "w-1.5 bg-muted"
                }`}
              />
            ))}
          </View>

          <View className="flex-row justify-between items-center mt-6">
            <TouchableOpacity
              onPress={finish}
              accessibilityRole="button"
              accessibilityLabel="Skip the tour"
              className="px-3 py-2"
            >
              <Text className="text-muted-foreground text-[15px] leading-[22px] font-semibold">
                Skip
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => (last ? finish() : setStep(step + 1))}
              accessibilityRole="button"
              accessibilityLabel={last ? "Finish the tour" : "Next step"}
              className="px-5 py-2.5 rounded-md bg-primary"
            >
              <Text className="text-primary-foreground text-[15px] leading-[22px] font-bold">
                {last ? "Got it" : "Next"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default FeatureTour;
