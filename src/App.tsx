import { useEffect, useState } from 'react';
import type {
  AccessMode,
  ChildProfile,
  EntityId,
  Lang,
  ModuleId,
  VerificationPayload,
} from './types/studio';
import { TRANSLATIONS } from './i18n/translations';
import {
  clearAccessMode,
  loadAccessMode,
  saveDemoAccess,
  saveUnlockedAccess,
} from './utils/auth';
import { royalAudio } from './utils/audio';
import { voiceNarrator } from './utils/voiceNarrator';
import { CommandCenter } from './components/CommandCenter';
import { LandingAccess } from './components/LandingAccess';
import { SnowCanvas } from './components/SnowCanvas';
import { UnlockModal } from './components/UnlockModal';
import { VerificationView } from './components/VerificationView';

const LEGACY_PROFILE_KEY = 'np_oriente_profile_v1';
const PROFILES_STORAGE_KEY = 'np_oriente_profiles_v1';
const ACTIVE_PROFILE_KEY = 'np_oriente_active_profile_v1';
const LANG_STORAGE_KEY = 'np_oriente_lang_v1';

function parseVerifyFromSearch(search: string): VerificationPayload | null {
  const params = new URLSearchParams(search);
  if (!params.get('verify')) return null;

  const rawLang = params.get('lang');
  const lang: Lang = rawLang === 'en' ? 'en' : 'es';
  const rawEntity = params.get('entity');
  const entity: EntityId = rawEntity === 'reyes' && lang === 'es' ? 'reyes' : 'santa';

  return {
    name: params.get('name') || (lang === 'es' ? 'Sofía' : 'Emma'),
    entity,
    city: params.get('city') || (lang === 'es' ? 'Madrid' : 'London'),
    achievement:
      params.get('ach') ||
      (lang === 'es'
        ? 'aprendió a montar en bici sin ruedines'
        : 'learned to ride a bike without training wheels'),
    lang,
    code: params.get('code') || 'NP26-ROYAL-01',
  };
}

function getDefaultProfile(lang: Lang, id = 'child-1', nameOverride?: string): ChildProfile {
  return lang === 'es'
    ? {
        id,
        name: nameOverride || 'Sofía',
        age: '7',
        city: 'Madrid',
        cityLat: 40.4168,
        cityLon: -3.7038,
        achievement: 'aprendió a montar en bici sin ruedines',
        gift: 'un telescopio espacial',
        advice: '',
        entity: 'reyes',
      }
    : {
        id,
        name: nameOverride || 'Emma',
        age: '7',
        city: 'London',
        cityLat: 51.5072,
        cityLon: -0.1276,
        achievement: 'learned to ride a bike without training wheels',
        gift: 'a stargazing telescope',
        advice: '',
        entity: 'santa',
      };
}

