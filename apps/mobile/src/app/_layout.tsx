import { RootLayoutContent } from "@/features/shared/components/RootLayoutContent";
import { useRootLayoutState } from "@/features/shared/components/RootLayoutState";

export { ErrorBoundary } from "expo-router";

const RootLayout = () => {
  const state = useRootLayoutState();
  return <RootLayoutContent state={state} />;
};

export default RootLayout;
