import type { CharacterMood } from './types.ts';

export type ArchetypeId =
  | 'rivet'
  | 'marbles'
  | 'zip'
  | 'pogo'
  | 'puddle';

export type RivalEvent =
  | 'betrayed'
  | 'reciprocated'
  | 'outplayed'
  | 'caughtBluff'
  | 'won'
  | 'settled';

export type ReputationEvent = 'betrayal' | 'reciprocity';

export interface BehavioralWeights {
  readonly greed: number;
  readonly grudgeDecay: number;
  readonly bluffRate: number;
  readonly riskAversion: number;
  readonly forgiveness: number;
  readonly noise: number;
}

export interface CharacterPalette {
  readonly primary: string;
  readonly secondary: string;
  readonly accent: string;
  readonly ink: string;
}

export type MoodTransitionRules = Readonly<
  Partial<Record<CharacterMood, Partial<Record<RivalEvent, CharacterMood>>>>
>;

export interface RivalArchetype {
  readonly id: ArchetypeId;
  readonly name: string;
  readonly behavioralWeights: BehavioralWeights;
  readonly palette: CharacterPalette;
  readonly silhouetteProps: readonly string[];
  readonly moodTransitions: MoodTransitionRules;
}

export interface RoundReputation {
  readonly betrayals: number;
  readonly reciprocities: number;
}

export interface ReputationSummary extends RoundReputation {
  readonly archetypeId: ArchetypeId;
  readonly fromRoundIndex: number;
  readonly throughRoundIndex: number;
  readonly netTrust: number;
  readonly recordedRounds: number;
}

