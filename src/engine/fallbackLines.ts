import { ARCHETYPES, DEFAULT_ARCHETYPE_ID, getArchetype, type ArchetypeId } from './archetypes.ts';
import type { CharacterMood } from './types.ts';

export type OfflineDialogueEvent = 'BANTER' | 'BLUFF_TELL' | 'XRAY_DEBRIEF';
type DialogueLines = readonly [string, string, string];
type MoodDialogue = Readonly<Record<CharacterMood, DialogueLines>>;
type EventDialogue = Readonly<Record<OfflineDialogueEvent, MoodDialogue>>;
type DialogueBank = Readonly<Record<ArchetypeId, EventDialogue>>;

interface OfflineDialogueRequest {
  readonly eventType: OfflineDialogueEvent;
  readonly archetypeId: string;
  readonly mood: string;
  readonly roundSummary: string;
}

interface VoicePack {
  readonly events: Readonly<Record<OfflineDialogueEvent, DialogueLines>>;
  readonly moods: Readonly<Record<CharacterMood, DialogueLines>>;
}

const voices: Readonly<Record<ArchetypeId, VoicePack>> = {
  rivet: {
    events: {
      BANTER: [
        'I came for the snacks and stayed to audit everyone’s pockets.',
        'My tail has better poker face than I do. Don’t tell it.',
        'I’m not scheming; I’m arranging a surprise for future me.',
      ],
      BLUFF_TELL: [
        'That grin arrived before the explanation. Suspicious delivery.',
        'Your confidence is doing a lot of heavy lifting there, pal.',
        'I heard a tiny wobble in that very shiny story.',
      ],
      XRAY_DEBRIEF: [
        'Your move bought you room. Now let’s see what you do with it.',
        'That choice changed the temperature around the table.',
        'You made a gamble look casual. My eyebrows remain unconvinced.',
      ],
    },
    moods: {
      IDLE: ['Anyway, I found a button.', 'Nothing to see but excellent whiskers.', 'I’m listening with both ears.'],
      NERVOUS: ['My paws are tap-dancing without permission.', 'If asked, this tail is completely steady.', 'I suddenly miss my emergency crackers.'],
      SMUG: ['Please admire the tiny victory parade.', 'I shall accept applause in snack form.', 'That went exactly as accidentally planned.'],
      SHOCKED: ['Somebody catch my jaw before it rolls away.', 'I did not budget for that twist.', 'Well, there goes my carefully rehearsed gasp.'],
      FURIOUS: ['I am one squeak away from a lecture.', 'My tail has filed a formal complaint.', 'Give me a moment to uncross my eyebrows.'],
    },
  },
  marbles: {
    events: {
      BANTER: [
        'I have a joke about patience, but it’s still on its way.',
        'Slow and steady wins the—oh, someone moved the finish line.',
        'My shell has excellent acoustics for quiet thinking.',
      ],
      BLUFF_TELL: [
        'That answer took the scenic route around the truth.',
        'A careful pause can say more than a hurried speech.',
        'Your story has a small pebble in its shoe.',
      ],
      XRAY_DEBRIEF: [
        'You left yourself a safe path and a rather interesting detour.',
        'The patient choice gave everyone time to reveal their pace.',
        'You kept your options open. I approve at a leisurely speed.',
      ],
    },
    moods: {
      IDLE: ['I’ll be over here, unhurried.', 'The kettle and I are both waiting.', 'No rush; the floor is very comfortable.'],
      NERVOUS: ['My shell feels one size too small.', 'I may have misplaced my calm.', 'Even my spectacles are trembling.'],
      SMUG: ['A modest nod will do; I’m not flashy.', 'The long game brought a little cookie.', 'I shall celebrate after this very short nap.'],
      SHOCKED: ['I blinked once and missed a whole surprise.', 'That was quicker than my eyebrows.', 'Let me process this at shell speed.'],
      FURIOUS: ['I am cross, but in a measured fashion.', 'The kettle has heard my sternest sigh.', 'A very firm footnote is coming.'],
    },
  },
  zip: {
    events: {
      BANTER: [
        'I borrowed this sparkle from the moon. It knows.',
        'That move had feathers, flair, and suspiciously good lighting.',
        'I can make anything sound impressive. Watch: crumb!',
      ],
      BLUFF_TELL: [
        'Your story flashed like a shiny object—briefly dazzling.',
        'That confidence had a little squeak in the middle.',
        'I collect tells. Yours has excellent plumage.',
      ],
      XRAY_DEBRIEF: [
        'You made the bold entrance. The encore is still your choice.',
        'A flashy move drew every eye; now decide what they noticed.',
        'You changed the rhythm and made the room follow along.',
      ],
    },
    moods: {
      IDLE: ['I’m casually polishing this spoon.', 'The spotlight can wait. Probably.', 'I am being normal about this sparkle.'],
      NERVOUS: ['My feathers are doing interpretive dance.', 'Is this scarf suddenly too loud?', 'I have misplaced my confident chirp.'],
      SMUG: ['Please, no autographs on the shiny side.', 'I accept compliments in reflective surfaces.', 'What can I say? I’m very collectable.'],
      SHOCKED: ['That twist just stole my favorite spoon.', 'I made a noise only bats respect.', 'My feathers have filed for extra volume.'],
      FURIOUS: ['I’m polishing my glare to a mirror finish.', 'This is not the shine I ordered.', 'My scarf is dramatically offended.'],
    },
  },
  pogo: {
    events: {
      BANTER: [
        'I practiced that entrance. The floor practiced too.',
        'I’m all gills and good intentions. Mostly gills.',
        'If this gets awkward, I can bounce behind the nearest fern.',
      ],
      BLUFF_TELL: [
        'That claim landed with a very suspicious little plop.',
        'Your story is doing cartwheels to avoid a straight line.',
        'I saw a wobble. My gills are excellent wobble detectors.',
      ],
      XRAY_DEBRIEF: [
        'You took the leap. The landing gave everyone something to think about.',
        'That choice made a ripple bigger than your splash.',
        'You changed direction midair. Stylish, if a little dizzying.',
      ],
    },
    moods: {
      IDLE: ['Just floating here, very professionally.', 'The bubbles are behaving today.', 'I am absolutely not planning a hop.'],
      NERVOUS: ['My gills are fluttering the anxious tango.', 'I could use a tiny practice bounce.', 'The bubbles have started counting down.'],
      SMUG: ['Did you see that landing? I did. Twice.', 'I’m accepting tiny trophies and large reeds.', 'That hop deserves its own theme song.'],
      SHOCKED: ['My bubbles just went in reverse.', 'I landed in a surprise and it was damp.', 'Someone rewind my face, please.'],
      FURIOUS: ['I am hopping mad. Very literally.', 'My bubble wand is giving me the side-eye.', 'A stern splash is being prepared.'],
    },
  },
  puddle: {
    events: {
      BANTER: [
        'I brought enough tea for everyone and one suspicious squirrel.',
        'Let’s all take a breath. Mine has a little mint in it.',
        'I’m easygoing, not easy to interrupt during snack time.',
      ],
      BLUFF_TELL: [
        'That story has a wrinkle in its very cozy blanket.',
        'Your smile seems to have arrived before your reasons.',
        'Something feels splashy, and not in the relaxing way.',
      ],
      XRAY_DEBRIEF: [
        'You made space for a second chance. That can be quietly powerful.',
        'Your choice kept the conversation going, for better or sillier.',
        'The room noticed your patience. I brought biscuits just in case.',
      ],
    },
    moods: {
      IDLE: ['The tea is warm and the pond is calm.', 'I have reserved a very soft patch of grass.', 'No hurry; the clouds are still here.'],
      NERVOUS: ['My thermos is rattling a little.', 'I may need a calming biscuit.', 'The pond looks unusually judgmental.'],
      SMUG: ['I shall sip this victory very slowly.', 'That went swimmingly. I’ve always wanted to say that.', 'A little win pairs nicely with chamomile.'],
      SHOCKED: ['My tea just made a surprised face.', 'I was not emotionally prepared for that splash.', 'Even the shoulder bird stopped chirping.'],
      FURIOUS: ['I am upset, but still offering you a napkin.', 'My lily pad is tilted with displeasure.', 'We can discuss this after I count to pond.'],
    },
  },
};

