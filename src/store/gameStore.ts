import { create } from 'zustand';
import {
  RollingReputationMemory,
} from '../engine/archetypes.ts';
import { fallbackLine, type OfflineDialogueEvent } from '../engine/fallbackLines.ts';
import {
  calculateRegret,
  classifyPayoffStructure,
  detectDominantStrategies,
  evaluateProfile,
  findPureNashEquilibria,
  type NormalFormGame,
  type PayoffStructure,
} from '../engine/mathKernel.ts';
import type {
  ActId,
  CharacterMood,
  DiegeticSignals,
  GamePhase,
} from '../engine/types.ts';
import {
  flavorEventFor,
  getPlayableScenarios,
  getScenario,
  type DramaticEvent,
  type GameScenario,
  type PlayerSeat,
  type ScenarioPayoffs,
  type ScenarioProfile,
} from '../scenarios/registry.ts';

export const COMMIT_DURATION_MS = 18_000;

export interface XrayReport {
  readonly roundIndex: number;
  readonly profile: ScenarioProfile;
  readonly payoffs: ScenarioPayoffs;
  readonly payoffStructure: PayoffStructure;
  readonly dominantStrategies: Readonly<Partial<Record<PlayerSeat, readonly string[]>>>;
  readonly pureNashEquilibria: readonly ScenarioProfile[];
  readonly regrets: Readonly<Record<PlayerSeat, number>>;
  readonly currentProfileIsNash: boolean;
  readonly rivalTrust: number;
}

export type FlavorStatus = 'idle' | 'loading' | 'answered' | 'fallback';

interface GameStore {
  phase: GamePhase;
  selectedAct: ActId;
  unlockedActs: readonly ActId[];
  scenarioId: string;
  roundIndex: number;
  sessionId: number;
  committedAction: string | null;
  profile: ScenarioProfile | null;
  payoffs: ScenarioPayoffs | null;
  dramaticEvent: DramaticEvent | null;
  rivalMood: CharacterMood;
  revealCopy: string;
  roundSummary: string;
  commitDeadline: number | null;
  commitTimeLeftMs: number;
  diegeticSignals: DiegeticSignals;
  rivalTrust: number;
  dramaticFlavorRequested: boolean;
  xrayFlavorRequested: boolean;
  dramaLine: string;
  dramaSource: string;
  dramaStatus: FlavorStatus;
  xrayRoast: string;
  xraySource: string;
  xrayStatus: FlavorStatus;
  xrayReport: XrayReport | null;
  beginGame(): void;
  enterSetup(): void;
  selectAct(act: ActId): void;
  selectScenario(id: string): void;
  startRound(): void;
  submitAction(action: string): void;
  tickCommit(now?: number): void;
  advanceToBanter(): void;
  openXray(): void;
  nextRound(): void;
}

const initialScenario = getPlayableScenarios('ACT_I')[0];
if (!initialScenario) throw new Error('The game requires an unlocked Act I scenario');

const reputationMemory = new RollingReputationMemory(8);
const initialSignals = initialScenario.getDiegeticProps();
const defaultRoundSummary = 'The round has not started yet.';

