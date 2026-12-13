import type { DiegeticSignals } from '../engine/types.ts';
import {
  classifyPayoffStructure,
  detectDominantStrategies,
  findPureNashEquilibria,
  type NormalFormGame,
} from '../engine/mathKernel.ts';
import type {
  GameScenario,
  PlayerSeat,
  ScenarioAnalysis,
  ScenarioProfile,
  ScenarioPayoffs,
} from './registry.ts';

const players: readonly PlayerSeat[] = ['player', 'rival'];
const actions = {
  player: ['A', 'B'],
  rival: ['A', 'B'],
} as const;
const diegeticSignals: DiegeticSignals = {
  balanceTilt: 0.52,
  lootLevel: 0.15,
  platformShrink: 0.04,
  payoffReveal: 0,
};

const game: NormalFormGame<PlayerSeat, string> = {
  players,
  actions,
  payoffs: (profile) => computePayoffs(profile),
};

function computePayoffs(profile: ScenarioProfile): ScenarioPayoffs {
  if (profile.player === 'A' && profile.rival === 'A') {
    return { player: 2, rival: 2 };
  }
  if (profile.player === 'A' && profile.rival === 'B') {
    return { player: 0, rival: 3 };
  }
  if (profile.player === 'B' && profile.rival === 'A') {
    return { player: 3, rival: 0 };
  }
  return { player: 1, rival: 1 };
}

function analyzeEquilibrium(): ScenarioAnalysis {
  return {
    payoffStructure: classifyPayoffStructure(game),
    dominantStrategies: detectDominantStrategies(game),
    pureNashEquilibria: findPureNashEquilibria(game),
  };
}

const smokeTestScenario: GameScenario = {
  id: 'open-table-smoke-test',
  act: 'ACT_I',
  title: 'Open Table',
  hiddenUntilUnlocked: false,
  players,
  actions,
  actionLabels: { A: 'Option A', B: 'Option B' },
  actionDescriptions: {
    A: 'Keep your current approach.',
    B: 'Try a different approach.',
  },
  rivalArchetypeId: 'rivet',
  computePayoffs,
  analyzeEquilibrium,
  getDiegeticProps: () => diegeticSignals,
  chooseRivalAction: (roundIndex) => (roundIndex % 2 === 0 ? 'A' : 'B'),
  classifyDramaticEvent: (profile, payoffs) => {
    if (profile.player === 'B' && profile.rival === 'A') return 'betrayal';
    if (profile.player !== profile.rival) return 'bluff-catch';
    if (payoffs.player + payoffs.rival >= 4) return 'big-swing';
    return null;
  },
  getRelationshipEvent: (profile) =>
    profile.player === profile.rival ? 'reciprocity' : 'betrayal',
  getRivalMood: (event) => {
    if (event === 'betrayal') return 'FURIOUS';
    if (event === 'bluff-catch') return 'SHOCKED';
    if (event === 'big-swing') return 'SMUG';
    return 'IDLE';
  },
  getRevealCopy: (event) => {
    if (event === 'betrayal') return 'That choice broke the pattern between you.';
    if (event === 'bluff-catch') return 'A mismatch made the room feel less certain.';
    if (event === 'big-swing') return 'The room shifted around the move.';
    return 'The round passed with both sides holding their position.';
  },
  getRoundSummary: (profile, payoffs) =>
    `Player chose ${profile.player}; rival chose ${profile.rival}. Result: ${payoffs.player} to ${payoffs.rival}.`,
};

export default smokeTestScenario;