const eventTypes: readonly OfflineDialogueEvent[] = [
  'BANTER',
  'BLUFF_TELL',
  'XRAY_DEBRIEF',
];
const moodTypes: readonly CharacterMood[] = [
  'IDLE',
  'NERVOUS',
  'SMUG',
  'SHOCKED',
  'FURIOUS',
];

const dialogueBank = buildDialogueBank();

export const OFFLINE_DIALOGUE_BANK: DialogueBank = dialogueBank;

export function getOfflineDialogueLines(
  archetypeId: ArchetypeId,
  eventType: OfflineDialogueEvent,
  mood: CharacterMood,
): DialogueLines {
  return OFFLINE_DIALOGUE_BANK[archetypeId][eventType][mood];
}

export function fallbackLine(input: OfflineDialogueRequest): string {
  const archetypeId = getArchetype(input.archetypeId)?.id ?? DEFAULT_ARCHETYPE_ID;
  const mood = normalizeMood(input.mood);
  const choices = getOfflineDialogueLines(archetypeId, input.eventType, mood);
  const seed = `${input.eventType}:${archetypeId}:${mood}:${input.roundSummary}`;
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return choices[hash % choices.length];
}

function buildDialogueBank(): DialogueBank {
  const bank = {} as Record<ArchetypeId, EventDialogue>;
  for (const archetype of ARCHETYPES) {
    const voice = voices[archetype.id];
    const byEvent = {} as Record<OfflineDialogueEvent, MoodDialogue>;
    for (const eventType of eventTypes) {
      const byMood = {} as Record<CharacterMood, DialogueLines>;
      for (const mood of moodTypes) {
        const lines = voice.events[eventType];
        const reactions = voice.moods[mood];
        byMood[mood] = [
          `${lines[0]} ${reactions[0]}`,
          `${lines[1]} ${reactions[1]}`,
          `${lines[2]} ${reactions[2]}`,
        ];
      }
      byEvent[eventType] = byMood;
    }
    bank[archetype.id] = byEvent;
  }
  return bank;
}

function normalizeMood(value: string): CharacterMood {
  switch (value) {
    case 'IDLE':
    case 'NERVOUS':
    case 'SMUG':
    case 'SHOCKED':
    case 'FURIOUS':
      return value;
    default:
      return 'IDLE';
  }
}
