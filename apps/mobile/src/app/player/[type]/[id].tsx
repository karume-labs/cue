import { PlayerScene } from "@/features/player/components/PlayerScene";
import { usePlayerClips } from "@/features/player/hooks/use-player-clips";
import { usePlayerCore } from "@/features/player/hooks/use-player-core";
import { usePlayerEngines } from "@/features/player/hooks/use-player-engines";
import { usePlayerInteractions } from "@/features/player/hooks/use-player-interactions";
import { usePlayerPresentation } from "@/features/player/hooks/use-player-presentation";

const PlayerDetailScreen = () => {
  const core = usePlayerCore();
  const engines = usePlayerEngines(core);
  const presentation = usePlayerPresentation({ core, engines });
  const interactions = usePlayerInteractions({ core, engines });
  const clips = usePlayerClips({ core, presentation, interactions });

  return (
    <PlayerScene
      core={core}
      engines={engines}
      presentation={presentation}
      interactions={interactions}
      clips={clips}
    />
  );
};

export default PlayerDetailScreen;
