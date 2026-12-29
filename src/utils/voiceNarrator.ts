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

// La voz de Papá Noel / Reyes debe sonar siempre a un abuelo: se prefieren las voces
// con nombre de hombre y se penaliza con fuerza cualquier voz con nombre de mujer.
const MALE_ES_HINTS = [
  'alvaro',
  'álvaro',
  'pablo',
  'jorge',
  'juan',
  'diego',
  'enrique',
  'mateo',
  'raul',
  'raúl',
  'sergio',
  'carlos',
  'manuel',
  'alejandro',
  'andres',
  'andrés',
  'fernando',
  'gabriel',
  'hugo',
  'ivan',
  'iván',
  'javier',
  'jose',
  'josé',
  'luis',
  'miguel',
  'pedro',
  'ricardo',
  'victor',
  'víctor',
  'joaquin',
  'joaquín',
  'oscar',
  'óscar',
  'ramon',
  'ramón',
  'santiago',
  'tomas',
  'tomás',
  'xavier',
  'francisco',
  'alberto',
  'gonzalo',
  'hector',
  'héctor',
  'julio',
  'marcos',
  'mario',
  'nestor',
  'néstor',
  'roberto',
  'vicente',
  'cristian',
  'daniel',
  'emilio',
  'federico',
  'gustavo',
  'ignacio',
  'leonardo',
  'nicolas',
  'nicolás',
  'sebastian',
  'sebastián',
  'adolfo',
  'augusto',
  'cesar',
  'césar',
  'claudio',
  'gaspar',
  'melchor',
  'baltasar',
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
  'william',
  'james',
  'henry',
  'charles',
  'edward',
  'richard',
  'benjamin',
  'samuel',
  'joseph',
  'david',
  'peter',
  'simon',
  'male',
  'uk english male',
  'us english male',
];

const FEMALE_ES_HINTS = [
  'monica',
  'mónica',
  'paulina',
  'elsa',
  'sabina',
  'elvira',
  'estados unidos',
  'cristina',
  'julia',
  'marta',
  'nuria',
  'olga',
  'lucia',
  'lucía',
  'maria',
  'maría',
  'laura',
  'elena',
  'carmen',
  'isabel',
  'sofia',
  'sofía',
  'carolina',
  'claudia',
  'valentina',
  'camila',
  'ximena',
  'andrea',
  'fernanda',
  'gabriela',
  'patricia',
  'veronica',
  'verónica',
  'beatriz',
  'teresa',
  'gloria',
  'sonia',
  'silvia',
  'raquel',
  'noelia',
  'pilar',
  'rocio',
  'rocío',
  'amparo',
  'dulce',
  'marisol',
  'rosa',
  'ana',
  'female',
  'mujer',
];

const FEMALE_EN_HINTS = [
  'zira',
  'susan',
  'hazel',
  'jenny',
  'kelly',
  'kimberly',
  'lisa',
  'michelle',
  'natasha',
  'nicole',
  'samantha',
  'sandra',
  'tina',
  'victoria',
  'zoe',
  'ava',
  'allison',
  'kate',
  'catherine',
  'serena',
  'karen',
  'moira',
  'tessa',
  'fiona',
  'veena',
  'female',
  'woman',
  'girl',
];

const ROBOTIC_HINTS = ['espeak', 'festival', 'flite', 'pico', 'mbrola'];

type CloudTtsState = 'unknown' | 'ok' | 'unavailable';
// Si /api/tts responde 503 (sin clave de Google configurada) o 429, no se vuelve a
// pedir durante la sesión: la voz del navegador arranca sin esperar a la red.
let cloudTtsState: CloudTtsState = 'unknown';

class VoiceNarratorEngine {
  private introAudio: HTMLAudioElement | null = null;
  private speaking = false;
  private activeToken = 0;
  private pauseTimer: number | null = null;
  private endCallback: (() => void) | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private primed = false;
  // iOS descarta utterances sin referencia viva: se guarda la actual para que no se la
  // lleve el recolector de basura a mitad de frase.
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  constructor() {
    this.prime();
  }

  /** Precarga las voces del navegador al arrancar (iOS las deja vacías hasta voiceschanged). */
  public prime(): void {
    if (this.primed || !this.isSupported()) return;
    this.primed = true;
    const synth = window.speechSynthesis;
    this.cachedVoices = synth.getVoices();
    synth.addEventListener('voiceschanged', () => {
      this.cachedVoices = synth.getVoices();
    });
  }

