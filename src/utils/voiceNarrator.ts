/**
 * Humanized Grandfatherly Voice Narrator (Web Speech API + optional MP3 intro hybrid).
 * - Strictly honors active UI language (ES -> es-ES warm elder voice; EN -> en-GB / en-US deep elder voice).
 * - Breaks text into natural storytelling clauses with micro-pauses (210ms) and organic
 *   grandfatherly prosody (deeper pitch ~0.64-0.70, unhurried pace ~0.81-0.85) to avoid flat robotic cadence.
 * - Penalizes robotic legacy engines (eSpeak) and prioritizes Natural/Neural/Google/Enhanced male voices.
 * - Automatically ducks background holiday music (40% -> 15%) while speaking.
 */

import type { ChildProfile, EntityId, Lang } from '../types/studio';
import { checkAudioAssetExists, royalAudio } from './audio';
import { getCustomAudioUrl, loadCustomVoiceMode } from './customAudioStore';

interface SpeakOptions {
  text: string;
  lang: Lang;
  entity: EntityId;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

const MALE_ES_HINTS = [
  'alvaro',
  'álvaro',
  'pablo',
  'jorge',
  'diego',
  'enrique',
  'mateo',
  'raul',
  'raúl',
  'sergio',
  'carlos',
  'manuel',
  'male',
  'hombre',
];

const MALE_EN_HINTS = [
  'george',
  'daniel',
  'oliver',
  'arthur',
  'ryan',
  'guy',
  'andrew',
  'brian',
  'matthew',
  'christopher',
  'thomas',
  'malcolm',
  'male',
  'uk english male',
  'us english male',
];

const ROBOTIC_HINTS = ['espeak', 'festival', 'flite', 'pico', 'mbrola'];

class VoiceNarratorEngine {
  private introAudio: HTMLAudioElement | null = null;
  private speaking = false;
  private activeToken = 0;
  private pauseTimer: number | null = null;
  private endCallback: (() => void) | null = null;

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public isSpeaking(): boolean {
    return this.speaking;
  }

  public stop(): void {
    this.activeToken += 1;
    this.speaking = false;

    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }

    if (this.introAudio) {
      this.introAudio.pause();
      this.introAudio.currentTime = 0;
      this.introAudio = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }

    royalAudio.setDucking(false);

    if (this.endCallback) {
      const cb = this.endCallback;
      this.endCallback = null;
      cb();
    }
  }

  private async loadVoices(): Promise<SpeechSynthesisVoice[]> {
    if (!this.isSupported()) return [];
    const synth = window.speechSynthesis;
    const initial = synth.getVoices();
    if (initial.length > 0) return initial;

    return new Promise((resolve) => {
      let resolved = false;
      const done = () => {
        if (resolved) return;
        resolved = true;
        synth.removeEventListener('voiceschanged', done);
        resolve(synth.getVoices());
      };
      synth.addEventListener('voiceschanged', done);
      window.setTimeout(done, 400);
    });
  }

