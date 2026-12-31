import { PlayerScene } from "@/features/player/components/PlayerScene";
import { usePlayerCore } from "@/features/player/hooks/use-player-core";
import { usePlayerEngines } from "@/features/player/hooks/use-player-engines";
import { usePlayerInteractions } from "@/features/player/hooks/use-player-interactions";
import { usePlayerMoments } from "@/features/player/hooks/use-player-moments";
import { usePlayerPresentation } from "@/features/player/hooks/use-player-presentation";

const PlayerDetailScreen = () => {
  const core = usePlayerCore();
  const engines = usePlayerEngines(core);
  const presentation = usePlayerPresentation({ core, engines });
  const interactions = usePlayerInteractions({ core, engines });
  const moments = usePlayerMoments({ core, presentation, interactions });

  return (
    <PlayerScene
      core={core}
      engines={engines}
      presentation={presentation}
      interactions={interactions}
      moments={moments}
    />
  );
};

export default PlayerDetailScreen;
