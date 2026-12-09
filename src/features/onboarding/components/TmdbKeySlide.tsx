import type React from "react";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { TMDB_API_BASE_URL } from "@/lib/constants";

export type KeyCheck = { ok: true } | { ok: false; message: string };

// Sends one real request to TMDB to test the key.
export async function checkTmdbKey(key: string): Promise<KeyCheck> {
  const trimmed = key.trim();
  if (!trimmed) return { ok: false, message: "Enter your TMDB API key." };
  try {
    const response = await fetch(
      `${TMDB_API_BASE_URL}/configuration?api_key=${encodeURIComponent(trimmed)}`,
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
  }
}

interface TmdbKeySlideProps {
  onValidKey: (key: string) => void;
}

// Onboarding slide that asks for the TMDB key and checks it before continuing.
export const TmdbKeySlide: React.FC<TmdbKeySlideProps> = ({ onValidKey }) => {
  const [value, setValue] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setChecking(true);
    setError(null);
    const result = await checkTmdbKey(value);
    setChecking(false);
    if (result.ok) {
      onValidKey(value.trim());
    } else {
      setError(result.message);
    }
  };

  return (
    <View className="gap-3">
      <Input
        value={value}
        onChangeText={(text) => {
          setValue(text);
          setError(null);
        }}
        placeholder="TMDB API key"
        autoCapitalize="none"
        autoCorrect={false}
        editable={!checking}
      />
      {error && <Text className="text-sm text-destructive">{error}</Text>}
      {checking ? (
        <View className="flex-row items-center gap-2">
          <ActivityIndicator />
          <Text className="text-sm text-muted-foreground">Checking key…</Text>
        </View>
      ) : (
        <Button variant="outline" onPress={submit} disabled={!value.trim()}>
          <Text>Check key</Text>
        </Button>
      )}
    </View>
  );
};
