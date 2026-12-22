import type React from "react";
import { useState } from "react";
import { Linking, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import {
  KeyCheckButton,
  type KeyCheckStatus,
} from "@/features/onboarding/components/KeyCheckButton";
import { TMDB_API_BASE_URL, TMDB_GUIDE_URL } from "@/lib/constants";

export type KeyCheck = { ok: true } | { ok: false; message: string };

// Gives up on a request that hangs, so the button never stays on "Checking".
const CHECK_TIMEOUT_MS = 10_000;

// Sends one real request to TMDB to test the key. The key that is typed is the
// one that is tested; the saved key and the build key are not used here.
export async function checkTmdbKey(key: string): Promise<KeyCheck> {
  const trimmed = key.trim();
  if (!trimmed) return { ok: false, message: "Enter your TMDB API key." };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
  try {
    const response = await fetch(
      `${TMDB_API_BASE_URL}/configuration?api_key=${encodeURIComponent(trimmed)}`,
      { signal: controller.signal },
    );
    if (response.ok) return { ok: true };
    if (response.status === 401) {
      return {
        ok: false,
        message: "This key is not valid. Check it and try again.",
      };
    }
    return {
      ok: false,
      message: `TMDB returned an error (${response.status}). Try again.`,
    };
  } catch {
    return {
      ok: false,
      message: "No connection. Check your internet and try again.",
    };
  } finally {
    clearTimeout(timer);
  }
}

export const TMDB_API_SETTINGS_URL = "https://www.themoviedb.org/settings/api";

const KEY_STEPS = [
  "Make a free account at themoviedb.org and confirm your email.",
  "Open your account Settings, then click API in the left menu.",
  "Click 'Request an API key' and choose Developer.",
  "Accept the terms. Fill in the short form. Any website URL is fine, and a personal project is fine too.",
  "Copy the key shown as 'API Key' (not the Read Access Token) and paste it below.",
];

interface TmdbKeySlideProps {
  onValidKey: (key: string) => void;
}

// Onboarding slide that asks for the TMDB key and checks it before continuing.
export const TmdbKeySlide: React.FC<TmdbKeySlideProps> = ({ onValidKey }) => {
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<KeyCheckStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setStatus("checking");
    setError(null);
    const result = await checkTmdbKey(value);
    if (result.ok) {
      setStatus("accepted");
      onValidKey(value.trim());
    } else {
      setStatus("rejected");
      setError(result.message);
    }
  };

  return (
    <View className="gap-3">
      <View className="gap-1">
        <Text className="font-semibold">How to get a key</Text>
        {KEY_STEPS.map((step, index) => (
          <Text
            key={step}
            className="text-[15px] leading-[22px] text-muted-foreground"
          >
            {index + 1}. {step}
          </Text>
        ))}
        <Button
          variant="link"
          className="self-start px-0"
          onPress={() => Linking.openURL(TMDB_GUIDE_URL)}
        >
          <Text>Read the guide: how to get a TMDB key</Text>
        </Button>
        <Button
          variant="link"
          className="self-start px-0"
          onPress={() => Linking.openURL(TMDB_API_SETTINGS_URL)}
        >
          <Text>Open themoviedb.org API page</Text>
        </Button>
      </View>
      <Input
        value={value}
        onChangeText={(text) => {
          setValue(text);
          setError(null);
          setStatus("idle");
        }}
        placeholder="TMDB API key"
        autoCapitalize="none"
        autoCorrect={false}
        editable={status !== "checking"}
      />
      {error && (
        // Soft red, the same weight as the rejected button: readable as an
        // error without a loud line of full red under the field.
        <Text className="text-[15px] leading-[22px] text-destructive/80">
          {error}
        </Text>
      )}
      <KeyCheckButton
        status={status}
        idleLabel="Check key"
        onPress={submit}
        disabled={!value.trim()}
      />
    </View>
  );
};