  /**
   * iPhone/iPad solo permiten usar la voz del navegador si la PRIMERA llamada a speak()
   * ocurre dentro del gesto del usuario (toque en el botón). El resto del narrador es
   * asíncrono (espera audios y red), así que aquí se "desbloquea" de forma sincrónica.
   */
  public unlock(): void {
    if (!this.isSupported()) return;
    try {
      const synth = window.speechSynthesis;
      const warmUp = new SpeechSynthesisUtterance(' ');
      warmUp.volume = 0;
      warmUp.rate = 2;
      synth.speak(warmUp);
    } catch {
      // ignore
    }
  }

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
    if (this.cachedVoices.length > 0) return this.cachedVoices;
    const synth = window.speechSynthesis;
    const initial = synth.getVoices();
    if (initial.length > 0) {
      this.cachedVoices = initial;
      return initial;
    }

    return new Promise((resolve) => {
      let resolved = false;
      const done = () => {
        if (resolved) return;
        resolved = true;
        synth.removeEventListener('voiceschanged', done);
        this.cachedVoices = synth.getVoices();
        resolve(this.cachedVoices);
      };
      synth.addEventListener('voiceschanged', done);
      window.setTimeout(done, 1800);
    });
  }

  private pickBestVoice(voices: SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice | null {
    if (!voices.length) return null;

    const nameOf = (v: SpeechSynthesisVoice) => v.name.toLowerCase();
    const langOf = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace('_', '-');
    const maleHints = lang === 'es' ? MALE_ES_HINTS : MALE_EN_HINTS;
    const femaleHints = lang === 'es' ? FEMALE_ES_HINTS : FEMALE_EN_HINTS;
    const isMale = (v: SpeechSynthesisVoice) => maleHints.some((h) => nameOf(v).includes(h));
    const isFemale = (v: SpeechSynthesisVoice) => femaleHints.some((h) => nameOf(v).includes(h));

    const isPrimaryLang = (v: SpeechSynthesisVoice) =>
      lang === 'es'
        ? langOf(v).startsWith('es-es')
        : langOf(v).startsWith('en-gb') || langOf(v).startsWith('en-us');
    const isFamilyLang = (v: SpeechSynthesisVoice) =>
      lang === 'es' ? langOf(v).startsWith('es') : langOf(v).startsWith('en');

    const scoreVoice = (v: SpeechSynthesisVoice): number => {
      const name = nameOf(v);
      let score = isPrimaryLang(v) ? 25 : 8;
      if (ROBOTIC_HINTS.some((r) => name.includes(r))) score -= 120;
      if (name.includes('neural') || name.includes('natural') || name.includes('online'))
        score += 35;
      if (name.includes('enhanced') || name.includes('premium') || name.includes('google'))
        score += 20;
      if (name.includes('microsoft')) score += 12;
      if (isMale(v)) score += 40;
      // La voz debe ser siempre de hombre: penalización muy fuerte para voces femeninas.
      if (isFemale(v)) score -= 300;
      return score;
    };

    // Prioridad: 1) hombre con acento principal, 2) hombre del mismo idioma,
    // 3) acento principal, 4) mismo idioma. Así se evita la voz de mujer por defecto
    // de iOS/Android cuando existe cualquier voz masculina disponible.
    const pools = [
      voices.filter((v) => isPrimaryLang(v) && isMale(v)),
      voices.filter((v) => isFamilyLang(v) && isMale(v)),
      voices.filter((v) => isPrimaryLang(v)),
      voices.filter((v) => isFamilyLang(v)),
    ];
    for (const pool of pools) {
      if (pool.length > 0) {
        return [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ?? null;
      }
    }
    return null;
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
    // Sincrónico, dentro del gesto del usuario (botón "Escuchar mensaje de voz").
    const requestToken = this.activeToken;
    this.unlock();
    const customVoiceUrl = await getCustomAudioUrl('voice');
    // Si se pulsó "Colgar"/"Detener" (o el componente se desmontó) mientras cargaba
    // la voz grabada, no se arranca el audio: stop() ya incrementó el token.
    if (requestToken !== this.activeToken) return;
    if (!this.isSupported() && !customVoiceUrl && typeof Audio === 'undefined') {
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
      if (this.currentUtterance) {
        this.currentUtterance.onend = null;
        this.currentUtterance.onerror = null;
        this.currentUtterance = null;
      }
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
        this.currentUtterance = utterance;
        synth.speak(utterance);
      };

      speakClause(0);
    };

    const startCloudOrBrowserSpeech = async () => {
      if (this.activeToken !== token) return;
      // Español: voz natural del personaje; si falla, usar el respaldo del navegador.
      if (lang === 'es' && typeof Audio !== 'undefined') {
        const cloudUrl = await fetchElevenTtsAudio(text, lang, entity);
        if (this.activeToken !== token) return;
        if (cloudUrl) {
          try {
            const audio = new Audio(cloudUrl);
            audio.volume = 1;
            this.introAudio = audio;
            audio.addEventListener('ended', () => finish(false));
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
      }
      await startClauseStory();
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
            void startCloudOrBrowserSpeech();
          } else {
            finish(false);
          }
        });
        audio.addEventListener('error', () => {
          this.introAudio = null;
          if (this.isSupported()) {
            void startCloudOrBrowserSpeech();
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
          void startCloudOrBrowserSpeech();
        });
        audio.addEventListener('error', () => {
          this.introAudio = null;
          void startCloudOrBrowserSpeech();
        });
        await audio.play();
        return;
      } catch {
        this.introAudio = null;
      }
    }

    await startCloudOrBrowserSpeech();
  }
}

