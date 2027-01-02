import { router } from "@/lib/navigation";

// Settings opened from onboarding sits above onboarding. Back returns to the
// same step; when there is no history, fall back to the onboarding root.
export const goBackFromOnboardingSettings = (): void => {
  if (router.canGoBack()) router.back();
  else router.replace("/");
};
