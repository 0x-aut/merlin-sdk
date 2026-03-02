// ─────────────────────────────────────────────
// MERLIN SDK — mistral.ts
// All Mistral API logic
// ─────────────────────────────────────────────

import type {
  NPCProfile,
  GameState,
  MistralMessage,
  MistralResponse,
  DialogueResponse,
  Emotion,
} from "./types.ts";

const MISTRAL_API_URL = "https://api.mistral.ai/v1/chat/completions";
const MODEL = "mistral-large-latest";
const MAX_TOKENS = 200;

export async function generateDialogue(
  apiKey: string,
  npc: NPCProfile,
  gameState: GameState,
  playerMessage: string,
  memory: MistralMessage[],
  language: string
): Promise<DialogueResponse> {
  const systemPrompt = buildSystemPrompt(npc, gameState, language);

  const messages: MistralMessage[] = [
    ...memory,
    { role: "user", content: playerMessage },
  ];

  const response = await fetch(MISTRAL_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "system", content: systemPrompt }, ...messages],
      max_tokens: MAX_TOKENS,
      temperature: 0.85,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Mistral API error: ${err}`);
  }

  const data = (await response.json()) as MistralResponse;
  const raw = data.choices[0]?.message?.content ?? "";

  return parseDialogueResponse(raw);
}

function buildSystemPrompt(
  npc: NPCProfile,
  gameState: GameState,
  language: string
): string {
  const context = buildGameContext(gameState);

  return `You are ${npc.name}, a leader/character in a civilization strategy game.

PERSONALITY: ${npc.personality}
${npc.backstory ? `BACKSTORY: ${npc.backstory}` : ""}

CURRENT GAME STATE:
${context}

INSTRUCTIONS:
- Stay fully in character as ${npc.name} at all times
- Your mood, tone, and knowledge must reflect the game state — if you are at war, be hostile or tense. If allied, be warm. If being invaded, be desperate.
- Reference specific game state details naturally in conversation (era, resources, territory, relationships)
- Keep responses concise — 2 to 4 sentences max. This is live game dialogue.
- Respond in ${language}
- Return ONLY valid JSON in this exact format, nothing else:
  { "dialogue": "your in-character response here", "emotion": "one of: neutral | happy | sad | angry | fearful | surprised | grateful | threatening | diplomatic" }`;
}

function buildGameContext(gameState: GameState): string {
  const lines: string[] = [];

  if (gameState.era) lines.push(`- Era: ${gameState.era}`);
  if (gameState.civilization) lines.push(`- Player civilization: ${gameState.civilization}`);
  if (gameState.relationshipStatus) lines.push(`- Relationship with player: ${gameState.relationshipStatus}`);
  if (gameState.atWar !== undefined) lines.push(`- At war: ${gameState.atWar}`);
  if (gameState.hasTreaty !== undefined) lines.push(`- Peace treaty active: ${gameState.hasTreaty}`);
  if (gameState.territory !== undefined) lines.push(`- Player territory: ${gameState.territory} tiles`);
  if (gameState.questStatus) lines.push(`- Quest status: ${gameState.questStatus}`);
  if (gameState.location) lines.push(`- Location: ${gameState.location}`);
  if (gameState.playerName) lines.push(`- Player name: ${gameState.playerName}`);
  if (gameState.timeOfDay) lines.push(`- Time: ${gameState.timeOfDay}`);
  if (gameState.inventory?.length) lines.push(`- Player inventory: ${gameState.inventory.join(", ")}`);
  if (gameState.resources) {
    const res = Object.entries(gameState.resources)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
    lines.push(`- Resources: ${res}`);
  }
  if (gameState.playerActions?.length) {
    lines.push(`- Recent actions: ${gameState.playerActions.slice(-5).join(", ")}`);
  }

  return lines.length > 0 ? lines.join("\n") : "- No game state provided";
}

function parseDialogueResponse(raw: string): DialogueResponse {
  try {
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned) as Partial<DialogueResponse>;
    return {
      dialogue: parsed.dialogue ?? raw,
      emotion: (parsed.emotion as Emotion) ?? "neutral",
    };
  } catch {
    return { dialogue: raw, emotion: "neutral" };
  }
}