export const useGameStore = create<GameStore>((set, get) => {
  const requestFlavor = (
    channel: 'drama' | 'xray',
    eventType: OfflineDialogueEvent,
    scenario: GameScenario,
    summary: string,
    roundIndex: number,
  ) => {
    const current = get();
    const alreadyRequested = channel === 'drama'
      ? current.dramaticFlavorRequested
      : current.xrayFlavorRequested;
    if (alreadyRequested) return;

    const sessionId = current.sessionId;
    const localLine = fallbackLine({
      eventType,
      archetypeId: scenario.rivalArchetypeId,
      mood: current.rivalMood,
      roundSummary: summary,
    });

    if (channel === 'drama') {
      set({
        dramaticFlavorRequested: true,
        dramaLine: localLine,
        dramaSource: 'fallback',
        dramaStatus: 'loading',
      });
    } else {
      set({
        xrayFlavorRequested: true,
        xrayRoast: localLine,
        xraySource: 'fallback',
        xrayStatus: 'loading',
      });
    }

    void (async () => {
      try {
        const response = await fetch('/api/flavor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventType,
            archetypeId: scenario.rivalArchetypeId,
            mood: current.rivalMood,
            roundSummary: summary,
          }),
        });
        if (!response.ok) throw new Error(`Flavor API returned ${response.status}`);
        const result: unknown = await response.json();
        if (!isFlavorResult(result)) throw new Error('Flavor API returned an invalid response');

        const latest = get();
        if (latest.sessionId !== sessionId || latest.roundIndex !== roundIndex) return;
        if (channel === 'drama') {
          set({ dramaLine: result.text, dramaSource: result.source, dramaStatus: 'answered' });
        } else {
          set({ xrayRoast: result.text, xraySource: result.source, xrayStatus: 'answered' });
        }
      } catch {
        const latest = get();
        if (latest.sessionId !== sessionId || latest.roundIndex !== roundIndex) return;
        if (channel === 'drama') {
          set({ dramaSource: 'fallback', dramaStatus: 'fallback' });
        } else {
          set({ xraySource: 'fallback', xrayStatus: 'fallback' });
        }
      }
    })();
  };

  const makeCommitState = (
    scenarioId: string,
    roundIndex: number,
    rivalTrust: number,
  ) => ({
    phase: 'COMMIT' as const,
    roundIndex,
    committedAction: null,
    profile: null,
    payoffs: null,
    dramaticEvent: null,
    rivalMood: 'IDLE' as const,
    revealCopy: '',
    roundSummary: defaultRoundSummary,
    commitDeadline: Date.now() + COMMIT_DURATION_MS,
    commitTimeLeftMs: COMMIT_DURATION_MS,
    diegeticSignals: getScenario(scenarioId).getDiegeticProps(),
    rivalTrust,
    dramaticFlavorRequested: false,
    xrayFlavorRequested: false,
    dramaLine: '',
    dramaSource: 'fallback',
    dramaStatus: 'idle' as const,
    xrayRoast: '',
    xraySource: 'fallback',
    xrayStatus: 'idle' as const,
    xrayReport: null,
  });

  return {
    phase: 'LOBBY',
    selectedAct: 'ACT_I',
    unlockedActs: ['ACT_I'],
    scenarioId: initialScenario.id,
    roundIndex: 1,
    sessionId: 0,
    committedAction: null,
    profile: null,
    payoffs: null,
    dramaticEvent: null,
    rivalMood: 'IDLE',
    revealCopy: '',
    roundSummary: defaultRoundSummary,
    commitDeadline: null,
    commitTimeLeftMs: 0,
    diegeticSignals: initialSignals,
    rivalTrust: 0.5,
    dramaticFlavorRequested: false,
    xrayFlavorRequested: false,
    dramaLine: '',
    dramaSource: 'fallback',
    dramaStatus: 'idle',
    xrayRoast: '',
    xraySource: 'fallback',
    xrayStatus: 'idle',
    xrayReport: null,

    beginGame: () => {
      reputationMemory.clear();
      const current = get();
      set({
        selectedAct: 'ACT_I',
        unlockedActs: ['ACT_I'],
        scenarioId: initialScenario.id,
        sessionId: current.sessionId + 1,
        ...makeCommitState(initialScenario.id, 1, 0.5),
        phase: 'LOBBY',
        commitDeadline: null,
        commitTimeLeftMs: 0,
      });
    },

    enterSetup: () => {
      if (get().phase !== 'LOBBY') return;
      set({ phase: 'SETUP' });
    },

    selectAct: (act) => {
      const current = get();
      if (current.phase !== 'SETUP' || !current.unlockedActs.includes(act)) return;
      const firstScenario = getPlayableScenarios(act)[0];
      set({
        selectedAct: act,
        scenarioId: firstScenario?.id ?? current.scenarioId,
      });
    },

    selectScenario: (id) => {
      const current = get();
      if (current.phase !== 'SETUP') return;
      const scenario = getScenario(id);
      if (scenario.act !== current.selectedAct || scenario.hiddenUntilUnlocked) return;
      set({ scenarioId: scenario.id });
    },

    startRound: () => {
      const current = get();
      if (current.phase !== 'SETUP') return;
      getScenario(current.scenarioId);
      set(makeCommitState(current.scenarioId, current.roundIndex, current.rivalTrust));
    },

    submitAction: (action) => {
      const current = get();
      if (current.phase !== 'COMMIT') return;
      const scenario = getScenario(current.scenarioId);
      if (!scenario.actions.player.includes(action)) {
        throw new Error(`Unknown action "${action}" for the player`);
      }

      const rivalAction = scenario.chooseRivalAction(current.roundIndex, action);
      if (!scenario.actions.rival.includes(rivalAction)) {
        throw new Error(`Scenario "${scenario.id}" selected an unknown rival action`);
      }
      const profile: ScenarioProfile = { player: action, rival: rivalAction };
      const game = createKernelGame(scenario);
      const payoffs = evaluateProfile(game, profile);
      const dramaticEvent = scenario.classifyDramaticEvent(profile, payoffs);
      const rivalMood = scenario.getRivalMood(dramaticEvent);
      const roundSummary = scenario.getRoundSummary(profile, payoffs);
      const relationshipEvent = scenario.getRelationshipEvent(profile);
      reputationMemory.record(scenario.rivalArchetypeId, current.roundIndex, relationshipEvent);
      const reputation = reputationMemory.summarize(scenario.rivalArchetypeId, current.roundIndex);
      const rivalTrust = clamp01(0.5 + reputation.netTrust / (2 * reputationMemory.windowSize));
      const baseSignals = scenario.getDiegeticProps();
      const diegeticSignals: DiegeticSignals = {
        balanceTilt: payoffs.player === payoffs.rival
          ? baseSignals.balanceTilt
          : payoffs.player > payoffs.rival ? 0.72 : 0.28,
        lootLevel: clamp01(baseSignals.lootLevel + Math.max(0, payoffs.player + payoffs.rival) / 10),
        platformShrink: clamp01(baseSignals.platformShrink + Math.min(current.roundIndex, 8) * 0.035),
        payoffReveal: 0.65,
      };

      set({
        phase: 'REVEAL',
        committedAction: action,
        profile,
        payoffs,
        dramaticEvent,
        rivalMood,
        revealCopy: scenario.getRevealCopy(dramaticEvent),
        roundSummary,
        commitDeadline: null,
        commitTimeLeftMs: 0,
        diegeticSignals,
        rivalTrust,
        dramaLine: fallbackLine({
          eventType: dramaticEvent ? flavorEventFor(dramaticEvent) : 'BANTER',
          archetypeId: scenario.rivalArchetypeId,
          mood: rivalMood,
          roundSummary,
        }),
        dramaSource: 'fallback',
        dramaStatus: dramaticEvent ? 'loading' : 'fallback',
        xrayReport: null,
      });

      if (dramaticEvent) {
        requestFlavor(
          'drama',
          flavorEventFor(dramaticEvent),
          scenario,
          roundSummary,
          current.roundIndex,
        );
      }
    },

    tickCommit: (now = Date.now()) => {
      const current = get();
      if (current.phase !== 'COMMIT' || current.commitDeadline === null) return;
      const remaining = Math.max(0, current.commitDeadline - now);
      if (remaining === 0) {
        const scenario = getScenario(current.scenarioId);
        const defaultAction = scenario.actions.player[0];
        if (defaultAction === undefined) throw new Error('Scenario has no player actions');
        get().submitAction(defaultAction);
        return;
      }
      if (Math.ceil(remaining / 100) !== Math.ceil(current.commitTimeLeftMs / 100)) {
        set({ commitTimeLeftMs: remaining });
      }
    },

    advanceToBanter: () => {
      if (get().phase !== 'REVEAL') return;
      set({ phase: 'BANTER' });
    },

    openXray: () => {
      const current = get();
      if (current.phase !== 'BANTER' || !current.profile) return;
      const scenario = getScenario(current.scenarioId);
      const game = createKernelGame(scenario);
      const profile = current.profile;
      const payoffs = evaluateProfile(game, profile);
      const payoffStructure = classifyPayoffStructure(game);
      const dominantStrategies = detectDominantStrategies(game);
      const pureNashEquilibria = findPureNashEquilibria(game);
      const regrets = calculateRegret(game, profile);
      const currentProfileIsNash = pureNashEquilibria.some(
        (equilibrium) =>
          equilibrium.player === profile.player && equilibrium.rival === profile.rival,
      );
      const xrayReport: XrayReport = {
        roundIndex: current.roundIndex,
        profile,
        payoffs,
        payoffStructure,
        dominantStrategies,
        pureNashEquilibria,
        regrets,
        currentProfileIsNash,
        rivalTrust: current.rivalTrust,
      };

      set({
        phase: 'XRAY',
        xrayReport,
        diegeticSignals: { ...current.diegeticSignals, payoffReveal: 1 },
      });
      requestFlavor(
        'xray',
        'XRAY_DEBRIEF',
        scenario,
        current.roundSummary,
        current.roundIndex,
      );
    },

    nextRound: () => {
      const current = get();
      if (current.phase !== 'XRAY') return;
      set(makeCommitState(current.scenarioId, current.roundIndex + 1, current.rivalTrust));
    },
  };
});

function createKernelGame(scenario: GameScenario): NormalFormGame<PlayerSeat, string> {
  return {
    players: scenario.players,
    actions: scenario.actions,
    payoffs: (profile) => scenario.computePayoffs(profile),
  };
}

function isFlavorResult(value: unknown): value is { text: string; source: string } {
  if (!value || typeof value !== 'object') return false;
  const result = value as Record<string, unknown>;
  return typeof result.text === 'string' && typeof result.source === 'string';
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}
