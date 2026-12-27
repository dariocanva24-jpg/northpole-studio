/**
 * Hybrid Holiday Music Engine:
 * - Plays /audio/navidad.mp3 (Santa) or /audio/reyes.mp3 (Three Wise Men) if present in /public/audio/.
 * - Falls back cleanly to a 138 BPM polyphonic Web Audio "Jingle Bells" glockenspiel & sleigh-bell synth.
 * - Supports automatic smart audio ducking (40% normal -> 15% while voice narration speaks).
 */

import type { EntityId } from '../types/studio';
import { getCustomAudioUrl } from './customAudioStore';

type NoteEvent = [freq: number, beatStart: number, beats: number];

const N = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

const MELODY: NoteEvent[] = [
  [N.E5, 0, 0.9],
  [N.E5, 1, 0.9],
  [N.E5, 2, 1.8],
  [N.E5, 4, 0.9],
  [N.E5, 5, 0.9],
  [N.E5, 6, 1.8],
  [N.E5, 8, 0.9],
  [N.G5, 9, 0.9],
  [N.C5, 10, 1.4],
  [N.D5, 11.5, 0.5],
  [N.E5, 12, 3.6],
  [N.F5, 16, 0.9],
  [N.F5, 17, 0.9],
  [N.F5, 18, 1.4],
  [N.F5, 19.5, 0.5],
  [N.F5, 20, 0.9],
  [N.E5, 21, 0.9],
  [N.E5, 22, 0.9],
  [N.E5, 23, 0.45],
  [N.E5, 23.5, 0.45],
  [N.E5, 24, 0.9],
  [N.D5, 25, 0.9],
  [N.D5, 26, 0.9],
  [N.E5, 27, 0.9],
  [N.D5, 28, 1.8],
  [N.G5, 30, 1.8],

  [N.E5, 32, 0.9],
  [N.E5, 33, 0.9],
  [N.E5, 34, 1.8],
  [N.E5, 36, 0.9],
  [N.E5, 37, 0.9],
  [N.E5, 38, 1.8],
  [N.E5, 40, 0.9],
  [N.G5, 41, 0.9],
  [N.C5, 42, 1.4],
  [N.D5, 43.5, 0.5],
  [N.E5, 44, 3.6],
  [N.F5, 48, 0.9],
  [N.F5, 49, 0.9],
  [N.F5, 50, 1.4],
  [N.F5, 51.5, 0.5],
  [N.F5, 52, 0.9],
  [N.E5, 53, 0.9],
  [N.E5, 54, 0.9],
  [N.E5, 55, 0.45],
  [N.E5, 55.5, 0.45],
  [N.G5, 56, 0.9],
  [N.G5, 57, 0.9],
  [N.F5, 58, 0.9],
  [N.D5, 59, 0.9],
  [N.C5, 60, 3.5],
];

const BASS: NoteEvent[] = [
  [N.C4, 0, 1.5], [N.G4 * 0.5, 2, 1.5],
  [N.C4, 4, 1.5], [N.G4 * 0.5, 6, 1.5],
  [N.C4, 8, 1.5], [N.G4 * 0.5, 10, 1.5],
  [N.C4, 12, 1.5], [N.G4 * 0.5, 14, 1.5],
  [N.F4 * 0.5, 16, 1.5], [N.C4, 18, 1.5],
  [N.C4, 20, 1.5], [N.G4 * 0.5, 22, 1.5],
  [N.D4, 24, 1.5], [N.G4 * 0.5, 26, 1.5],
  [N.G4 * 0.5, 28, 1.5], [N.G4 * 0.5, 30, 1.5],

  [N.C4, 32, 1.5], [N.G4 * 0.5, 34, 1.5],
  [N.C4, 36, 1.5], [N.G4 * 0.5, 38, 1.5],
  [N.C4, 40, 1.5], [N.G4 * 0.5, 42, 1.5],
  [N.C4, 44, 1.5], [N.G4 * 0.5, 46, 1.5],
  [N.F4 * 0.5, 48, 1.5], [N.C4, 50, 1.5],
  [N.C4, 52, 1.5], [N.G4 * 0.5, 54, 1.5],
  [N.G4 * 0.5, 56, 1.5], [N.G4 * 0.5, 58, 1.5],
  [N.C4, 60, 3.0],
];

