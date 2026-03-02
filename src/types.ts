// ─────────────────────────────────────────────
// MERLIN SDK — types.ts
// All interfaces and types
// ─────────────────────────────────────────────

// ── SDK Config ──
export interface MerlinConfig {
  mistralKey: string;
  elevenLabsKey: string;
  language?: string;
  debug?: boolean;
}

// ── NPC Profile ──
export interface NPCProfile {
  id: string;
  name: string;
  personality: string;
  voiceId: string;
  backstory?: string;
}

// ── Game State ──
// Extend this with your own game-specific fields
export interface GameState {
  questStatus?: QuestStatus;
  playerActions?: string[];
  playerName?: string;
  location?: string;
  inventory?: string[];
  timeOfDay?: "day" | "night";
  // Civ-specific fields
  era?: string;                        // e.g. "ancient" | "medieval" | "industrial"
  civilization?: string;               // player's civ name
  relationshipStatus?: RelationshipStatus;
  territory?: number;                  // tiles owned
  resources?: Record<string, number>;  // e.g. { gold: 200, food: 80 }
  atWar?: boolean;
  hasTreaty?: boolean;
  [key: string]: unknown;              // allow any custom game state
}

export type QuestStatus = "not_started" | "in_progress" | "completed" | "failed";

export type RelationshipStatus =
  | "allied"
  | "friendly"
  | "neutral"
  | "hostile"
  | "at_war";

// ── Emotion ──
export type Emotion =
  | "neutral"
  | "happy"
  | "sad"
  | "angry"
  | "fearful"
  | "surprised"
  | "grateful"
  | "threatening"
  | "diplomatic";

// ── Speak Result ──
export interface SpeakResult {
  text: string;
  audio: Blob;
  emotion: Emotion;
}

// ── Mistral message format ──
export interface MistralMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

// ── Mistral API response ──
export interface MistralResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

// ── ElevenLabs voice settings ──
export interface VoiceSettings {
  stability: number;
  similarity_boost: number;
  style: number;
  use_speaker_boost: boolean;
}

// ── Parsed Mistral dialogue response ──
export interface DialogueResponse {
  dialogue: string;
  emotion: Emotion;
}