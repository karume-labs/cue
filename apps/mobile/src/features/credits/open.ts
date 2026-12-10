import { Linking } from "react-native";
import { isAllowedCreditUrl } from "./types";

// Credits open in the browser, outside the app. Only https on an allowed host
// is opened, so an edit of the remote file cannot send a user anywhere else.
export const openCredit = async (url: string): Promise<void> => {
  if (!isAllowedCreditUrl(url)) {
    console.info("[credits] link ignored: not an allowed https link");
    return;
  }
  try {
    await Linking.openURL(url);
    console.info(`[credits] link opened ${new URL(url).hostname}`);
  } catch (error) {
    console.info(`[credits] link failed ${String(error)}`);
  }
};
