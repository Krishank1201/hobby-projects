import type { FlavorRequest } from './flavorTypes.ts';

const lines: Record<FlavorRequest['eventType'], string[]> = {
  BANTER: [
    'A quiet move can still make plenty of noise.',
    'The table remembers what the players pretend to forget.',
    'Interesting choice. Let’s see who believes it.',
  ],
  BLUFF_TELL: [
    'The timing was confident; the wager was less so.',
    'A pause is not proof, but it is information.',
    'Watch the pattern, not just the performance.',
  ],
  XRAY_DEBRIEF: [
    'Your choice changed the incentives. The next round will show whether anyone noticed.',
    'You traded certainty for leverage; that can pay off when others are watching.',
    'The outcome matters less than what each player learned from it.',
  ],
};

export function fallbackLine(input: FlavorRequest): string {
  const seed = `${input.eventType}:${input.archetypeId}:${input.mood}:${input.roundSummary}`;
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  const choices = lines[input.eventType];
  return choices[hash % choices.length];
}