function loadInitialProfiles(): ChildProfile[] {
  try {
    const rawList = localStorage.getItem(PROFILES_STORAGE_KEY);
    if (rawList) {
      const parsed = JSON.parse(rawList) as ChildProfile[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.slice(0, 4).map((p, idx) => ({
          ...p,
          id: p.id || `child-${idx + 1}`,
        }));
      }
    }
    const legacy = localStorage.getItem(LEGACY_PROFILE_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy) as Partial<ChildProfile>;
      return [
        {
          ...getDefaultProfile('es', 'child-1'),
          ...parsed,
          id: parsed.id || 'child-1',
        },
      ];
    }
  } catch {
    // ignore
  }
  return [getDefaultProfile('es', 'child-1')];
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'es') return saved;
    } catch {
      // ignore
    }
    return 'es';
  });

  const [accessMode, setAccessMode] = useState<AccessMode>(() => loadAccessMode());
  const [profiles, setProfiles] = useState<ChildProfile[]>(() => loadInitialProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_PROFILE_KEY);
      if (savedId) return savedId;
    } catch {
      // ignore
    }
    return 'child-1';
  });

  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? getDefaultProfile(lang);

  const [verifyPayload, setVerifyPayload] = useState<VerificationPayload | null>(() =>
    typeof window !== 'undefined' ? parseVerifyFromSearch(window.location.search) : null,
  );
  const [activeTab, setActiveTab] = useState<ModuleId>('certificate');
  const [showHome, setShowHome] = useState<boolean>(() => loadAccessMode() === 'locked');
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles));
      localStorage.setItem(ACTIVE_PROFILE_KEY, activeProfile.id);
    } catch {
      // ignore
    }
    royalAudio.setEntity(lang === 'en' ? 'santa' : activeProfile.entity);
  }, [profiles, activeProfile, lang]);

  const handleUpdateActiveProfile = (next: ChildProfile) => {
    setProfiles((prev) => prev.map((p) => (p.id === next.id ? next : p)));
  };

  const handleAddSibling = () => {
    if (profiles.length >= 4) return;
    const defaultNames = TRANSLATIONS[lang].profileBar.siblingDefaultNames;
    const nextIdx = profiles.length;
    const nextName = defaultNames[nextIdx] || (lang === 'es' ? `Niño ${nextIdx + 1}` : `Child ${nextIdx + 1}`);
    const achList = TRANSLATIONS[lang].profileBar.achievementOptions;
    const base = getDefaultProfile(lang, `child-${Date.now()}`, nextName);
    const newChild: ChildProfile = {
      ...base,
      city: activeProfile.city,
      cityLat: activeProfile.cityLat,
      cityLon: activeProfile.cityLon,
      entity: activeProfile.entity,
      achievement: achList[nextIdx % achList.length] || base.achievement,
    };
    setProfiles((prev) => [...prev, newChild]);
    setActiveProfileId(newChild.id);
  };

  const handleRemoveSibling = (id: string) => {
    if (profiles.length <= 1) return;
    const nextList = profiles.filter((p) => p.id !== id);
    setProfiles(nextList);
    if (activeProfileId === id && nextList[0]) {
      setActiveProfileId(nextList[0].id);
    }
  };

  const handleChangeLang = (nextLang: Lang) => {
    voiceNarrator.stop();
    setLang(nextLang);
    if (nextLang === lang) return;

    const prevOptions = TRANSLATIONS[lang].profileBar.achievementOptions;
    const nextOptions = TRANSLATIONS[nextLang].profileBar.achievementOptions;
    const prevAdviceOptions = TRANSLATIONS[lang].profileBar.adviceOptions;
    const nextAdviceOptions = TRANSLATIONS[nextLang].profileBar.adviceOptions;

    setProfiles((prevList) =>
      prevList.map((prof, idx) => {
        const presetIdx = prevOptions.indexOf(prof.achievement);
        const nextAchievement =
          presetIdx >= 0 && nextOptions[presetIdx] ? nextOptions[presetIdx] : prof.achievement;

        const advIdx = prof.advice ? prevAdviceOptions.indexOf(prof.advice) : -1;
        const nextAdvice =
          advIdx >= 0 && nextAdviceOptions[advIdx] ? nextAdviceOptions[advIdx] : prof.advice;

        const defaultGiftPrev =
          lang === 'es' ? 'un telescopio espacial' : 'a stargazing telescope';
        const defaultGiftNext =
          nextLang === 'es' ? 'un telescopio espacial' : 'a stargazing telescope';
        const nextGift = prof.gift.trim() === defaultGiftPrev ? defaultGiftNext : prof.gift;

        if (
          idx === 0 &&
          nextLang === 'en' &&
          prof.name === 'Sofía' &&
          (prof.city === 'Madrid' || prof.city === 'Londres')
        ) {
          return { ...getDefaultProfile('en', prof.id), advice: nextAdvice };
        }
        if (
          idx === 0 &&
          nextLang === 'es' &&
          prof.name === 'Emma' &&
          (prof.city === 'London' || prof.city === 'Madrid')
        ) {
          return { ...getDefaultProfile('es', prof.id), advice: nextAdvice };
        }

        const citySwap: Record<string, string> =
          nextLang === 'en'
            ? { Madrid: 'London', Londres: 'London', 'Nueva York': 'New York', París: 'Paris' }
            : { London: 'Londres', 'New York': 'Nueva York', Paris: 'París' };
        const mappedCity = citySwap[prof.city.trim()] ?? prof.city;
        const mappedCoords =
          mappedCity === 'London' || mappedCity === 'Londres'
            ? { cityLat: 51.5072, cityLon: -0.1276 }
            : {};

        return {
          ...prof,
          city: mappedCity,
          ...mappedCoords,
          achievement: nextAchievement,
          gift: nextGift,
          advice: nextAdvice,
        };
      }),
    );
  };

  const handleUnlock = async (code: string) => {
    await saveUnlockedAccess(code);
    setAccessMode('unlocked');
    setShowHome(false);
  };

  const handleStartDemo = (initialTab: ModuleId = 'certificate') => {
    if (accessMode === 'locked') {
      saveDemoAccess();
      setAccessMode('demo');
    }
    setActiveTab(initialTab);
    setShowHome(false);
  };

  const handleLogout = () => {
    clearAccessMode();
    voiceNarrator.stop();
    royalAudio.stopAmbient();
    setSoundEnabled(false);
    setAccessMode('locked');
    setShowHome(true);
  };

  const handleToggleSound = () => {
    const next = royalAudio.toggle();
    setSoundEnabled(next);
  };

  const handleOpenVerifyUrl = (url: string) => {
    try {
      const parsed = new URL(url);
      const payload = parseVerifyFromSearch(parsed.search);
      if (payload) {
        window.history.pushState({}, '', parsed.search);
        setVerifyPayload(payload);
      }
    } catch {
      // ignore
    }
  };

  const handleExitVerify = () => {
    window.history.pushState({}, '', window.location.pathname);
    setVerifyPayload(null);
  };

  return (
    <div className="bg-enchanted-night relative min-h-screen overflow-x-clip text-ivory">
      <SnowCanvas intensity={52} />

      {verifyPayload ? (
        <VerificationView payload={verifyPayload} onExitVerify={handleExitVerify} />
      ) : accessMode === 'locked' || showHome ? (
        <LandingAccess
          lang={lang}
          onChangeLang={handleChangeLang}
          onUnlock={handleUnlock}
          onStartDemo={handleStartDemo}
        />
      ) : (
        <CommandCenter
          lang={lang}
          accessMode={accessMode}
          activeTab={activeTab}
          profiles={profiles}
          activeProfile={activeProfile}
          soundEnabled={soundEnabled}
          onSelectTab={(tab) => {
            voiceNarrator.stop();
            setActiveTab(tab);
          }}
          onGoHome={() => {
            voiceNarrator.stop();
            setShowHome(true);
          }}
          onChangeLang={handleChangeLang}
          onSelectProfile={(id) => {
            voiceNarrator.stop();
            setActiveProfileId(id);
          }}
          onAddSibling={handleAddSibling}
          onRemoveSibling={handleRemoveSibling}
          onUpdateProfile={handleUpdateActiveProfile}
          onToggleSound={handleToggleSound}
          onRequestUnlock={() => setUnlockModalOpen(true)}
          onLogout={handleLogout}
          onOpenVerifyUrl={handleOpenVerifyUrl}
        />
      )}

      <UnlockModal
        open={unlockModalOpen}
        lang={lang}
        onClose={() => setUnlockModalOpen(false)}
        onUnlocked={handleUnlock}
      />
    </div>
  );
}

export default App;
