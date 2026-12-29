import { AboutScreenContent } from "@/features/settings/components/AboutScreenContent";
import { useAboutScreenState } from "@/features/settings/components/use-about-screen-state";

const AboutScreen = () => {
  const state = useAboutScreenState();
  return <AboutScreenContent state={state} />;
};

export default AboutScreen;
