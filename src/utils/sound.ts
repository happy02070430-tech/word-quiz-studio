let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') {
      return null;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!sharedAudioContext) {
      sharedAudioContext = new AudioCtx();
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

function withReadyAudioContext(callback: (ctx: AudioContext) => void): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          callback(ctx);
        })
        .catch(() => {
          // Ignore autoplay/audio resume errors
        });
      return;
    }

    callback(ctx);
  } catch {
    // Ignore audio errors
  }
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  peakGain: number,
  endFrequency?: number
): void {
  const startTime = ctx.currentTime + startOffset;
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startTime);
  if (typeof endFrequency === 'number') {
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFrequency),
      startTime + duration
    );
  }

  gainNode.gain.setValueAtTime(0.0001, startTime);
  gainNode.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.012);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

export function playCorrectSound(streak: number): void {
  withReadyAudioContext((ctx) => {
    const pitchBoost = Math.min(Math.max(streak - 1, 0), 5) * 26;
    playTone(ctx, 523.25 + pitchBoost, 0, 0.11, 'triangle', 0.14);
    playTone(ctx, 659.25 + pitchBoost, 0.065, 0.12, 'triangle', 0.15);
    playTone(ctx, 783.99 + pitchBoost, 0.13, 0.2, 'triangle', 0.16);
    if (streak >= 2) {
      playTone(ctx, 1046.5 + pitchBoost, 0.19, 0.22, 'sine', 0.12);
    }
  });
}

export function playWrongSound(): void {
  withReadyAudioContext((ctx) => {
    playTone(ctx, 280, 0, 0.14, 'sawtooth', 0.07, 220);
    playTone(ctx, 210, 0.11, 0.22, 'triangle', 0.13, 155);
  });
}

export function playHintSound(): void {
  withReadyAudioContext((ctx) => {
    playTone(ctx, 660, 0, 0.08, 'sine', 0.11);
    playTone(ctx, 880, 0.06, 0.12, 'sine', 0.12);
  });
}

export function playNextSound(): void {
  withReadyAudioContext((ctx) => {
    playTone(ctx, 440, 0, 0.07, 'sine', 0.09);
    playTone(ctx, 587.33, 0.05, 0.1, 'sine', 0.1);
  });
}

export function playRestartSound(): void {
  withReadyAudioContext((ctx) => {
    playTone(ctx, 392, 0, 0.08, 'triangle', 0.11);
    playTone(ctx, 523.25, 0.06, 0.1, 'triangle', 0.12);
    playTone(ctx, 659.25, 0.12, 0.16, 'triangle', 0.13);
  });
}

export function playToggleSoundOn(): void {
  withReadyAudioContext((ctx) => {
    playTone(ctx, 587.33, 0, 0.07, 'sine', 0.11);
    playTone(ctx, 783.99, 0.055, 0.11, 'sine', 0.12);
  });
}

export function playResetSound(): void {
  withReadyAudioContext((ctx) => {
    playTone(ctx, 493.88, 0, 0.09, 'sine', 0.1, 349.23);
  });
}

export function playShieldSound(): void {
  withReadyAudioContext((ctx) => {
    playTone(ctx, 440, 0, 0.09, 'triangle', 0.12);
    playTone(ctx, 659.25, 0.07, 0.14, 'sine', 0.13);
  });
}

export function playTickSound(): void {
  withReadyAudioContext((ctx) => {
    playTone(ctx, 880, 0, 0.045, 'sine', 0.06);
  });
}

export function playBonusCorrectSound(): void {
  withReadyAudioContext((ctx) => {
    playTone(ctx, 587.33, 0, 0.1, 'triangle', 0.14);
    playTone(ctx, 739.99, 0.06, 0.1, 'triangle', 0.14);
    playTone(ctx, 880, 0.12, 0.13, 'triangle', 0.15);
    playTone(ctx, 1174.66, 0.18, 0.24, 'sine', 0.14);
  });
}

export function playHeartRecoverSound(): void {
  withReadyAudioContext((ctx) => {
    playTone(ctx, 659.25, 0, 0.09, 'sine', 0.12);
    playTone(ctx, 987.77, 0.08, 0.18, 'sine', 0.14);
  });
}

export function playCompleteSound(
  isPerfect: boolean,
  isNewRecord: boolean
): void {
  withReadyAudioContext((ctx) => {
    playTone(ctx, 523.25, 0, 0.12, 'triangle', 0.13);
    playTone(ctx, 659.25, 0.09, 0.12, 'triangle', 0.13);
    playTone(ctx, 783.99, 0.18, 0.15, 'triangle', 0.14);
    playTone(ctx, 1046.5, 0.28, 0.28, 'triangle', 0.15);
    if (isPerfect || isNewRecord) {
      playTone(ctx, 1318.51, 0.42, 0.32, 'sine', 0.13);
    }
  });
}
