import { OnboardingScreenContent } from "@/features/onboarding/components/OnboardingScreenContent";
import { useOnboardingScreenState } from "@/features/onboarding/components/OnboardingScreenState";

const OnboardingScreen = () => {
  const state = useOnboardingScreenState();
  return <OnboardingScreenContent state={state} />;
};

export default OnboardingScreen;
