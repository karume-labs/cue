import { Linking } from "react-native";
import { isAllowedCreditUrl } from "@/features/credits/types";

// Credits open in the browser, outside the app. Only https on an allowed host
// is opened, so an edit of the remote file cannot send a user anywhere else.
export const openCredit = async (url: string): Promise<void> => {
  if (!isAllowedCreditUrl(url)) {
    return;
  }
  try {
    await Linking.openURL(url);
  } catch (_error) {}
};