export const ARCHETYPES: readonly RivalArchetype[] = [
  {
    id: 'rivet',
    name: 'Rivet the Raccoon',
    behavioralWeights: {
      greed: 0.88,
      grudgeDecay: 0.22,
      bluffRate: 0.61,
      riskAversion: 0.18,
      forgiveness: 0.24,
      noise: 0.34,
    },
    palette: { primary: '#df774c', secondary: '#393d50', accent: '#f4c55a', ink: '#211e2a' },
    silhouetteProps: ['striped tail', 'patched vest', 'bottle-cap badge'],
    moodTransitions: {
      IDLE: { betrayed: 'FURIOUS', reciprocated: 'SMUG', outplayed: 'SHOCKED', won: 'SMUG', settled: 'IDLE' },
      NERVOUS: { betrayed: 'FURIOUS', reciprocated: 'IDLE', caughtBluff: 'SHOCKED', settled: 'SMUG' },
      SMUG: { betrayed: 'FURIOUS', outplayed: 'SHOCKED', caughtBluff: 'FURIOUS', settled: 'IDLE' },
      SHOCKED: { reciprocated: 'SMUG', won: 'SMUG', settled: 'NERVOUS' },
      FURIOUS: { reciprocated: 'NERVOUS', settled: 'IDLE', won: 'SMUG' },
    },
  },
  {
    id: 'marbles',
    name: 'Marbles the Tortoise',
    behavioralWeights: {
      greed: 0.31,
      grudgeDecay: 0.71,
      bluffRate: 0.12,
      riskAversion: 0.91,
      forgiveness: 0.67,
      noise: 0.08,
    },
    palette: { primary: '#78a99b', secondary: '#345a58', accent: '#e5d28a', ink: '#192c32' },
    silhouetteProps: ['round shell', 'tiny spectacles', 'pressed fern'],
    moodTransitions: {
      IDLE: { betrayed: 'NERVOUS', reciprocated: 'IDLE', outplayed: 'NERVOUS', won: 'SMUG', settled: 'IDLE' },
      NERVOUS: { betrayed: 'SHOCKED', reciprocated: 'IDLE', caughtBluff: 'IDLE', settled: 'IDLE' },
      SMUG: { betrayed: 'NERVOUS', outplayed: 'IDLE', caughtBluff: 'NERVOUS', settled: 'IDLE' },
      SHOCKED: { reciprocated: 'IDLE', won: 'SMUG', settled: 'NERVOUS' },
      FURIOUS: { reciprocated: 'IDLE', settled: 'NERVOUS', won: 'SMUG' },
    },
  },
  {
    id: 'zip',
    name: 'Zip the Magpie',
    behavioralWeights: {
      greed: 0.69,
      grudgeDecay: 0.49,
      bluffRate: 0.93,
      riskAversion: 0.26,
      forgiveness: 0.38,
      noise: 0.89,
    },
    palette: { primary: '#7185d5', secondary: '#34385d', accent: '#f08cbd', ink: '#1e2039' },
    silhouetteProps: ['feather crest', 'shiny spoon', 'oversized scarf'],
    moodTransitions: {
      IDLE: { betrayed: 'SHOCKED', reciprocated: 'SMUG', outplayed: 'FURIOUS', won: 'SMUG', settled: 'NERVOUS' },
      NERVOUS: { betrayed: 'FURIOUS', reciprocated: 'SMUG', caughtBluff: 'SHOCKED', settled: 'IDLE' },
      SMUG: { betrayed: 'SHOCKED', outplayed: 'FURIOUS', caughtBluff: 'FURIOUS', settled: 'SMUG' },
      SHOCKED: { reciprocated: 'SMUG', won: 'SMUG', settled: 'NERVOUS' },
      FURIOUS: { reciprocated: 'SHOCKED', settled: 'SMUG', won: 'SMUG' },
    },
  },
  {
    id: 'pogo',
    name: 'Pogo the Axolotl',
    behavioralWeights: {
      greed: 0.54,
      grudgeDecay: 0.34,
      bluffRate: 0.44,
      riskAversion: 0.43,
      forgiveness: 0.31,
      noise: 0.72,
    },
    palette: { primary: '#d887a8', secondary: '#743f74', accent: '#8de0d1', ink: '#38233f' },
    silhouetteProps: ['frilly gills', 'springy boots', 'bubble wand'],
    moodTransitions: {
      IDLE: { betrayed: 'FURIOUS', reciprocated: 'SHOCKED', outplayed: 'SHOCKED', won: 'SMUG', settled: 'IDLE' },
      NERVOUS: { betrayed: 'FURIOUS', reciprocated: 'SMUG', caughtBluff: 'SHOCKED', settled: 'IDLE' },
      SMUG: { betrayed: 'FURIOUS', outplayed: 'SHOCKED', caughtBluff: 'SHOCKED', settled: 'IDLE' },
      SHOCKED: { reciprocated: 'SMUG', won: 'SMUG', settled: 'NERVOUS' },
      FURIOUS: { reciprocated: 'SHOCKED', settled: 'IDLE', won: 'SMUG' },
    },
  },
  {
    id: 'puddle',
    name: 'Puddle the Capybara',
    behavioralWeights: {
      greed: 0.19,
      grudgeDecay: 0.83,
      bluffRate: 0.07,
      riskAversion: 0.62,
      forgiveness: 0.96,
      noise: 0.16,
    },
    palette: { primary: '#c4a26f', secondary: '#596c58', accent: '#b5d77f', ink: '#343d35' },
    silhouetteProps: ['lily-pad hat', 'tea thermos', 'little shoulder bird'],
    moodTransitions: {
      IDLE: { betrayed: 'NERVOUS', reciprocated: 'SMUG', outplayed: 'IDLE', won: 'IDLE', settled: 'IDLE' },
      NERVOUS: { betrayed: 'SHOCKED', reciprocated: 'IDLE', caughtBluff: 'IDLE', settled: 'IDLE' },
      SMUG: { betrayed: 'NERVOUS', outplayed: 'IDLE', caughtBluff: 'NERVOUS', settled: 'IDLE' },
      SHOCKED: { reciprocated: 'IDLE', won: 'SMUG', settled: 'IDLE' },
      FURIOUS: { reciprocated: 'IDLE', settled: 'IDLE', won: 'SMUG' },
    },
  },
];

