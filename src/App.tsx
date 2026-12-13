import { lazy, Suspense, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, ArrowUpRight, Eye, GitBranch, Shield, X } from 'lucide-react';
import { ARCHETYPES } from './engine/archetypes';
import type { CharacterMood, GamePhase } from './engine/types';
import { useGameStore } from './store/gameStore';

const CartoonStage = import.meta.env.DEV
  ? lazy(() =>
      import('./stage/CartoonStage').then((module) => ({ default: module.CartoonStage })),
    )
  : null;
const GameExperience = lazy(() =>
  import('./ui/GameExperience').then((module) => ({ default: module.GameExperience })),
);

const previewMoods: readonly CharacterMood[] = [
  'IDLE',
  'NERVOUS',
  'SMUG',
  'SHOCKED',
  'FURIOUS',
];
const previewPhases: readonly GamePhase[] = ['LOBBY', 'COMMIT', 'REVEAL', 'XRAY'];

interface FlavorResult {
  text: string;
  source: string;
}

export default function App() {
  const [health, setHealth] = useState<'idle' | 'checking' | 'answered' | 'error'>('idle');
  const [source, setSource] = useState('');
  const [stageOpen, setStageOpen] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const [previewMood, setPreviewMood] = useState<CharacterMood>('IDLE');
  const [previewPhase, setPreviewPhase] = useState<GamePhase>('LOBBY');

  useEffect(() => {
    if (!stageOpen && !gameOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [stageOpen, gameOpen]);

  async function checkFlavorApi() {
    setHealth('checking');
    setSource('');
    try {
      const response = await fetch('/api/flavor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType: 'BANTER',
          archetypeId: 'observer',
          mood: 'curious',
          roundSummary: 'A player cooperated while another chose to defect.',
        }),
      });
      if (!response.ok) throw new Error(`Flavor API returned ${response.status}`);
      const result = (await response.json()) as FlavorResult;
      setSource(result.source);
      setHealth('answered');
    } catch {
      setSource('unavailable');
      setHealth('error');
    }
  }

  return (
    <>
    <main className="page-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <aside className="health-check" aria-label="Flavor API health check">
        <button
          className="health-button"
          onClick={checkFlavorApi}
          disabled={health === 'checking'}
          title="Send one test request to the flavor API"
        >
          <Activity size={13} strokeWidth={1.8} />
          <span>{health === 'checking' ? 'Checking…' : 'Test flavor API'}</span>
        </button>
        {health !== 'idle' && (
          <span className={`health-result ${health}`} role="status">
            {health === 'checking' ? 'Waiting for a response' : source}
          </span>
        )}
      </aside>

      <header className="topbar">
        <a className="wordmark" href="#home" aria-label="Quiet Signal home">
          <span className="wordmark-icon"><GitBranch size={16} /></span>
          <span>QUIET SIGNAL</span>
        </a>
        <div className="edition"><span /> FIELD NOTES / 01</div>
      </header>

      <section className="hero" id="home">
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
        >
          <p className="eyebrow"><span>01</span> THE STUDY OF STRATEGY</p>
          <h1>Every move<br />says <em>something.</em></h1>
          <p className="intro">
            A small study in trust, risk, and the stories we tell when the
            other player is watching.
          </p>
          <a
            className="begin-link"
            href="#play"
            onClick={(event) => {
              event.preventDefault();
              useGameStore.getState().beginGame();
              setGameOpen(true);
            }}
          >
            Enter the study <ArrowUpRight size={16} />
          </a>
        </motion.div>

        <motion.div
          className="signal-graphic"
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.15 }}
        >
          <div className="orbit orbit-outer" />
          <div className="orbit orbit-middle" />
          <div className="orbit orbit-inner" />
          <div className="signal-core"><span /></div>
          <span className="signal-label label-north">INTENT</span>
          <span className="signal-label label-east">SIGNAL</span>
          <span className="signal-label label-south">RESPONSE</span>
          <span className="signal-label label-west">TRUST</span>
          <div className="signal-coordinate">37° 46′ N<br />122° 25′ W</div>
        </motion.div>
        <div className="hero-index">OBSERVATION No. 001 <span>—</span> OPEN ENDED</div>
      </section>

      <section className="signals" id="signals">
        <div className="section-heading">
          <p className="eyebrow"><span>02</span> A FIELD GUIDE</p>
          <p className="section-note">Three ways to read the room.</p>
        </div>
        <div className="signal-cards">
          <article className="signal-card">
            <div className="card-top"><span>01 / COOPERATION</span><Shield size={17} /></div>
            <h2>Offer trust.</h2>
            <p>Make the generous move. See if it becomes a precedent or an opportunity.</p>
            <span className="card-index">THE INVITATION</span>
          </article>
          <article className="signal-card">
            <div className="card-top"><span>02 / INFORMATION</span><Eye size={17} /></div>
            <h2>Notice the tell.</h2>
            <p>Patterns are louder than promises. Pay attention to what changes.</p>
            <span className="card-index">THE OBSERVATION</span>
          </article>
          <article className="signal-card">
            <div className="card-top"><span>03 / CONSEQUENCE</span><Activity size={17} /></div>
            <h2>Change the game.</h2>
            <p>Every outcome reshapes the next decision. Nothing happens in isolation.</p>
            <span className="card-index">THE RECKONING</span>
          </article>
        </div>
      </section>

      <footer>
        <span>QUIET SIGNAL — A STUDY IN GAME THEORY</span>
        <span>THINK TWICE. MOVE ONCE.</span>
      </footer>
    </main>
    {gameOpen && (
      <Suspense fallback={<div className="stage-lab-loading">Preparing the study…</div>}>
        <GameExperience onExit={() => setGameOpen(false)} />
      </Suspense>
    )}
    {import.meta.env.DEV && (
      <>
        <button className="stage-lab-launch" onClick={() => setStageOpen(true)}>
          Open 3D stage lab
        </button>
        {stageOpen && CartoonStage && (
          <section className="stage-lab" aria-label="Rival puppet stage preview">
            <Suspense fallback={<div className="stage-lab-loading">Preparing the tiny theater…</div>}>
              <CartoonStage
                phase={previewPhase}
                showDebug
                previewMood={previewMood}
                diegeticSignals={{
                  balanceTilt: 0.64,
                  lootLevel: 0.72,
                  platformShrink: 0.2,
                  payoffReveal: 0.42,
                }}
              />
            </Suspense>
            <div className="stage-lab-shade" />
            <header className="stage-lab-header">
              <div>
                <p>QUIET SIGNAL / STAGE LAB</p>
                <span>{ARCHETYPES.map((archetype) => archetype.name).join('  ·  ')}</span>
              </div>
              <button
                className="stage-lab-close"
                onClick={() => setStageOpen(false)}
                aria-label="Close stage lab"
              >
                <X size={18} />
              </button>
            </header>
            <div className="stage-lab-controls">
              <div className="stage-lab-caption">
                <span>MOOD PREVIEW</span>
                <p>All five rivals animate together. Pick a mood to compare their tells.</p>
              </div>
              <div className="stage-lab-button-groups">
                <div className="stage-lab-button-row" role="group" aria-label="Preview camera phase">
                  <span>CAMERA</span>
                  {previewPhases.map((phase) => (
                    <button
                      key={phase}
                      className={previewPhase === phase ? 'selected' : ''}
                      onClick={() => setPreviewPhase(phase)}
                      aria-pressed={previewPhase === phase}
                    >
                      {phase}
                    </button>
                  ))}
                </div>
                <div className="stage-lab-button-row" role="group" aria-label="Preview rival mood">
                  <span>MOOD</span>
                  {previewMoods.map((mood) => (
                    <button
                      key={mood}
                      className={previewMood === mood ? 'selected' : ''}
                      onClick={() => setPreviewMood(mood)}
                      aria-pressed={previewMood === mood}
                    >
                      {mood}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}
      </>
    )}
    </>
  );
}