const NORMAL_VOLUME = 0.4;
const DUCKED_VOLUME = 0.15;

/** Audio pregrabado propio (magia / campanilla) con fallback al sintetizador. */
const MAGIC_ASSET = '/audio/magia.mp3';
let magicAssetState: boolean | null = null;
let magicPlayer: HTMLAudioElement | null = null;

async function resolveMagicAsset(): Promise<string | null> {
  if (magicAssetState === false) return null;
  if (magicAssetState === true) return MAGIC_ASSET;
  const exists = await checkAudioAssetExists(MAGIC_ASSET);
  magicAssetState = exists;
  return exists ? MAGIC_ASSET : null;
}

/** Precarga /audio/magia.mp3 para que suene sin retardo al abrir el certificado. */
export function preloadMagicAsset(): void {
  void resolveMagicAsset();
}

/** Reproduce un evento mágico puntual (no ambientes, no en bucle). */
export async function playMagicCue(): Promise<void> {
  const src = await resolveMagicAsset();
  if (!src || typeof Audio === 'undefined') return;
  try {
    if (!magicPlayer) {
      magicPlayer = new Audio(src);
      magicPlayer.preload = 'auto';
    }
    magicPlayer.currentTime = 0;
    magicPlayer.volume = 0.55;
    await magicPlayer.play();
  } catch {
    // Autoplay bloqueado o archivo ausente: el sintetizador cubre el evento.
  }
}

const assetExistsCache = new Map<string, boolean>();

export async function checkAudioAssetExists(url: string): Promise<boolean> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return false;
  // Se consulta una sola vez por sesión: así "Escuchar mensaje de voz" no espera
  // cuatro peticiones de red antes de hablar (en iPhone eso corta el gesto del usuario).
  const cached = assetExistsCache.get(url);
  if (cached !== undefined) return cached;
  let exists = false;
  try {
    const res = await fetch(url, { method: 'HEAD', cache: 'no-store' });
    if (res.ok) {
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      // Vite SPA dev server returns text/html for missing files under /public
      exists = !ct.includes('text/html');
    }
  } catch {
    exists = false;
  }
  assetExistsCache.set(url, exists);
  return exists;
}

class RoyalAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private schedulerTimer: number | null = null;
  private mp3Player: HTMLAudioElement | null = null;
  private enabled = false;
  private ducked = false;
  private currentEntity: EntityId = 'santa';
  private nextLoopStart = 0;
  private readonly bpm = 138;
  private readonly loopBeats = 64;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.masterGain && this.ctx) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(
        this.ducked ? DUCKED_VOLUME : NORMAL_VOLUME,
        this.ctx.currentTime,
      );
      this.masterGain.connect(this.ctx.destination);
    }
    if (!this.noiseBuffer && this.ctx) {
      const length = Math.floor(this.ctx.sampleRate * 0.12);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEntity(entity: EntityId): void {
    if (this.currentEntity === entity) return;
    this.currentEntity = entity;
    if (this.enabled && this.mp3Player) {
      // Restart ambient to pick up entity-specific MP3 if available
      this.stopAmbient();
      this.startAmbient();
    }
  }

  public setDucking(ducked: boolean): void {
    this.ducked = ducked;
    const targetVolume = ducked ? DUCKED_VOLUME : NORMAL_VOLUME;

    if (this.mp3Player) {
      this.mp3Player.volume = targetVolume;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(targetVolume, now + 0.25);
    }
  }

  public toggle(): boolean {
    if (this.enabled) {
      this.stopAmbient();
      return false;
    }
    this.startAmbient();
    return true;
  }

  public reloadAmbientIfPlaying(): void {
    if (!this.enabled) return;
    this.stopAmbient();
    this.startAmbient();
  }

  public startAmbient(): void {
    this.enabled = true;
    const trackPath =
      this.currentEntity === 'reyes' ? '/audio/reyes.mp3' : '/audio/navidad.mp3';

    void (async () => {
      const customUrl = await getCustomAudioUrl('music');
      if (!this.enabled) return;

      const resolvedSrc =
        customUrl || ((await checkAudioAssetExists(trackPath)) ? trackPath : null);
      if (!this.enabled) return;

      if (resolvedSrc && typeof Audio !== 'undefined') {
        try {
          const audio = new Audio(resolvedSrc);
          audio.loop = true;
          audio.volume = this.ducked ? DUCKED_VOLUME : NORMAL_VOLUME;
          audio.addEventListener('error', () => {
            if (this.enabled && this.mp3Player === audio) {
              this.mp3Player = null;
              this.startSynthLoop();
            }
          });
          this.mp3Player = audio;
          await audio.play();
          return;
        } catch {
          this.mp3Player = null;
        }
      }

      if (this.enabled) {
        this.startSynthLoop();
      }
    })();
  }

  private startSynthLoop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.nextLoopStart = ctx.currentTime + 0.06;
    this.scheduleLoop(this.nextLoopStart);

    const loopDurationSec = (this.loopBeats * 60) / this.bpm;
    this.nextLoopStart += loopDurationSec;

    if (this.schedulerTimer === null) {
      this.schedulerTimer = window.setInterval(() => {
        if (!this.enabled || !this.ctx || this.mp3Player) return;
        if (this.ctx.currentTime + 1.5 >= this.nextLoopStart) {
          this.scheduleLoop(this.nextLoopStart);
          this.nextLoopStart += loopDurationSec;
        }
      }, 500);
    }
  }

  public stopAmbient(): void {
    this.enabled = false;
    if (this.mp3Player) {
      this.mp3Player.pause();
      this.mp3Player.currentTime = 0;
      this.mp3Player = null;
    }
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.noiseBuffer = null;
    }
  }

  private scheduleBellNote(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    volume: number,
  ): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, startTime);
    overGain.gain.setValueAtTime(0.22, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.03);
    overtone.stop(startTime + duration + 0.03);
  }

  private scheduleBassNote(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
  ): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.11, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  private scheduleSleighBellShake(ctx: AudioContext, startTime: number, accent: boolean): void {
    if (!this.noiseBuffer || !this.masterGain) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(7600, startTime);
    filter.Q.setValueAtTime(2.6, startTime);

    const gain = ctx.createGain();
    const peak = accent ? 0.055 : 0.028;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(startTime);
    src.stop(startTime + 0.1);
  }

  private scheduleLoop(loopStart: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const secPerBeat = 60 / this.bpm;

    for (const [freq, beat, dur] of MELODY) {
      this.scheduleBellNote(ctx, freq, loopStart + beat * secPerBeat, dur * secPerBeat, 0.14);
    }

    for (const [freq, beat, dur] of BASS) {
      this.scheduleBassNote(ctx, freq, loopStart + beat * secPerBeat, dur * secPerBeat);
    }

    for (let b = 0; b < this.loopBeats; b += 0.5) {
      const isDownbeat = b % 2 === 0;
      this.scheduleSleighBellShake(ctx, loopStart + b * secPerBeat, isDownbeat);
    }
  }

  public playMagicSealOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sparkle = [N.C5, N.E5, N.G5, N.C5 * 2, N.E5 * 2];
    sparkle.forEach((n, i) => {
      this.scheduleBellNote(ctx, n, now + i * 0.07, 0.9, 0.14);
    });
    this.scheduleSleighBellShake(ctx, now + 0.05, true);
  }
}

export const royalAudio = new RoyalAudioEngine();
