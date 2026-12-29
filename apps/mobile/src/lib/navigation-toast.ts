import { toast } from "@/features/shared/store/toast-store";

// Navigation buttons get a short toast, like action buttons do, so a tap
// always says what it is doing.
export const notifyOpening = (destination: string) => {
  toast(`Opening ${destination}.`);
};

export const notifyBack = () => {
  toast("Going back.");
};
