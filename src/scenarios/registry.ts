import type { CharacterMood, DiegeticSignals, ScenarioPlugin, ActId } from '../engine/types.ts';
import type { ArchetypeId, ReputationEvent } from '../engine/archetypes.ts';
import type { OfflineDialogueEvent } from '../engine/fallbackLines.ts';
import type { PayoffStructure } from '../engine/mathKernel.ts';

export type PlayerSeat = 'player' | 'rival';
export type DramaticEvent = 'betrayal' | 'bluff-catch' | 'big-swing';
export type ScenarioProfile = Readonly<Record<PlayerSeat, string>>;
export type ScenarioPayoffs = Readonly<Record<PlayerSeat, number>>;

export interface ScenarioAnalysis {
  readonly payoffStructure: PayoffStructure;
  readonly dominantStrategies: Readonly<Partial<Record<PlayerSeat, readonly string[]>>>;
  readonly pureNashEquilibria: readonly ScenarioProfile[];
}

export interface GameScenario extends ScenarioPlugin<
  PlayerSeat,
  string,
  number,
  ScenarioAnalysis,
  DiegeticSignals
> {
  readonly players: readonly PlayerSeat[];
  readonly actionLabels: Readonly<Record<string, string>>;
  readonly actionDescriptions: Readonly<Record<string, string>>;
  readonly rivalArchetypeId: ArchetypeId;
  chooseRivalAction(roundIndex: number, playerAction: string): string;
  classifyDramaticEvent(
    profile: ScenarioProfile,
    payoffs: ScenarioPayoffs,
  ): DramaticEvent | null;
  getRelationshipEvent(profile: ScenarioProfile): ReputationEvent;
  getRivalMood(event: DramaticEvent | null): CharacterMood;
  getRevealCopy(event: DramaticEvent | null): string;
  getRoundSummary(profile: ScenarioProfile, payoffs: ScenarioPayoffs): string;
}

interface ScenarioModule {
  readonly default?: GameScenario;
}

const discoveredModules = import.meta.glob<ScenarioModule>('./*.ts', { eager: true });

export const scenarioRegistry: readonly GameScenario[] = Object.freeze(
  Object.entries(discoveredModules)
    .filter(([path]) => !path.endsWith('/registry.ts'))
    .map(([, module]) => module.default)
    .filter((scenario): scenario is GameScenario => scenario !== undefined),
);

const scenariosById = new Map(
  scenarioRegistry.map((scenario) => [scenario.id, scenario]),
);

export function getScenario(id: string): GameScenario {
  const scenario = scenariosById.get(id);
  if (!scenario) throw new Error(`Unknown scenario "${id}"`);
  return scenario;
}

export function getPlayableScenarios(act: ActId): readonly GameScenario[] {
  return scenarioRegistry.filter(
    (scenario) => scenario.act === act && !scenario.hiddenUntilUnlocked,
  );
}

export function flavorEventFor(event: DramaticEvent): OfflineDialogueEvent {
  return event === 'big-swing' ? 'BANTER' : 'BLUFF_TELL';
}
