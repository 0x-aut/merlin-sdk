// ─────────────────────────────────────────────
// MERLIN SDK — elevenlabs.ts
// All ElevenLabs API logic + emotion mapping
// ─────────────────────────────────────────────

import type { Emotion, VoiceSettings } from "./types.ts";

const ELEVENLABS_API_URL = "https://api.elevenlabs.io/v1/text-to-speech";
const MODEL_ID = "eleven_multilingual_v2"; // 32 language support

export async function synthesizeVoice(
  apiKey: string,
  voiceId: string,
  text: string,
  emotion: Emotion
): Promise<Blob> {
  const voiceSettings = emotionToVoiceSettings(emotion);

  const response = await fetch(`${ELEVENLABS_API_URL}/${voiceId}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "xi-api-key": apiKey,
    },
    body: JSON.stringify({
      text,
      model_id: MODEL_ID,
      voice_settings: voiceSettings,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`ElevenLabs API error: ${err}`);
  }

  return await response.blob();
}

export function playAudio(audioBlob: Blob): Promise<void> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(audioBlob);
    const audio = new Audio(url);
    audio.onended = () => {
      URL.revokeObjectURL(url);
      resolve();
    };
    audio.onerror = reject;
    audio.play().catch(reject);
  });
}

// ─────────────────────────────────────────────
// EMOTION → VOICE SETTINGS
// This is what makes each emotional state actually
// SOUND different through ElevenLabs parameters:
//
// stability:        lower = more expressive/variable
// similarity_boost: how closely to match original voice
// style:            exaggeration of speaking style (0-1)
// ─────────────────────────────────────────────
function emotionToVoiceSettings(emotion: Emotion): VoiceSettings {
  const map: Record<Emotion, VoiceSettings> = {
    neutral: {
      stability: 0.75,
      similarity_boost: 0.75,
      style: 0.0,
      use_speaker_boost: true,
    },
    happy: {
      stability: 0.60,
      similarity_boost: 0.80,
      style: 0.4,
      use_speaker_boost: true,
    },
    sad: {
      stability: 0.85,
      similarity_boost: 0.70,
      style: 0.15,
      use_speaker_boost: true,
    },
    angry: {
      stability: 0.45,
      similarity_boost: 0.85,
      style: 0.6,
      use_speaker_boost: true,
    },
    fearful: {
      stability: 0.40,
      similarity_boost: 0.80,
      style: 0.5,
      use_speaker_boost: true,
    },
    surprised: {
      stability: 0.35,
      similarity_boost: 0.75,
      style: 0.55,
      use_speaker_boost: true,
    },
    grateful: {
      stability: 0.70,
      similarity_boost: 0.80,
      style: 0.3,
      use_speaker_boost: true,
    },
    threatening: {
      stability: 0.40,
      similarity_boost: 0.90,
      style: 0.7,
      use_speaker_boost: true,
    },
    diplomatic: {
      stability: 0.80,
      similarity_boost: 0.75,
      style: 0.1,
      use_speaker_boost: true,
    },
  };

  return map[emotion] ?? map.neutral;
}