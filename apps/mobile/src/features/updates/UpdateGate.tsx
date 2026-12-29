import { UpdateGateContent } from "@/features/updates/UpdateGateContent";
import {
  type UpdateGateProps,
  useUpdateGateState,
} from "@/features/updates/UpdateGateState";

export const UpdateGate = (props: UpdateGateProps) => {
  const state = useUpdateGateState(props);
  return <UpdateGateContent state={state} />;
};
