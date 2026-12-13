export type DominanceMode = 'STRICT' | 'WEAK';

export interface NormalFormGame<
  TPlayer extends string = string,
  TAction extends string = string,
> {
  readonly players: readonly TPlayer[];
  readonly actions: Readonly<Record<TPlayer, readonly TAction[]>>;
  readonly payoffs: (
    profile: Readonly<Record<TPlayer, TAction>>,
  ) => Readonly<Record<TPlayer, number>>;
}

export type PayoffStructure = 'ZERO_SUM' | 'NON_ZERO_SUM';

export type DecisionTreeNode<TPlayer extends string = string> =
  | {
      readonly kind: 'terminal';
      readonly payoffs: Readonly<Record<TPlayer, number>>;
    }
  | {
      readonly kind: 'decision';
      readonly player: TPlayer;
      readonly choices: readonly {
        readonly action: string;
        readonly next: DecisionTreeNode<TPlayer>;
      }[];
    };

export interface BackwardInductionResult<TPlayer extends string> {
  readonly payoffs: Readonly<Record<TPlayer, number>>;
  readonly actions: readonly {
    readonly player: TPlayer;
    readonly action: string;
  }[];
}

type Profile<TPlayer extends string, TAction extends string> =
  Readonly<Record<TPlayer, TAction>>;

export function detectDominantStrategies<
  TPlayer extends string,
  TAction extends string,
>(
  game: NormalFormGame<TPlayer, TAction>,
  mode: DominanceMode = 'STRICT',
): Readonly<Partial<Record<TPlayer, readonly TAction[]>>> {
  validateGame(game);
  const result: Partial<Record<TPlayer, readonly TAction[]>> = {};

  for (const player of game.players) {
    const opponents = game.players.filter((other) => other !== player);
    const opponentProfiles = enumerateProfiles(opponents, game.actions);
    const dominant: TAction[] = [];

    for (const candidate of game.actions[player]) {
      let comparisons = 0;
      let neverWorse = true;
      let strictlyBetterSomewhere = false;
      let strictlyBetterEverywhere = true;

      for (const opponentProfile of opponentProfiles) {
        for (const alternative of game.actions[player]) {
          if (alternative === candidate) continue;
          comparisons += 1;
          const candidatePayoff = readPayoff(
            game,
            withAction(opponentProfile, player, candidate),
            player,
          );
          const alternativePayoff = readPayoff(
            game,
            withAction(opponentProfile, player, alternative),
            player,
          );
          if (candidatePayoff < alternativePayoff) neverWorse = false;
          if (candidatePayoff > alternativePayoff) {
            strictlyBetterSomewhere = true;
          } else {
            strictlyBetterEverywhere = false;
          }
        }
      }

      const isDominant = comparisons > 0 && (
        mode === 'STRICT'
          ? strictlyBetterEverywhere
          : neverWorse && strictlyBetterSomewhere
      );
      if (isDominant) dominant.push(candidate);
    }

    if (dominant.length > 0) result[player] = dominant;
  }
  return result;
}

export function findPureNashEquilibria<
  TPlayer extends string,
  TAction extends string,
>(
  game: NormalFormGame<TPlayer, TAction>,
  tolerance = 0,
): readonly Profile<TPlayer, TAction>[] {
  validateGame(game);
  validateTolerance(tolerance);

  return enumerateProfiles(game.players, game.actions).filter((profile) => {
    for (const player of game.players) {
      const currentPayoff = readPayoff(game, profile, player);
      for (const alternative of game.actions[player]) {
        if (alternative === profile[player]) continue;
        const deviation = readPayoff(
          game,
          withAction(profile, player, alternative),
          player,
        );
        if (deviation > currentPayoff + tolerance) return false;
      }
    }
    return true;
  });
}

export function evaluateProfile<
  TPlayer extends string,
  TAction extends string,
>(
  game: NormalFormGame<TPlayer, TAction>,
  profile: Profile<TPlayer, TAction>,
): Readonly<Record<TPlayer, number>> {
  validateGame(game);
  for (const player of game.players) {
    if (!game.actions[player].includes(profile[player])) {
      throw new Error(`Unknown action "${profile[player]}" for player "${player}"`);
    }
  }
  const payoffs = game.payoffs(profile);
  const result: Partial<Record<TPlayer, number>> = {};
  for (const player of game.players) {
    const payoff = payoffs[player];
    if (!Number.isFinite(payoff)) {
      throw new Error(`Missing or invalid payoff for player "${player}"`);
    }
    result[player] = payoff;
  }
  return result as Readonly<Record<TPlayer, number>>;
}

export function calculateRegret<
  TPlayer extends string,
  TAction extends string,
>(
  game: NormalFormGame<TPlayer, TAction>,
  profile: Profile<TPlayer, TAction>,
  tolerance = 0,
): Readonly<Record<TPlayer, number>> {
  validateGame(game);
  validateTolerance(tolerance);
  const currentPayoffs = evaluateProfile(game, profile);
  const regrets: Partial<Record<TPlayer, number>> = {};

  for (const player of game.players) {
    let bestPayoff = currentPayoffs[player];
    for (const action of game.actions[player]) {
      const payoff = readPayoff(game, withAction(profile, player, action), player);
      bestPayoff = Math.max(bestPayoff, payoff);
    }
    const regret = Math.max(0, bestPayoff - currentPayoffs[player]);
    regrets[player] = regret <= tolerance ? 0 : regret;
  }

  return regrets as Readonly<Record<TPlayer, number>>;
}

export function classifyPayoffStructure<
  TPlayer extends string,
  TAction extends string,
