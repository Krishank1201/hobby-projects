import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, LockKeyhole, X } from 'lucide-react';
import type { ActId, GamePhase } from '../engine/types.ts';
import {
  getPlayableScenarios,
  scenarioRegistry,
} from '../scenarios/registry.ts';
import {
  COMMIT_DURATION_MS,
  useGameStore,
} from '../store/gameStore.ts';

interface HudOverlayProps {
  onExit: () => void;
}

const dossiers: readonly { act: ActId; codename: string }[] = [
  { act: 'ACT_I', codename: 'OPEN TABLE' },
  { act: 'ACT_II', codename: 'THE TURNSTILE' },
  { act: 'ACT_III', codename: 'LAST LIGHT' },
];

export function HudOverlay({ onExit }: HudOverlayProps) {
  const phase = useGameStore((state) => state.phase);
  const roundIndex = useGameStore((state) => state.roundIndex);
  const selectedAct = useGameStore((state) => state.selectedAct);
  const unlockedActs = useGameStore((state) => state.unlockedActs);
  const scenarioId = useGameStore((state) => state.scenarioId);
  const revealCopy = useGameStore((state) => state.revealCopy);
  const commitTimeLeftMs = useGameStore((state) => state.commitTimeLeftMs);
  const dramaLine = useGameStore((state) => state.dramaLine);
  const dramaSource = useGameStore((state) => state.dramaSource);
  const dramaStatus = useGameStore((state) => state.dramaStatus);
  const enterSetup = useGameStore((state) => state.enterSetup);
  const selectAct = useGameStore((state) => state.selectAct);
  const selectScenario = useGameStore((state) => state.selectScenario);
  const startRound = useGameStore((state) => state.startRound);
  const submitAction = useGameStore((state) => state.submitAction);
  const advanceToBanter = useGameStore((state) => state.advanceToBanter);
  const openXray = useGameStore((state) => state.openXray);
  const scenario = scenarioRegistry.find((item) => item.id === scenarioId);
  const availableScenarios = getPlayableScenarios(selectedAct);

  useEffect(() => {
    if (phase !== 'COMMIT') return;
    const timer = window.setInterval(() => {
      useGameStore.getState().tickCommit();
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase]);

  const secondsLeft = Math.ceil(commitTimeLeftMs / 1000);
  const fuseProgress = Math.max(0, Math.min(1, commitTimeLeftMs / COMMIT_DURATION_MS));

  return (
    <div className="hud-overlay">
      <header className="game-hud-top">
        <div className="game-hud-mark">
          <span className="hud-live-dot" />
          QUIET SIGNAL <span>/</span> ROUND {String(roundIndex).padStart(2, '0')}
        </div>
        <div className="game-hud-phase">{phaseLabel(phase)}</div>
        <button className="game-exit-button" onClick={onExit} aria-label="Exit session">
          <X size={17} />
        </button>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {phase !== 'XRAY' && (
          <motion.section
            className={`game-phase-panel panel-${phase.toLowerCase()}`}
            key={phase}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            {phase === 'LOBBY' && (
              <div className="lobby-card">
                <p className="hud-eyebrow">A PRIVATE STUDY IN STRATEGY</p>
                <h2>One move at a time.</h2>
                <p>Choose your approach. The other side is already paying attention.</p>
                <motion.button
                  className="hud-primary-button"
                  onClick={enterSetup}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Open the dossiers <ArrowRight size={15} />
                </motion.button>
              </div>
            )}

            {phase === 'SETUP' && (
              <div className="setup-card">
                <div>
                  <p className="hud-eyebrow">SELECT AN ACT</p>
                  <h2>Pick a dossier.</h2>
                </div>
                <div className="dossier-grid">
                  {dossiers.map(({ act, codename }) => {
                    const unlocked = unlockedActs.includes(act);
                    const actScenarios = unlocked ? getPlayableScenarios(act) : [];
                    const selectedScenario = actScenarios.find((item) => item.id === scenarioId);
                    return (
                      <button
                        key={act}
                        className={`dossier-card ${selectedAct === act ? 'selected' : ''} ${unlocked ? 'unlocked' : 'locked'}`}
                        disabled={!unlocked}
                        onClick={() => selectAct(act)}
                      >
                        <span className="dossier-act">{act.replace('_', ' ')}</span>
                        {unlocked ? (
                          <>
                            <span className="dossier-symbol">01</span>
                            <strong>{selectedScenario?.title ?? codename}</strong>
                            <span className="dossier-status">UNSEALED</span>
                          </>
                        ) : (
                          <>
                            <span className="dossier-silhouette" aria-hidden="true" />
                            <strong>{codename}</strong>
                            <span className="dossier-status"><LockKeyhole size={10} /> LOCKED</span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
                {availableScenarios.length > 1 && (
                  <div className="scenario-picks" aria-label="Available scenarios">
                    {availableScenarios.map((item) => (
                      <button
                        key={item.id}
                        className={scenarioId === item.id ? 'selected' : ''}
                        onClick={() => selectScenario(item.id)}
                      >
                        {item.title}
                      </button>
                    ))}
                  </div>
                )}
                <motion.button
                  className="hud-primary-button"
                  onClick={startRound}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={!scenario}
                >
                  Lock in and play <ArrowRight size={15} />
                </motion.button>
              </div>
            )}

            {phase === 'COMMIT' && scenario && (
              <div className="commit-card">
                <p className="hud-eyebrow">COMMIT YOUR MOVE</p>
                <h2>Choose before the fuse burns out.</h2>
                <div
                  className="fuse-track"
                  role="progressbar"
                  aria-label="Commit time remaining"
                  aria-valuemin={0}
                  aria-valuemax={COMMIT_DURATION_MS}
                  aria-valuenow={commitTimeLeftMs}
                >
                  <motion.div
                    className="fuse-progress"
                    animate={{ scaleX: fuseProgress }}
                    transition={{ duration: 0.12, ease: 'linear' }}
                  />
                  <motion.span
                    className="fuse-ember"
                    animate={{ x: [0, 10, 23], opacity: [1, 0.8, 0] }}
                    transition={{ duration: 0.7, repeat: Infinity, ease: 'easeOut' }}
                  />
                  <span className="fuse-time">{secondsLeft}s</span>
                </div>
                <div className="action-card-grid">
                  {scenario.actions.player.map((action) => (
                    <motion.button
                      key={action}
                      className="action-card"
                      onClick={() => submitAction(action)}
                      whileHover={{ y: -5, scale: 1.025 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    >
                      <span className="action-index">YOUR MOVE</span>
                      <strong>{scenario.actionLabels[action] ?? action}</strong>
                      <span>{scenario.actionDescriptions[action] ?? 'Make your choice.'}</span>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {phase === 'REVEAL' && (
              <div className="reveal-card">
                <p className="hud-eyebrow">THE ROOM RESPONDS</p>
                <h2>{revealCopy}</h2>
                <motion.button
                  className="hud-primary-button"
                  onClick={advanceToBanter}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Hear them out <ArrowRight size={15} />
                </motion.button>
              </div>
            )}

            {phase === 'BANTER' && (
              <>
                <motion.div
                  className="speech-bubble"
                  initial={{ opacity: 0, scale: 0.86, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 290, damping: 22 }}
                >
                  <span className="speech-label">RIVAL / {dramaStatus === 'loading' ? 'THINKING' : dramaSource.toUpperCase()}</span>
                  <p>{dramaLine}</p>
                </motion.div>
                <motion.button
                  className="hud-primary-button banter-continue"
                  onClick={openXray}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Open the X-ray <ArrowRight size={15} />
                </motion.button>
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}

function phaseLabel(phase: GamePhase): string {
  if (phase === 'XRAY') return 'AFTER THE ROUND';
  return phase;
}
