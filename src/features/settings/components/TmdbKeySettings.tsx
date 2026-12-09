import { KeyRound } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { checkTmdbKey } from "@/features/onboarding/components/TmdbKeySlide";
import { loadTmdbKey, saveTmdbKey } from "@/services/TmdbKeyStore";
import { preloadCuratedPicks } from "@/services/tmdb/curatedPreload";

// Settings row to view and replace the TMDB key. A new key is saved only
// after one real TMDB request accepts it.
const TmdbKeySettings: React.FC = () => {
  const [editing, setEditing] = useState(false);
  const [hasKey, setHasKey] = useState(false);
  const [value, setValue] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadTmdbKey().then((key) => setHasKey(!!key));
  }, []);

  const submit = async () => {
    setChecking(true);
    setError(null);
    setSaved(false);
    const result = await checkTmdbKey(value);
    setChecking(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    await saveTmdbKey(value.trim());
    // J6: a valid key is the trigger to fill the curated cache.
    void preloadCuratedPicks("key saved");
    setHasKey(true);
    setSaved(true);
    setValue("");
    setEditing(false);
  };

  return (
    <View className="p-5 gap-3">
      <TouchableOpacity
        onPress={() => setEditing((prev) => !prev)}
        activeOpacity={0.7}
        className="flex-row items-center justify-between"
      >
        <View className="flex-row items-center gap-4">
          <View className="size-10 rounded-xl bg-primary/10 items-center justify-center">
            <Icon as={KeyRound} className="text-primary" size={20} />
          </View>
          <View>
            <Text className="text-base font-semibold text-foreground">
              TMDB API Key
            </Text>
            <Text className="text-xs text-muted-foreground">
              {hasKey ? "Key saved on this device" : "No key saved"}
              {saved ? " · Key updated" : ""}
            </Text>
          </View>
        </View>
        <Text className="text-sm font-semibold text-primary">
          {editing ? "Cancel" : "Change"}
        </Text>
      </TouchableOpacity>

      {editing && (
        <View className="gap-3 ml-14">
          <Input
            value={value}
            onChangeText={(text) => {
              setValue(text);
              setError(null);
            }}
            placeholder="New TMDB API key"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!checking}
          />
          {error && <Text className="text-sm text-destructive">{error}</Text>}
          {checking ? (
            <View className="flex-row items-center gap-2">
              <ActivityIndicator />
              <Text className="text-sm text-muted-foreground">
                Checking key…
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              onPress={submit}
              disabled={!value.trim()}
              activeOpacity={0.7}
              className="rounded-xl border border-border/60 bg-muted/50 py-3 items-center"
            >
              <Text className="text-sm font-bold text-foreground">
                Check and save
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

export default TmdbKeySettings;