>(
  game: NormalFormGame<TPlayer, TAction>,
  tolerance = 1e-9,
): PayoffStructure {
  validateGame(game);
  validateTolerance(tolerance);

  for (const profile of enumerateProfiles(game.players, game.actions)) {
    const payoffs = game.payoffs(profile);
    const total = game.players.reduce((sum, player) => {
      const value = payoffs[player];
      if (!Number.isFinite(value)) {
        throw new Error(`Missing or invalid payoff for player "${player}"`);
      }
      return sum + value;
    }, 0);
    if (Math.abs(total) > tolerance) return 'NON_ZERO_SUM';
  }
  return 'ZERO_SUM';
}

export function backwardInduction<TPlayer extends string>(
  tree: DecisionTreeNode<TPlayer>,
): BackwardInductionResult<TPlayer> {
  return solveDecisionTree(tree, new Set());
}

export function seededRandom(seed: number | string): number {
  let state = seedToUint32(seed);
  state = (state + 0x6d2b79f5) >>> 0;
  let value = state;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
}

export function sampleMixedStrategy<TAction extends string>(
  probabilities: Readonly<Record<TAction, number>>,
  seed: number | string,
): TAction {
  const actions = Object.keys(probabilities) as TAction[];
  if (actions.length === 0) throw new Error('A mixed strategy needs at least one action');

  let total = 0;
  for (const action of actions) {
    const probability = probabilities[action];
    if (!Number.isFinite(probability) || probability < 0) {
      throw new Error(`Invalid probability for action "${action}"`);
    }
    total += probability;
  }
  if (total <= 0) throw new Error('A mixed strategy needs positive total probability');

  const sample = seededRandom(seed) * total;
  let cumulative = 0;
  let lastPositiveAction = actions[0];
  for (const action of actions) {
    const probability = probabilities[action];
    if (probability > 0) lastPositiveAction = action;
    cumulative += probability;
    if (sample < cumulative) return action;
  }
  return lastPositiveAction;
}

function validateGame<TPlayer extends string, TAction extends string>(
  game: NormalFormGame<TPlayer, TAction>,
): void {
  if (game.players.length === 0 || new Set(game.players).size !== game.players.length) {
    throw new Error('A game must have at least one uniquely named player');
  }
  for (const player of game.players) {
    const actions = game.actions[player];
    if (!actions || actions.length === 0 || new Set(actions).size !== actions.length) {
      throw new Error(`Player "${player}" must have unique, non-empty actions`);
    }
  }
}

function validateTolerance(tolerance: number): void {
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    throw new Error('Tolerance must be a finite, non-negative number');
  }
}

function enumerateProfiles<TPlayer extends string, TAction extends string>(
  players: readonly TPlayer[],
  actions: Readonly<Record<TPlayer, readonly TAction[]>>,
): Profile<TPlayer, TAction>[] {
  const profiles: Profile<TPlayer, TAction>[] = [];
  const current: Partial<Record<TPlayer, TAction>> = {};

  function visit(index: number): void {
    if (index === players.length) {
      profiles.push({ ...current } as Profile<TPlayer, TAction>);
      return;
    }
    const player = players[index];
    for (const action of actions[player]) {
      current[player] = action;
      visit(index + 1);
    }
    delete current[player];
  }

  visit(0);
  return profiles;
}

function withAction<TPlayer extends string, TAction extends string>(
  profile: Profile<TPlayer, TAction>,
  player: TPlayer,
  action: TAction,
): Profile<TPlayer, TAction> {
  return { ...profile, [player]: action } as Profile<TPlayer, TAction>;
}

function readPayoff<TPlayer extends string, TAction extends string>(
  game: NormalFormGame<TPlayer, TAction>,
  profile: Profile<TPlayer, TAction>,
  player: TPlayer,
): number {
  const payoff = game.payoffs(profile)[player];
  if (!Number.isFinite(payoff)) {
    throw new Error(`Missing or invalid payoff for player "${player}"`);
  }
  return payoff;
}

function solveDecisionTree<TPlayer extends string>(
  node: DecisionTreeNode<TPlayer>,
  ancestors: ReadonlySet<DecisionTreeNode<TPlayer>>,
): BackwardInductionResult<TPlayer> {
  if (ancestors.has(node)) throw new Error('Decision tree must not contain a cycle');
  if (node.kind === 'terminal') {
    for (const [player, payoff] of Object.entries(node.payoffs)) {
      if (!Number.isFinite(payoff)) {
        throw new Error(`Missing or invalid payoff for player "${player}"`);
      }
    }
    return { payoffs: { ...node.payoffs }, actions: [] };
  }
  if (node.choices.length === 0) {
    throw new Error(`Decision node for "${node.player}" must have at least one choice`);
  }

  const nextAncestors = new Set(ancestors);
  nextAncestors.add(node);
  let best: BackwardInductionResult<TPlayer> | undefined;
  let bestAction = '';
  for (const choice of node.choices) {
    const result = solveDecisionTree(choice.next, nextAncestors);
    const payoff = result.payoffs[node.player];
    if (!Number.isFinite(payoff)) {
      throw new Error(`Missing or invalid payoff for player "${node.player}"`);
    }
    if (!best || payoff > best.payoffs[node.player]) {
      best = result;
      bestAction = choice.action;
    }
  }

  return {
    payoffs: best!.payoffs,
    actions: [{ player: node.player, action: bestAction }, ...best!.actions],
  };
}

function seedToUint32(seed: number | string): number {
  if (typeof seed === 'number') {
    if (!Number.isFinite(seed)) throw new Error('Seed must be finite');
    return Math.floor(seed) >>> 0;
  }

  let hash = 2_166_136_261;
  for (let index = 0; index < seed.length; index += 1) {
    hash = Math.imul(hash ^ seed.charCodeAt(index), 16_777_619);
  }
  return hash >>> 0;
}
