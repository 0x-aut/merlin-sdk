// ─────────────────────────────────────────────
// MERLIN SDK — index.ts
// Give your NPCs a soul.
//
// Usage:
//   import { MerlinSDK } from './merlin.js'
//
//   const merlin = new MerlinSDK({ mistralKey, elevenLabsKey })
//   merlin.createNPC({ id, name, personality, voiceId })
//   const { text, audio, emotion } = await merlin.speak(id, gameState, playerMessage)
//   await merlin.playAudio(audio)
// ─────────────────────────────────────────────

import { generateDialogue } from "./mistral";
import { synthesizeVoice, playAudio } from "./elevenlabs";
import type {
  MerlinConfig,
  NPCProfile,
  GameState,
  SpeakResult,
  MistralMessage,
} from "./types";

export type {
  MerlinConfig,
  NPCProfile,
  GameState,
  SpeakResult,
  Emotion,
  QuestStatus,
  RelationshipStatus,
} from "./types";

// ─────────────────────────────────────────────

export class MerlinSDK {
  private mistralKey: string;
  private elevenLabsKey: string;
  private language: string;
  private debug: boolean;

  private npcs: Map<string, NPCProfile> = new Map();
  private memory: Map<string, MistralMessage[]> = new Map();

  constructor({ mistralKey, elevenLabsKey, language = "english", debug = false }: MerlinConfig) {
    if (!mistralKey) throw new Error("[Merlin] mistralKey is required");
    if (!elevenLabsKey) throw new Error("[Merlin] elevenLabsKey is required");

    this.mistralKey = mistralKey;
    this.elevenLabsKey = elevenLabsKey;
    this.language = language;
    this.debug = debug;

    this.log("Merlin SDK initialized ✓");
  }

  // ─────────────────────────────────────────────
  // Register an NPC
  // ─────────────────────────────────────────────
  createNPC(profile: NPCProfile): void {
    if (!profile.id || !profile.name || !profile.personality || !profile.voiceId) {
      throw new Error("[Merlin] createNPC requires: id, name, personality, voiceId");
    }
    this.npcs.set(profile.id, profile);
    this.memory.set(profile.id, []);
    this.log(`NPC registered: ${profile.name} (${profile.id})`);
  }

  // ─────────────────────────────────────────────
  // Speak — main interaction method
  // Call this when the player interacts with an NPC
  // ─────────────────────────────────────────────
  async speak(
    npcId: string,
    gameState: GameState,
    playerMessage: string
  ): Promise<SpeakResult> {
    const npc = this.getNPC(npcId);
    const memory = this.memory.get(npcId) ?? [];

    this.log(`${npc.name} speaking...`, gameState);

    // 1. Generate dialogue via Mistral
    const { dialogue, emotion } = await generateDialogue(
      this.mistralKey,
      npc,
      gameState,
      playerMessage,
      memory,
      this.language
    );

    // 2. Synthesize voice via ElevenLabs
    const audio = await synthesizeVoice(
      this.elevenLabsKey,
      npc.voiceId,
      dialogue,
      emotion
    );

    // 3. Update memory (keep last 10 exchanges = 20 messages)
    memory.push(
      { role: "user", content: playerMessage },
      { role: "assistant", content: dialogue }
    );
    if (memory.length > 20) memory.splice(0, memory.length - 20);
    this.memory.set(npcId, memory);

    return { text: dialogue, audio, emotion };
  }

  // ─────────────────────────────────────────────
  // Notify — spontaneous NPC reaction to a game event
  // Call this when game state changes WITHOUT player talking
  //
  // Example:
  //   await merlin.notify("emperor_wu", gameState, "player_declared_war")
  //   await merlin.notify("trade_envoy", gameState, "player_entered_territory")
  // ─────────────────────────────────────────────
  async notify(
    npcId: string,
    gameState: GameState,
    event: string
  ): Promise<SpeakResult> {
    return this.speak(npcId, gameState, `[GAME EVENT]: ${event}`);
  }

  // ─────────────────────────────────────────────
  // Play audio — convenience method
  // ─────────────────────────────────────────────
  async playAudio(audioBlob: Blob): Promise<void> {
    return playAudio(audioBlob);
  }

  // ─────────────────────────────────────────────
  // Set language — switch NPC language mid-game
  // Any of ElevenLabs' 32 supported languages
  // ─────────────────────────────────────────────
  setLanguage(language: string): void {
    this.language = language;
    this.log(`Language set to: ${language}`);
  }

  // ─────────────────────────────────────────────
  // Reset memory — clear conversation history for an NPC
  // Call this on new game or scene change
  // ─────────────────────────────────────────────
  resetMemory(npcId: string): void {
    this.memory.set(npcId, []);
    this.log(`Memory cleared for ${npcId}`);
  }

  // ─────────────────────────────────────────────
  // Get all registered NPC ids
  // ─────────────────────────────────────────────
  getNPCIds(): string[] {
    return Array.from(this.npcs.keys());
  }

  // ─────────────────────────────────────────────
  // Private helpers
  // ─────────────────────────────────────────────
  private getNPC(npcId: string): NPCProfile {
    const npc = this.npcs.get(npcId);
    if (!npc) throw new Error(`[Merlin] NPC "${npcId}" not found. Call createNPC first.`);
    return npc;
  }

  private log(...args: unknown[]): void {
    if (this.debug) console.log("[Merlin]", ...args);
  }
}