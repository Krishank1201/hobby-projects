export type FlavorEventType = 'BANTER' | 'BLUFF_TELL' | 'XRAY_DEBRIEF';

export interface FlavorRequest {
  eventType: FlavorEventType;
  archetypeId: string;
  mood: string;
  roundSummary: string;
}
