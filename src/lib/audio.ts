// Unified Audio Engine for ENGLISH MASTER
// Uses Gemini Native TTS (/api/tts) with client cache and automatic Web Speech API fallback.

const clientAudioCache = new Map<string, string>();
let activeAudioEl: HTMLAudioElement | null = null;
let playbackToken = 0;

export function stopAllAudio() {
  playbackToken++;
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.currentTime = 0;
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function speakWithBrowser(
  text: string,
  slow: boolean,
  token: number
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    const voices = synth.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
    const preferred =
      voices.find((v) => /en[-_]US/i.test(v.lang)) || voices[0] || null;
    if (preferred) utterance.voice = preferred;
    utterance.rate = slow ? 0.62 : 0.94;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    if (token !== playbackToken) {
      resolve();
      return;
    }
    synth.speak(utterance);
  });
}

export async function speakEnglish(
  text: string,
  options?: { slow?: boolean; useAiVoice?: boolean }
): Promise<void> {
  const clean = text.trim();
  if (!clean) return;
  const slow = Boolean(options?.slow);
  const useAiVoice = options?.useAiVoice !== false;

  stopAllAudio();
  const myToken = playbackToken;

  if (useAiVoice) {
    const cacheKey = `${slow ? 'slow' : 'norm'}:${clean}`;
    try {
      let dataUrl = clientAudioCache.get(cacheKey);
      if (!dataUrl) {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: clean, slow }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.audioBase64) {
            dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
            if (clientAudioCache.size > 80) {
              const first = clientAudioCache.keys().next().value;
              if (first) clientAudioCache.delete(first);
            }
            clientAudioCache.set(cacheKey, dataUrl);
          }
        }
      }

      if (dataUrl && myToken === playbackToken) {
        await new Promise<void>((resolve, reject) => {
          const audio = new Audio(dataUrl);
          activeAudioEl = audio;
          audio.playbackRate = slow ? 0.85 : 1.0;
          audio.onended = () => {
            if (activeAudioEl === audio) activeAudioEl = null;
            resolve();
          };
          audio.onerror = () => {
            if (activeAudioEl === audio) activeAudioEl = null;
            reject(new Error('Audio playback failed'));
          };
          audio.play().catch(reject);
        });
        return;
      }
    } catch {
      // Fall back to browser speech synthesis smoothly
    }
  }

  if (myToken === playbackToken) {
    await speakWithBrowser(clean, slow, myToken);
  }
}

export async function speakSequence(
  lines: string[],
  options?: { slow?: boolean; onLineStart?: (idx: number) => void }
): Promise<void> {
  stopAllAudio();
  const sequenceToken = playbackToken;
  for (let i = 0; i < lines.length; i++) {
    if (sequenceToken !== playbackToken) break;
    options?.onLineStart?.(i);
    await speakEnglish(lines[i], { slow: options?.slow, useAiVoice: true });
    if (sequenceToken !== playbackToken) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  options?.onLineStart?.(-1);
}
