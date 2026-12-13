export type ActId = 'ACT_I' | 'ACT_II' | 'ACT_III';

export type GamePhase =
  | 'LOBBY'
  | 'SETUP'
  | 'COMMIT'
  | 'REVEAL'
  | 'BANTER'
  | 'XRAY';

export type CharacterMood =
  | 'IDLE'
  | 'NERVOUS'
  | 'SMUG'
  | 'SHOCKED'
  | 'FURIOUS';

export interface DiegeticSignals {
  readonly balanceTilt: number;
  readonly lootLevel: number;
  readonly platformShrink: number;
  readonly payoffReveal: number;
}

export interface ScenarioPlugin<
  TPlayer extends string = string,
  TAction extends string = string,
  TPayoff extends number = number,
  TEquilibrium = unknown,
  TDiegeticProps = DiegeticSignals,
> {
  readonly id: string;
  readonly act: ActId;
  readonly title: string;
  readonly hiddenUntilUnlocked: boolean;
  readonly actions: Readonly<Record<TPlayer, readonly TAction[]>>;
  computePayoffs(
    profile: Readonly<Record<TPlayer, TAction>>,
  ): Readonly<Record<TPlayer, TPayoff>>;
  analyzeEquilibrium(): TEquilibrium;
  getDiegeticProps(): TDiegeticProps;
}

export type ActivePlayPhase = Exclude<GamePhase, 'XRAY'>;

export interface ActivePhasePayload {
  readonly phase: ActivePlayPhase;
  readonly message?: string;
  readonly equilibrium?: never;
}

export interface XrayPhasePayload<TEquilibrium = unknown> {
  readonly phase: 'XRAY';
  readonly equilibrium: TEquilibrium;
}

export type GamePhasePayload<TEquilibrium = unknown> =
  | ActivePhasePayload
  | XrayPhasePayload<TEquilibrium>;
