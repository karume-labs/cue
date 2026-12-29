import { TabLayoutContent } from "@/features/shared/components/TabLayoutContent";
import { useTabLayoutState } from "@/features/shared/components/TabLayoutState";

const TabLayout = () => {
  const state = useTabLayoutState();
  return <TabLayoutContent state={state} />;
};

export default TabLayout;
