// Shared audio utilities for playback and waveform generation

let audioContext: AudioContext | null = null;
const activeSources: Map<string, AudioBufferSourceNode> = new Map();

export function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  return audioContext;
}

export async function playSample(
  sample: {
    audioData?: ArrayBuffer;
    inPoint?: number;
    outPoint?: number;
    duration: number;
    reversed?: boolean;
    pitch?: number;
    fineTune?: number;
  },
  id: string = 'default',
  volume: number = 1
): Promise<void> {
  // Stop any currently playing sample with this ID
  stopSample(id);

  if (!sample.audioData) return;

  try {
    const ctx = getAudioContext();
    let audioBuffer = await ctx.decodeAudioData(sample.audioData.slice(0));

    // Reverse the buffer if needed
    if (sample.reversed) {
      audioBuffer = reverseAudioBuffer(ctx, audioBuffer);
    }

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;

    // Calculate playback rate from pitch and fine tune
    const pitch = sample.pitch ?? 0;
    const fineTune = sample.fineTune ?? 0;
    const totalCents = (pitch * 100) + fineTune;
    const playbackRate = Math.pow(2, totalCents / 1200);
    source.playbackRate.value = playbackRate;

    // Create gain node for volume control (velocity sensitivity)
    const gainNode = ctx.createGain();
    gainNode.gain.value = Math.max(0, Math.min(1, volume));

    source.connect(gainNode);
    gainNode.connect(ctx.destination);

    // Calculate start and duration based on in/out points
    const inPoint = sample.inPoint ?? 0;
    const outPoint = sample.outPoint ?? 1;
    const startTime = inPoint * audioBuffer.duration;
    const duration = (outPoint - inPoint) * audioBuffer.duration;

    source.start(0, startTime, duration);
    activeSources.set(id, source);

    // Clean up when done
    source.onended = () => {
      activeSources.delete(id);
    };
  } catch (err) {
    console.error('Failed to play sample:', err);
  }
}

// Helper to reverse an audio buffer
function reverseAudioBuffer(ctx: AudioContext, buffer: AudioBuffer): AudioBuffer {
  const numberOfChannels = buffer.numberOfChannels;
  const length = buffer.length;
  const sampleRate = buffer.sampleRate;

  const reversedBuffer = ctx.createBuffer(numberOfChannels, length, sampleRate);

  for (let channel = 0; channel < numberOfChannels; channel++) {
    const originalData = buffer.getChannelData(channel);
    const reversedData = reversedBuffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      reversedData[i] = originalData[length - 1 - i];
    }
  }

  return reversedBuffer;
}

export function stopSample(id: string = 'default'): void {
  const source = activeSources.get(id);
  if (source) {
    try {
      source.stop();
    } catch {
      // Already stopped
    }
    activeSources.delete(id);
  }
}

export function stopAllSamples(): void {
  activeSources.forEach((source) => {
    try {
      source.stop();
    } catch {
      // Already stopped
    }
  });
  activeSources.clear();
}

export async function getAudioDuration(arrayBuffer: ArrayBuffer): Promise<number> {
  try {
    const ctx = getAudioContext();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    return audioBuffer.duration;
  } catch {
    return 0;
  }
}

export async function generateWaveformData(
  arrayBuffer: ArrayBuffer,
  samples = 200
): Promise<number[]> {
  try {
    const ctx = getAudioContext();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channelData = audioBuffer.getChannelData(0);
    const blockSize = Math.floor(channelData.length / samples);
    const waveform: number[] = [];

    for (let i = 0; i < samples; i++) {
      const start = i * blockSize;
      let sum = 0;
      for (let j = 0; j < blockSize; j++) {
        sum += Math.abs(channelData[start + j] || 0);
      }
      waveform.push(sum / blockSize);
    }

    // Normalize
    const max = Math.max(...waveform);
    return max > 0 ? waveform.map((v) => v / max) : waveform;
  } catch {
    return [];
  }
}
