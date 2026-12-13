import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useGameStore } from '../store/gameStore.ts';
import { getScenario } from '../scenarios/registry.ts';

export function XrayDrawer() {
  const phase = useGameStore((state) => state.phase);
  const report = useGameStore((state) => state.xrayReport);
  const roast = useGameStore((state) => state.xrayRoast);
  const roastSource = useGameStore((state) => state.xraySource);
  const roastStatus = useGameStore((state) => state.xrayStatus);
  const scenarioId = useGameStore((state) => state.scenarioId);
  const nextRound = useGameStore((state) => state.nextRound);
  const scenario = getScenario(scenarioId);

  return (
    <AnimatePresence>
      {phase === 'XRAY' && report && (
        <motion.aside
          className="xray-drawer"
          aria-label="Round X-ray analysis"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', stiffness: 250, damping: 30 }}
        >
          <header className="xray-header">
            <div>
              <p className="hud-eyebrow">ROUND {String(report.roundIndex).padStart(2, '0')} / REVIEW</p>
              <h2>The X-ray.</h2>
            </div>
            <span className="xray-structure">
              {report.payoffStructure === 'ZERO_SUM' ? 'ZERO-SUM' : 'NON-ZERO-SUM'}
            </span>
          </header>

          <div className="xray-content">
            <section className="xray-section payoff-section">
              <div className="xray-section-heading">
                <span>FORMAL PAYOFF</span>
                <span>{scenario.title}</span>
              </div>
              <div className="payoff-table" role="table" aria-label="Round payoffs">
                <div className="payoff-row payoff-head" role="row">
                  <span role="columnheader">SEAT</span>
                  <span role="columnheader">ACTION</span>
                  <span role="columnheader">PAYOFF</span>
                </div>
                <div className="payoff-row" role="row">
                  <span role="cell">YOU</span>
                  <span role="cell">
                    {scenario.actionLabels[report.profile.player] ?? report.profile.player}
                  </span>
                  <strong role="cell">{formatPayoff(report.payoffs.player)}</strong>
                </div>
                <div className="payoff-row" role="row">
                  <span role="cell">RIVAL</span>
                  <span role="cell">
                    {scenario.actionLabels[report.profile.rival] ?? report.profile.rival}
                  </span>
                  <strong role="cell">{formatPayoff(report.payoffs.rival)}</strong>
                </div>
              </div>
            </section>

            <section className="xray-section equilibrium-section">
              <div className="xray-section-heading">
                <span>NASH HIGHLIGHT</span>
                <span className={report.currentProfileIsNash ? 'highlight-positive' : 'highlight-neutral'}>
                  {report.currentProfileIsNash ? 'STABLE' : 'ALTERNATIVES REMAIN'}
                </span>
              </div>
              {report.pureNashEquilibria.length > 0 ? (
                <ul className="equilibrium-list">
                  {report.pureNashEquilibria.map((profile, index) => (
                    <li key={`${profile.player}-${profile.rival}-${index}`}>
                      <span>{scenario.actionLabels[profile.player] ?? profile.player}</span>
                      <span className="equilibrium-divider">vs.</span>
                      <span>{scenario.actionLabels[profile.rival] ?? profile.rival}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="xray-muted">No pure-strategy resting point in this round.</p>
              )}
              <div className="regret-list">
                {(['player', 'rival'] as const).map((seat) => (
                  <div key={seat}>
                    <span>{seat === 'player' ? 'Your regret' : 'Rival regret'}</span>
                    <strong>{formatPayoff(report.regrets[seat])}</strong>
                  </div>
                ))}
              </div>
              <div className="dominant-list">
                <span>DOMINANT OPTIONS</span>
                {(['player', 'rival'] as const).map((seat) => {
                  const actions = report.dominantStrategies[seat] ?? [];
                  return (
                    <p key={seat}>
                      {seat === 'player' ? 'You' : 'Rival'}:{' '}
                      {actions.length > 0
                        ? actions.map((action) => scenario.actionLabels[action] ?? action).join(', ')
                        : 'none'}
                    </p>
                  );
                })}
              </div>
            </section>

            <section className="xray-section trust-section">
              <div className="xray-section-heading">
                <span>RIVAL TRUST</span>
                <strong>{Math.round(report.rivalTrust * 100)}%</strong>
              </div>
              <div
                className="trust-track"
                role="meter"
                aria-label="Rival trust"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(report.rivalTrust * 100)}
              >
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: report.rivalTrust }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                />
              </div>
              <p className="xray-muted">A rolling memory of the choices you made together.</p>
            </section>

            <section className="xray-roast">
              <span>THE RIVAL’S LAST WORD / {roastStatus === 'loading' ? 'CHECKING' : roastSource.toUpperCase()}</span>
              <p>{roast || 'The rival is collecting their thoughts.'}</p>
            </section>
          </div>

          <footer className="xray-footer">
            <span>THE NUMBERS STAY HERE.</span>
            <button className="hud-primary-button" onClick={nextRound}>
              Next round <ArrowRight size={14} />
            </button>
          </footer>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function formatPayoff(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
