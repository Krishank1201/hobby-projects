import { motion } from 'framer-motion';
import { getScenario } from '../scenarios/registry.ts';
import { CartoonStage } from '../stage/CartoonStage.tsx';
import { useGameStore } from '../store/gameStore.ts';
import { HudOverlay } from './HudOverlay.tsx';
import { XrayDrawer } from './XrayDrawer.tsx';

interface GameExperienceProps {
  onExit: () => void;
}

export function GameExperience({ onExit }: GameExperienceProps) {
  const phase = useGameStore((state) => state.phase);
  const scenarioId = useGameStore((state) => state.scenarioId);
  const rivalMood = useGameStore((state) => state.rivalMood);
  const diegeticSignals = useGameStore((state) => state.diegeticSignals);
  const dramaticEvent = useGameStore((state) => state.dramaticEvent);
  const scenario = getScenario(scenarioId);
  const isBigSwingReveal = phase === 'REVEAL' && dramaticEvent === 'big-swing';

  return (
    <motion.div
      className="game-experience"
      initial={{ opacity: 0 }}
      animate={{
        opacity: 1,
        x: isBigSwingReveal ? [0, -3, 3, -2, 2, 0] : 0,
        y: isBigSwingReveal ? [0, 1, -1, 1, 0] : 0,
      }}
      exit={{ opacity: 0 }}
      transition={isBigSwingReveal
        ? { opacity: { duration: 0.2 }, x: { duration: 0.38 }, y: { duration: 0.38 } }
        : { duration: 0.22 }}
    >
      <CartoonStage
        phase={phase}
        activeArchetypeId={scenario.rivalArchetypeId}
        activeMood={rivalMood}
        diegeticSignals={diegeticSignals}
      />
      <div className="game-experience-vignette" />
      <HudOverlay onExit={onExit} />
      <XrayDrawer />
    </motion.div>
  );
}