  private pickBestVoice(voices: SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice | null {
    if (!voices.length) return null;

    if (lang === 'es') {
      const esEs = voices.filter((v) => v.lang.toLowerCase().startsWith('es-es'));
      const anyEs = voices.filter((v) => v.lang.toLowerCase().startsWith('es'));
      const pool = esEs.length > 0 ? esEs : anyEs;
      if (!pool.length) return null;

      const scoreVoice = (v: SpeechSynthesisVoice): number => {
        const name = v.name.toLowerCase();
        let score = v.lang.toLowerCase() === 'es-es' ? 25 : 8;
        if (ROBOTIC_HINTS.some((r) => name.includes(r))) score -= 120;
        if (name.includes('neural') || name.includes('natural') || name.includes('online'))
          score += 35;
        if (name.includes('enhanced') || name.includes('premium') || name.includes('google'))
          score += 20;
        if (name.includes('microsoft')) score += 12;
        if (MALE_ES_HINTS.some((hint) => name.includes(hint))) score += 30;
        return score;
      };

      return [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ?? null;
    }

    const enPreferred = voices.filter((v) => {
      const l = v.lang.toLowerCase();
      return l.startsWith('en-gb') || l.startsWith('en-us');
    });
    const anyEn = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const pool = enPreferred.length > 0 ? enPreferred : anyEn;
    if (!pool.length) return null;

    const scoreEn = (v: SpeechSynthesisVoice): number => {
      const name = v.name.toLowerCase();
      let score = v.lang.toLowerCase().startsWith('en-gb') ? 20 : 12;
      if (ROBOTIC_HINTS.some((r) => name.includes(r))) score -= 120;
      if (name.includes('neural') || name.includes('natural') || name.includes('online'))
        score += 35;
      if (name.includes('enhanced') || name.includes('premium') || name.includes('google'))
        score += 20;
      if (name.includes('microsoft')) score += 12;
      if (MALE_EN_HINTS.some((hint) => name.includes(hint))) score += 30;
      return score;
    };

    return [...pool].sort((a, b) => scoreEn(b) - scoreEn(a))[0] ?? null;
  }

  private splitIntoStoryClauses(text: string): string[] {
    return text
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  public async speak({
    text,
    lang,
    entity,
    onStart,
    onEnd,
    onError,
  }: SpeakOptions): Promise<void> {
    const customVoiceUrl = await getCustomAudioUrl('voice');
    if (!this.isSupported() && !customVoiceUrl) {
      onError?.();
      return;
    }

    this.stop();
    const token = ++this.activeToken;
    this.speaking = true;
    this.endCallback = onEnd ?? null;

    royalAudio.setDucking(true);
    onStart?.();

    const finish = (errored = false) => {
      if (this.activeToken !== token) return;
      this.speaking = false;
      this.introAudio = null;
      royalAudio.setDucking(false);
      this.endCallback = null;
      if (errored) onError?.();
      else onEnd?.();
    };

    const startClauseStory = async () => {
      if (this.activeToken !== token) return;
      if (!this.isSupported()) {
        finish(false);
        return;
      }
      const voices = await this.loadVoices();
      if (this.activeToken !== token) return;

      const synth = window.speechSynthesis;
      synth.cancel();

      const bestVoice = this.pickBestVoice(voices, lang);
      const clauses = this.splitIntoStoryClauses(text);
      if (clauses.length === 0) {
        finish(false);
        return;
      }

      const basePitch = lang === 'es' ? 0.66 : 0.64;
      const baseRate = 0.83;

      const speakClause = (index: number) => {
        if (this.activeToken !== token) return;
        if (index >= clauses.length) {
          finish(false);
          return;
        }

        const phrase = clauses[index];
        const utterance = new SpeechSynthesisUtterance(phrase);
        if (bestVoice) {
          utterance.voice = bestVoice;
          utterance.lang = bestVoice.lang;
        } else {
          utterance.lang = lang === 'es' ? 'es-ES' : 'en-GB';
        }

        // Organic grandfatherly prosody: jovial warm opening, deep gravelly body, gentle tender ending
        const isGreeting = index === 0;
        const isClosing = index >= clauses.length - 2;
        utterance.pitch = isGreeting
          ? basePitch + 0.05
          : isClosing
            ? Math.max(0.55, basePitch - 0.03)
            : basePitch + (index % 2 === 0 ? 0.01 : -0.02);
        utterance.rate = isGreeting ? 0.8 : isClosing ? 0.81 : baseRate;
        utterance.volume = 1;

        utterance.onend = () => {
          if (this.activeToken !== token) return;
          if (index + 1 >= clauses.length) {
            finish(false);
            return;
          }
          // Natural storyteller breath pause between sentences
          const pauseMs = isGreeting ? 240 : 190;
          this.pauseTimer = window.setTimeout(() => {
            this.pauseTimer = null;
            speakClause(index + 1);
          }, pauseMs);
        };

        utterance.onerror = () => finish(true);
        synth.speak(utterance);
      };

      speakClause(0);
    };

    // 1. User-uploaded custom voice audio (via IndexedDB)
    if (customVoiceUrl && typeof Audio !== 'undefined') {
      const voiceMode = loadCustomVoiceMode();
      try {
        const audio = new Audio(customVoiceUrl);
        audio.volume = 1;
        this.introAudio = audio;
        audio.addEventListener('ended', () => {
          this.introAudio = null;
          if (voiceMode === 'intro') {
            void startClauseStory();
          } else {
            finish(false);
          }
        });
        audio.addEventListener('error', () => {
          this.introAudio = null;
          if (this.isSupported()) {
            void startClauseStory();
          } else {
            finish(true);
          }
        });
        await audio.play();
        return;
      } catch {
        this.introAudio = null;
      }
    }

    // 2. Language-specific optional intro MP3s from /public/audio/
    const candidateIntros =
      lang === 'en'
        ? ['/audio/intro_santa_en.mp3', '/audio/intro_santa.mp3']
        : entity === 'reyes'
          ? ['/audio/intro_reyes_es.mp3', '/audio/intro_reyes.mp3']
          : ['/audio/intro_santa_es.mp3', '/audio/intro_santa.mp3'];

    let foundIntro: string | null = null;
    for (const candidate of candidateIntros) {
      if (await checkAudioAssetExists(candidate)) {
        foundIntro = candidate;
        break;
      }
      if (this.activeToken !== token) return;
    }

    if (foundIntro && typeof Audio !== 'undefined') {
      try {
        const audio = new Audio(foundIntro);
        audio.volume = 0.95;
        this.introAudio = audio;
        audio.addEventListener('ended', () => {
          this.introAudio = null;
          void startClauseStory();
        });
        audio.addEventListener('error', () => {
          this.introAudio = null;
          void startClauseStory();
        });
        await audio.play();
        return;
      } catch {
        this.introAudio = null;
      }
    }

    await startClauseStory();
  }
}

export const voiceNarrator = new VoiceNarratorEngine();

export function buildCertificateSpeech(profile: ChildProfile, lang: Lang): string {
  const name = (profile.name || (lang === 'es' ? 'Sofía' : 'Emma')).trim();
  const city = (profile.city || (lang === 'es' ? 'Madrid' : 'London')).trim();
  const achievement = (
    profile.achievement ||
    (lang === 'es'
      ? 'aprendió a montar en bici sin ruedines'
      : 'learned to ride a bike without training wheels')
  ).trim();
  const gift = (
    profile.gift || (lang === 'es' ? 'una sorpresa muy especial' : 'a very special surprise')
  ).trim();
  const advice = (profile.advice || '').trim();
  const adviceSuffix = advice ? ` ${advice}` : '';
  const entity: EntityId = lang === 'en' ? 'santa' : profile.entity;

  if (lang === 'en') {
    return `Ho, ho, ho! Warm greetings, ${name}, from my workshop at the North Pole. As an old friend who watches over ${city}, I am proud to seal this 2026 Nice List certificate because this year you ${achievement}. I have also tucked a warm note in my pocket remembering your wish for ${gift}.${adviceSuffix} Keep that bright heart shining, my dear!`;
  }

  if (entity === 'reyes') {
    return `Saludos con todo cariño desde Oriente, ${name}. Soy Melchor, junto a Gaspar y Baltasar, y desde nuestra vieja caravana hemos visto con alegría cómo en ${city} lograste algo maravilloso: ${achievement}. Ya guardamos en nuestros cofres el recuerdo de tu deseo de ${gift}.${adviceSuffix} ¡Que la estrella de Oriente ilumine tu hogar esta noche!`;
  }

  return `¡Jo, jo, jo! Hola, ${name}, qué alegría saludarte desde mi viejo taller del Polo Norte. Mis renos y yo hemos volado mirando hacia ${city}, muy orgullosos de saber que este año ${achievement}. Llevo apuntado con tinta dorada tu deseo de ${gift}.${adviceSuffix} ¡Sigue teniendo ese corazón tan grande!`;
}

export function buildLetterSpeech(profile: ChildProfile, lang: Lang): string {
  const name = (profile.name || (lang === 'es' ? 'Sofía' : 'Emma')).trim();
  const city = (profile.city || (lang === 'es' ? 'Madrid' : 'London')).trim();
  const achievement = (
    profile.achievement ||
    (lang === 'es'
      ? 'aprendió a montar en bici sin ruedines'
      : 'learned to ride a bike without training wheels')
  ).trim();
  const gift = (
    profile.gift || (lang === 'es' ? 'una sorpresa muy especial' : 'a very special surprise')
  ).trim();
  const advice = (profile.advice || '').trim();
  const adviceLine = advice ? ` ${advice}` : '';
  const entity: EntityId = lang === 'en' ? 'santa' : profile.entity;

  if (lang === 'en') {
    return `Ho, ho, ho! Dearest ${name}, all the way over in ${city}. Sitting here by my warm hearth in the North Pole, the elves and I smiled from ear to ear when we heard that you ${achievement}. I have saved a cozy spot on the sleigh remembering your wish for ${gift}. Don't forget to leave a glass of milk and some cookies beside the tree before you go to sleep.${adviceLine} Sleep soundly tonight, little friend. With love, old Santa Claus.`;
  }

  if (entity === 'reyes') {
    return `¡Hola, ${name}, allá en ${city}! Guiados por la estrella más antigua y brillante de Oriente, Melchor, Gaspar y Baltasar hemos visto con enorme emoción que tu gran mérito de este año fue: ${achievement}. Guardamos un rincón muy especial junto a nuestros camellos recordando tu deseo de ${gift}. No olvides dejar tus zapatos limpios junto al árbol y un poco de agua y polvorones o turrón para que nuestros camellos repongan fuerzas esta noche.${adviceLine} Duerme con mucha ilusión, que la magia ya está en camino. Con todo nuestro cariño, los Reyes Magos.`;
  }

  return `¡Jo, jo, jo! Hola, ${name}, allá en ${city}. Aquí, junto al fuego encendido de mi cabaña en el Polo Norte, me llenó el corazón de alegría saber que este año ${achievement}. Ya hemos guardado un hueco muy especial en el trineo recordando tu deseo de ${gift}. No olvides dejar un vaso de leche y unas galletas junto al árbol antes de irte a dormir.${adviceLine} Duerme con ilusión esta noche, que la magia ya está en camino. Un abrazo enorme de tu viejo amigo, Papá Noel.`;
}
