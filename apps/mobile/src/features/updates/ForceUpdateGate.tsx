import { ForceUpdateGateContent } from "@/features/updates/ForceUpdateGateContent";
import {
  type ForceUpdateGateProps,
  useForceUpdateGateState,
} from "@/features/updates/ForceUpdateGateState";

// Launch gate for updates. A build that is more than 10 releases behind is
// blocked with no Skip and no back action. A build within 10 releases is asked
// on the splash before the app shows, with an enabled Skip button. The
// download/install lifecycle stays on this screen, the message reads from the
// top, and the main action sits on the right and is bigger than the other one.
export const ForceUpdateGate = (props: ForceUpdateGateProps) => {
  const state = useForceUpdateGateState(props);
  return <ForceUpdateGateContent state={state} />;
};