export const DEFAULT_ARCHETYPE_ID: ArchetypeId = 'rivet';

const archetypeById = new Map<string, RivalArchetype>(
  ARCHETYPES.map((archetype) => [archetype.id, archetype]),
);

export function getArchetype(id: string): RivalArchetype | undefined {
  return archetypeById.get(id);
}

export function transitionMood(
  archetype: RivalArchetype,
  currentMood: CharacterMood,
  event: RivalEvent,
): CharacterMood {
  return archetype.moodTransitions[currentMood]?.[event] ?? currentMood;
}

export class RollingReputationMemory {
  private readonly records = new Map<
    ArchetypeId,
    Map<number, { betrayals: number; reciprocities: number }>
  >();
  private readonly latestRound = new Map<ArchetypeId, number>();

  constructor(readonly windowSize = 8) {
    if (!Number.isInteger(windowSize) || windowSize < 1) {
      throw new Error('Reputation window size must be a positive integer');
    }
  }

  record(
    archetypeId: ArchetypeId,
    roundIndex: number,
    event: ReputationEvent,
  ): void {
    validateRoundIndex(roundIndex);
    const latest = this.latestRound.get(archetypeId);
    if (latest !== undefined && roundIndex < latest - this.windowSize + 1) return;

    const newest = latest === undefined ? roundIndex : Math.max(latest, roundIndex);
    this.latestRound.set(archetypeId, newest);
    const cutoff = newest - this.windowSize + 1;
    let archetypeRecords = this.records.get(archetypeId);
    if (!archetypeRecords) {
      archetypeRecords = new Map();
      this.records.set(archetypeId, archetypeRecords);
    }
    for (const recordedRound of archetypeRecords.keys()) {
      if (recordedRound < cutoff) archetypeRecords.delete(recordedRound);
    }

    let reputation = archetypeRecords.get(roundIndex);
    if (!reputation) {
      reputation = { betrayals: 0, reciprocities: 0 };
      archetypeRecords.set(roundIndex, reputation);
    }
    reputation[event === 'betrayal' ? 'betrayals' : 'reciprocities'] += 1;
  }

  getRound(archetypeId: ArchetypeId, roundIndex: number): RoundReputation {
    validateRoundIndex(roundIndex);
    const reputation = this.records.get(archetypeId)?.get(roundIndex);
    return {
      betrayals: reputation?.betrayals ?? 0,
      reciprocities: reputation?.reciprocities ?? 0,
    };
  }

  summarize(
    archetypeId: ArchetypeId,
    throughRoundIndex: number,
  ): ReputationSummary {
    validateRoundIndex(throughRoundIndex);
    const fromRoundIndex = Math.max(0, throughRoundIndex - this.windowSize + 1);
    const rounds = this.records.get(archetypeId);
    let betrayals = 0;
    let reciprocities = 0;
    let recordedRounds = 0;
    if (rounds) {
      for (const [roundIndex, reputation] of rounds) {
        if (roundIndex < fromRoundIndex || roundIndex > throughRoundIndex) continue;
        betrayals += reputation.betrayals;
        reciprocities += reputation.reciprocities;
        recordedRounds += 1;
      }
    }

    return {
      archetypeId,
      fromRoundIndex,
      throughRoundIndex,
      betrayals,
      reciprocities,
      netTrust: reciprocities - betrayals,
      recordedRounds,
    };
  }

  clear(archetypeId?: ArchetypeId): void {
    if (archetypeId) {
      this.records.delete(archetypeId);
      this.latestRound.delete(archetypeId);
      return;
    }
    this.records.clear();
    this.latestRound.clear();
  }
}

function validateRoundIndex(roundIndex: number): void {
  if (!Number.isInteger(roundIndex) || roundIndex < 0) {
    throw new Error('Round index must be a non-negative integer');
  }
}