const ttsCache = new Map<string, string>();

async function fetchElevenTtsAudio(text: string, lang: Lang, entity: EntityId): Promise<string | null> {
  if (cloudTtsState === 'unavailable') return null;
  const key = `${lang}:${entity}:${text}`;
  const cached = ttsCache.get(key);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, lang, entity }),
      signal: controller.signal,
    });
    if (res.status === 503 || res.status === 429) {
      // Sin configuración o límite alcanzado:
      // no repetir la petición en cada reproducción.
      cloudTtsState = 'unavailable';
      return null;
    }
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      audioBase64?: string;
    } | null;
    if (!data?.ok || !data.audioBase64) return null;

    const dataUrl = `data:audio/mp3;base64,${data.audioBase64}`;
    ttsCache.set(key, dataUrl);
    cloudTtsState = 'ok';
    return dataUrl;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Guion corto de la "llamada" de Papá Noel / Reyes con el nombre, la ciudad y el logro del niño. */
export function buildCallSpeech(profile: ChildProfile, lang: Lang): string {
  const name = (profile.name || (lang === 'es' ? 'Lucía' : 'Emma')).trim().split(/\s+/)[0];
  const city = (profile.city || (lang === 'es' ? 'Sevilla' : 'London')).trim();
  const achievement = normalizeInlineText(
    profile.achievement,
    lang === 'es'
      ? 'aprendió a montar en bici sin ruedines'
      : 'learned to ride a bike without training wheels',
  );
  const advice = (profile.advice || '').trim();
  const adviceLine = advice ? ` ${advice}` : '';
  const entity: EntityId = lang === 'en' ? 'santa' : profile.entity;

  if (lang === 'en') {
    return `Hello? Hello? Is that ${name}? Ho, ho, ho! It's me, Santa Claus, calling from my workshop at the North Pole. My elves told me that this year you ${achievement}, and I am so proud of you.${adviceLine} Tonight my sleigh flies over ${city}, so leave a couple of cookies by the tree and go to bed early. Sleep tight, ${name}. See you very soon. Ho, ho, ho!`;
  }
  if (entity === 'reyes') {
    return `¿Hola? ¿Eres ${name}? ¡Hola! Soy Melchor, y te llamo desde Oriente, con Gaspar y Baltasar aquí a mi lado. Hemos visto que este año ${achievement}, y estamos muy contentos contigo.${adviceLine} Esta noche seguimos la estrella hasta ${city}: deja tus zapatos bien limpios junto a la puerta y un poco de agua para los camellos. Ahora descansa, ${name}. Que duermas bien. ¡Nos vemos muy pronto!`;
  }
  return `¿Hola? ¿Eres ${name}? ¡Ho, ho, ho! Soy Papá Noel, y te llamo desde mi taller del Polo Norte, entre juguetes y renos. Mis elfos me han contado que este año ${achievement}, y estoy muy orgulloso de ti.${adviceLine} Esta noche mi trineo pasa por ${city}, así que deja unas galletas junto al árbol y acuéstate pronto. Descansa, ${name}. ¡Nos vemos muy pronto! ¡Ho, ho, ho!`;
}

export const voiceNarrator = new VoiceNarratorEngine();

// Normaliza un texto escrito por el padre para insertarlo en mitad de una frase de la carta:
// quita la puntuación final y baja la mayúscula inicial (salvo siglas), de modo que
// "Aprendió a nadar." -> "...que este año aprendió a nadar".
export function normalizeInlineText(value: string | undefined, fallback: string): string {
  const cleaned = (value || '').trim().replace(/[\s.,;:!]+$/u, '');
  if (!cleaned) return fallback;
  const firstWord = cleaned.split(/\s+/)[0] ?? '';
  if (firstWord.length > 1 && firstWord === firstWord.toUpperCase()) return cleaned;
  return cleaned.charAt(0).toLowerCase() + cleaned.slice(1);
}

export function buildCertificateSpeech(profile: ChildProfile, lang: Lang): string {
  const name = (profile.name || (lang === 'es' ? 'Sofía' : 'Emma')).trim();
  const city = (profile.city || (lang === 'es' ? 'Madrid' : 'London')).trim();
  const achievement = normalizeInlineText(
    profile.achievement,
    lang === 'es'
      ? 'aprendió a montar en bici sin ruedines'
      : 'learned to ride a bike without training wheels',
  );
  const gift = normalizeInlineText(
    profile.gift,
    lang === 'es' ? 'una sorpresa muy especial' : 'a very special surprise',
  );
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

export interface LetterParagraphs {
  salutation: string;
  body: string;
  giftLine: string;
  traditionLine: string;
  closing: string;
}

export function buildLetterParagraphs(
  profile: ChildProfile,
  lang: Lang,
  variantIndex = 0,
): LetterParagraphs {
  const name = (profile.name || (lang === 'es' ? 'Lucía' : 'Emma')).trim();
  const city = (profile.city || (lang === 'es' ? 'Sevilla' : 'London')).trim();
  const achievement = normalizeInlineText(
    profile.achievement,
    lang === 'es'
      ? 'aprendió a montar en bici sin ruedines'
      : 'learned to ride a bike without training wheels',
  );
  const gift = normalizeInlineText(
    profile.gift,
    lang === 'es' ? 'una sorpresa muy especial' : 'a very special surprise',
  );
  const entity: EntityId = lang === 'en' ? 'santa' : profile.entity;
  const v = Math.abs(variantIndex) % 4;

  if (lang === 'en') {
    const variants: LetterParagraphs[] = [
      {
        salutation: `Dearest ${name},`,
        body: `Sitting by the warm fireplace at the North Pole, the elves and I beamed when we saw the report from ${city}: you ${achievement}.`,
        giftLine: `I tucked a golden ribbon around our note about ${gift}.`,
        traditionLine: `Leave a glass of milk and two cookies near the tree before bedtime.`,
        closing: `Sleep peacefully tonight—we only land once the house is quiet.`,
      },
      {
        salutation: `Hello ${name} in ${city}!`,
        body: `While checking the northern star maps with Rudolph, we noticed something wonderful about your year: you ${achievement}.`,
        giftLine: `Our workshop list has a special corner reserved for your wish of ${gift}.`,
        traditionLine: `Set out a little treat by the stockings and drift off early tonight.`,
        closing: `Keep shining with that kind heart, my friend.`,
      },
      {
        salutation: `My dear ${name},`,
        body: `Even from across the snowy rooftops above ${city}, your kindness stood out all year—especially how you ${achievement}.`,
        giftLine: `Mrs. Claus reminded me twice to check the sleigh compartment for ${gift}.`,
        traditionLine: `A warm cookie and a carrot for the reindeer will be plenty by the tree.`,
        closing: `Close your eyes tight and dream big tonight.`,
      },
      {
        salutation: `Warmest greetings, ${name}!`,
        body: `Before the sleigh lifts off toward ${city}, I wanted to write this personally because I heard you ${achievement}.`,
        giftLine: `Everything is tagged with your name in our workshop, keeping ${gift} in mind.`,
        traditionLine: `Hang your stocking, dim the lights, and let the quiet night do the rest.`,
        closing: `With a big wink from the North Pole, see you before sunrise.`,
      },
    ];
    return variants[v];
  }

  if (entity === 'reyes') {
    const variants: LetterParagraphs[] = [
      {
        salutation: `Hola, ${name}:`,
        body: `Desde la ruta de Oriente hemos seguido la estrella hasta ${city}, muy orgullosos de saber que este año ${achievement}.`,
        giftLine: `Ya anotamos en nuestro pergamino de viaje tu ilusión por ${gift}.`,
        traditionLine: `No olvides dejar tus zapatos limpios y un poco de agua para los camellos.`,
        closing: `Duerme pronto esta noche; la comitiva real llega cuando la casa descansa.`,
      },
      {
        salutation: `¡Hola, ${name}, allá en ${city}!`,
        body: `Mientras preparábamos los cofres junto a Gaspar y Baltasar, nos alegró muchísimo comprobar que ${achievement}.`,
        giftLine: `Nuestro paje real lleva bien apuntado tu deseo de ${gift}.`,
        traditionLine: `Pon un par de polvorones o un trocito de turrón junto a tus zapatos antes de acostarte.`,
        closing: `Que esta noche sueñes en grande; en unas horas pasamos por tu salón.`,
      },
      {
        salutation: `Para ${name}, con cariño de tus Reyes de Oriente:`,
        body: `Las estrellas nos contaron lo bien que te has portado en ${city} y nos emocionó saber que ${achievement}.`,
        giftLine: `En la caravana hemos guardado sitio preferente recordando ${gift}.`,
        traditionLine: `Deja un cuenco con agua fresca para los camellos y los zapatos bien ordenados.`,
        closing: `Cierra los ojos y descansa: la mañana del 6 de enero te espera una sorpresa.`,
      },
      {
        salutation: `Un abrazo desde Oriente, ${name},`,
        body: `Antes de cruzar los tejados de ${city}, queríamos dedicarte estas líneas porque sabemos que este año ${achievement}.`,
        giftLine: `Melchor revisó dos veces el equipaje para tener muy presente ${gift}.`,
        traditionLine: `Recuerda dejar luz tenue en el árbol y tus zapatos listos junto a la puerta.`,
        closing: `Descansa con alegría; los Reyes Magos nunca olvidan una promesa.`,
      },
    ];
    return variants[v];
  }

  const santaEsVariants: LetterParagraphs[] = [
    {
      salutation: `Para ${name}, con cariño desde el Polo Norte,`,
      body: `Junto a la chimenea de mi cabaña, mis elfos y yo sonreímos al ver desde ${city} que este año ${achievement}.`,
      giftLine: `He guardado un rincón especial en el trineo recordando tu deseo de ${gift}.`,
      traditionLine: `Deja un vaso de leche y unas galletas junto al árbol antes de dormir.`,
      closing: `Duerme profundamente esta noche; llegamos en silencio cuando todos descansan.`,
    },
    {
      salutation: `¡Jo, jo, jo! Hola, ${name}:`,
      body: `Revisando la ruta hacia ${city} con mis renos, nos dio una alegría enorme saber que ${achievement}.`,
      giftLine: `En mi cuaderno dorado está subrayado tu deseo de ${gift}.`,
      traditionLine: `Un par de galletas y una zanahoria para Rodolfo serán suficientes junto al árbol.`,
      closing: `Acuéstate temprano hoy y deja que la noche haga su trabajo.`,
    },
    {
      salutation: `Un mensaje muy especial para ${name}, en ${city},`,
      body: `Aunque haya mucha nieve por aquí, nos llegó clarísima la noticia de que este año ${achievement}.`,
      giftLine: `Mamá Noel me ayudó a revisar la bolsa del trineo pensando en ${gift}.`,
      traditionLine: `Prepara tus calcetines y un vaso de leche antes de apagar la luz.`,
      closing: `Sigue teniendo ese corazón tan valiente; nos vemos antes del amanecer.`,
    },
    {
      salutation: `¡Saludos desde el Polo Norte, ${name}!`,
      body: `Antes de despegar rumbo a ${city}, quise escribirte estas palabras porque sé que ${achievement}.`,
      giftLine: `Ya llevamos la etiqueta con tu nombre preparada, sin olvidar ${gift}.`,
      traditionLine: `Deja todo recogido en el salón y ve a la cama con ilusión.`,
      closing: `Un abrazo enorme de tu viejo amigo que te recuerda todo el año.`,
    },
  ];
  return santaEsVariants[v];
}

export function buildLetterSpeech(
  profile: ChildProfile,
  lang: Lang,
  variantIndex = 0,
): string {
  const parts = buildLetterParagraphs(profile, lang, variantIndex);
  const advice = (profile.advice || '').trim();
  const adviceLine = advice ? ` ${advice}` : '';
  const entity: EntityId = lang === 'en' ? 'santa' : profile.entity;
  const signOff =
    lang === 'en'
      ? 'With love, Santa Claus.'
      : entity === 'reyes'
        ? 'Con cariño, Melchor, Gaspar y Baltasar.'
        : 'Con todo cariño, Papá Noel.';

  return `${parts.salutation} ${parts.body} ${parts.giftLine} ${parts.traditionLine}${adviceLine} ${parts.closing} ${signOff}`;
}
