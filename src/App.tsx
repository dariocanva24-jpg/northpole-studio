import { useEffect, useState } from 'react';
import type {
  AccessMode,
  AccessTier,
  ChildProfile,
  EntityId,
  Lang,
  ModuleId,
  VerificationPayload,
  VerifyReason,
} from './types/studio';
import { TRANSLATIONS } from './i18n/translations';
import { initAnalytics, trackEvent } from './utils/analytics';
import {
  clearAccessMode,
  loadAccessMode,
  loadAccessTier,
  loadMaxChildren,
  revalidateStoredSession,
  saveDemoAccess,
  saveUnlockedAccess,
  verifyAccessCode,
  type LicenseVerifyResult,
} from './utils/auth';
import { preloadMagicAsset, royalAudio } from './utils/audio';
import { voiceNarrator } from './utils/voiceNarrator';
import { CommandCenter } from './components/CommandCenter';
import { LandingAccess } from './components/LandingAccess';
import { SnowCanvas } from './components/SnowCanvas';
import {
  ActivateView,
  GraciasView,
  StatusView,
} from './components/StatusAndActivateViews';
import { UnlockModal } from './components/UnlockModal';
import { VerificationView } from './components/VerificationView';

const LEGACY_PROFILE_KEY = 'np_oriente_profile_v1';
const PROFILES_STORAGE_KEY = 'np_oriente_profiles_v1';
const ACTIVE_PROFILE_KEY = 'np_oriente_active_profile_v1';
const LANG_STORAGE_KEY = 'np_oriente_lang_v1';
const DEMO_PROFILE_KEY = 'np_oriente_demo_profile_v1';

type RoutePage = 'app' | 'activar' | 'gracias' | 'estado';

function detectRoutePage(pathname: string): RoutePage {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '/activar') return 'activar';
  if (clean === '/gracias') return 'gracias';
  if (clean === '/estado') return 'estado';
  return 'app';
}

function parseVerifyFromLocation(search: string, pathname: string): VerificationPayload | null {
  const params = new URLSearchParams(search);
  const rawLang = params.get('lang');
  const lang: Lang = rawLang === 'en' ? 'en' : 'es';
  const rawEntity = params.get('entity');
  const entity: EntityId = rawEntity === 'reyes' && lang === 'es' ? 'reyes' : 'santa';

  if (params.get('demo_qr') === '1') {
    // Nombre del niño editado en el ejemplo (fn); si falta, la muestra por defecto.
    const demoFirst = ((params.get('fn') || '').trim().split(/\s+/)[0]) || (lang === 'es' ? 'Lucía' : 'Emma');
    return {
      id: 'demo',
      firstName: demoFirst,
      entity,
      lang,
      status: 'demo',
    };
  }

  if (params.get('v') === 'local' || params.get('verify') === '1') {
    const rawFirst =
      params.get('fn') || params.get('name') || (lang === 'es' ? 'Lucía' : 'Emma');
    return {
      id: 'local',
      firstName: rawFirst.trim().split(/\s+/)[0] || (lang === 'es' ? 'Lucía' : 'Emma'),
      entity,
      lang,
      status: 'valid',
    };
  }

  const vMatch = pathname.match(/^\/v\/([a-zA-Z0-9_-]{8,64})$/);
  if (vMatch) {
    return {
      id: vMatch[1],
      firstName: lang === 'es' ? 'Lucía' : 'Emma',
      entity,
      lang,
      status: 'valid',
    };
  }

  return null;
}

function getDemoSampleProfile(lang: Lang): ChildProfile {
  return lang === 'es'
    ? {
        id: 'demo-child',
        name: 'Lucía',
        age: '7',
        city: 'Sevilla',
        cityLat: 37.3891,
        cityLon: -5.9845,
        achievement: 'aprendió a montar en bici sin ruedines',
        gift: 'un telescopio espacial',
        advice: '',
        entity: 'reyes',
      }
    : {
        id: 'demo-child',
        name: 'Emma',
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

function loadDemoProfile(lang: Lang): ChildProfile {
  try {
    const raw = localStorage.getItem(DEMO_PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ChildProfile>;
      if (parsed && typeof parsed.name === 'string') {
        return { ...getDemoSampleProfile(lang), ...parsed, id: 'demo-child' };
      }
    }
  } catch {
    // ignore
  }
  return getDemoSampleProfile(lang);
}

function isDemoSampleProfile(profile: ChildProfile, lang: Lang): boolean {
  const sample = getDemoSampleProfile(lang);
  return (
    profile.name.trim() === sample.name &&
    profile.city.trim() === sample.city &&
    profile.age.trim() === sample.age
  );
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
        return parsed.slice(0, 8).map((p, idx) => ({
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

  const [routePage, setRoutePage] = useState<RoutePage>(() =>
    typeof window !== 'undefined' ? detectRoutePage(window.location.pathname) : 'app',
  );
  const [accessMode, setAccessMode] = useState<AccessMode>(() => loadAccessMode());
  const [accessTier, setAccessTier] = useState<AccessTier>(() => loadAccessTier());
  const [maxChildren, setMaxChildren] = useState<number>(() => loadMaxChildren());
  const [profiles, setProfiles] = useState<ChildProfile[]>(() => loadInitialProfiles());
  const [demoProfile, setDemoProfile] = useState<ChildProfile>(() => loadDemoProfile(lang));
  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_PROFILE_KEY);
      if (savedId) return savedId;
    } catch {
      // ignore
    }
    return 'child-1';
  });

  const isDemo = accessMode !== 'unlocked';
  const effectiveProfiles = isDemo ? [demoProfile] : profiles.slice(0, maxChildren);
  const activeProfile = isDemo
    ? demoProfile
    : (effectiveProfiles.find((p) => p.id === activeProfileId) ??
      effectiveProfiles[0] ??
      getDefaultProfile(lang));

  const [verifyPayload, setVerifyPayload] = useState<VerificationPayload | null>(() =>
    typeof window !== 'undefined'
      ? parseVerifyFromLocation(window.location.search, window.location.pathname)
      : null,
  );
  const [activeTab, setActiveTab] = useState<ModuleId>('radar');
  const [showHome, setShowHome] = useState<boolean>(() => loadAccessMode() === 'locked');
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const initialKeyParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('key') || ''
      : '';
  const [activateStatus, setActivateStatus] = useState<'verifying' | 'error'>(() =>
    initialKeyParam ? 'verifying' : 'error',
  );
  const [activateReason, setActivateReason] = useState<VerifyReason | undefined>(
    initialKeyParam ? undefined : 'missing',
  );

  const handleUnlock = (result: LicenseVerifyResult) => {
    saveUnlockedAccess(result);
    const tier = result.tier || 'familiar';
    const nextMax = result.maxChildren ?? (tier === 'uno' ? 1 : tier === 'casa' ? 8 : 4);
    // Si el papá ya probó con los datos de su hijo en la demo y el perfil real
    // sigue siendo el de fábrica, lo heredamos: al activar ya está todo cargado.
    if (!isDemoSampleProfile(demoProfile, lang)) {
      setProfiles((prev) => {
        if (prev.length === 0) return prev;
        const first = prev[0];
        const factory = getDefaultProfile(lang, first.id);
        const isFactory =
          first.name.trim() === factory.name && first.city.trim() === factory.city;
        if (!isFactory) return prev;
        return prev.map((p, idx) => (idx === 0 ? { ...demoProfile, id: p.id } : p));
      });
    }
    setAccessMode('unlocked');
    setAccessTier(tier);
    setMaxChildren(nextMax);
    setShowHome(false);
    setRoutePage('app');
    if (window.location.pathname !== '/') {
      window.history.replaceState({}, '', '/');
    }
  };

  const runActivateKey = async (rawKey: string) => {
    const clean = rawKey.trim();
    if (!clean) {
      setActivateStatus('error');
      setActivateReason('missing');
      return;
    }
    setActivateStatus('verifying');
    setActivateReason(undefined);
    const result = await verifyAccessCode(clean, true);
    if (result.ok) {
      trackEvent('license_activated', {
        tier: result.tier || 'familiar',
        source: 'activate_route',
      });
      handleUnlock(result);
    } else {
      setActivateStatus('error');
      setActivateReason(result.reason);
      if (routePage !== 'activar') {
        window.history.pushState({}, '', '/activar');
        setRoutePage('activar');
      }
    }
  };

  useEffect(() => {
    initAnalytics();
    preloadMagicAsset();
    trackEvent('page_view', { path: window.location.pathname });

    if (detectRoutePage(window.location.pathname) === 'activar') {
      const key = new URLSearchParams(window.location.search).get('key')?.trim();
      if (key) {
        void verifyAccessCode(key, true).then((result) => {
          if (result.ok) {
            trackEvent('license_activated', {
              tier: result.tier || 'familiar',
              source: 'activate_route',
            });
            handleUnlock(result);
          } else {
            setActivateStatus('error');
            setActivateReason(result.reason);
          }
        });
      }
    }

    void revalidateStoredSession().then((status) => {
      if (status.mode === 'unlocked') {
        setAccessMode('unlocked');
        setAccessTier(status.tier);
        setMaxChildren(status.maxChildren);
        setShowHome(false);
      } else if (status.mode === 'locked') {
        setAccessMode('locked');
      }
    });

    const onPopState = () => {
      setRoutePage(detectRoutePage(window.location.pathname));
      setVerifyPayload(
        parseVerifyFromLocation(window.location.search, window.location.pathname),
      );
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  useEffect(() => {
    try {
      localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(demoProfile));
    } catch {
      // ignore
    }
  }, [demoProfile]);

  const navigateTo = (path: string, page: RoutePage) => {
    window.history.pushState({}, '', path);
    setRoutePage(page);
    setVerifyPayload(null);
  };

  const handleUpdateActiveProfile = (next: ChildProfile) => {
    if (isDemo) {
      // Demo editable: el papá prueba con los datos de su hijo.
      // Todo lo generado sigue con marca de agua (isDemo=true en los renderers).
      setDemoProfile(next);
      return;
    }
    setProfiles((prev) => prev.map((p) => (p.id === next.id ? next : p)));
  };

  const handleAddSibling = () => {
    if (isDemo || effectiveProfiles.length >= maxChildren) return;
    const defaultNames = TRANSLATIONS[lang].profileBar.siblingDefaultNames;
    const nextIdx = profiles.length;
    const nextName =
      defaultNames[nextIdx] ||
      (lang === 'es' ? `Niño ${nextIdx + 1}` : `Child ${nextIdx + 1}`);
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
    setProfiles((prev) => [...prev.slice(0, maxChildren - 1), newChild]);
    setActiveProfileId(newChild.id);
  };

  const handleRemoveSibling = (id: string) => {
    if (isDemo || profiles.length <= 1) return;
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

    // Si la demo nunca se editó, cambia el perfil de ejemplo al del nuevo idioma.
    setDemoProfile((prev) =>
      isDemoSampleProfile(prev, lang) ? getDemoSampleProfile(nextLang) : prev,
    );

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

  const handleStartDemo = (initialTab: ModuleId = 'radar') => {
    if (accessMode === 'locked') {
      saveDemoAccess();
      setAccessMode('demo');
    }
    // Gesto de usuario: aprovecharlo para arrancar navidad.mp3 / reyes.mp3 en la landing.
    if (!royalAudio.isEnabled()) {
      royalAudio.setEntity(lang === 'en' ? 'santa' : activeProfile.entity);
      royalAudio.startAmbient();
      setSoundEnabled(true);
    }
    setActiveTab(initialTab);
    setShowHome(false);
    setRoutePage('app');
  };

  const handleLogout = () => {
    clearAccessMode();
    voiceNarrator.stop();
    royalAudio.stopAmbient();
    setSoundEnabled(false);
    setAccessMode('locked');
    setAccessTier('familiar');
    setMaxChildren(4);
    setShowHome(true);
  };

  const handleToggleSound = () => {
    const next = royalAudio.toggle();
    setSoundEnabled(next);
  };

  const handleOpenVerifyUrl = (url: string) => {
    try {
      const parsed = new URL(url, window.location.origin);
      const isShortKvUrl = /^\/v\/[a-zA-Z0-9_-]{8,64}$/.test(parsed.pathname);
      if (isShortKvUrl && parsed.origin === window.location.origin) {
        window.open(parsed.toString(), '_blank', 'noopener,noreferrer');
        return;
      }
      const payload = parseVerifyFromLocation(parsed.search, parsed.pathname);
      if (payload) {
        window.history.pushState({}, '', parsed.pathname + parsed.search);
        setVerifyPayload(payload);
      }
    } catch {
      // ignore
    }
  };

  const handleExitVerify = () => {
    window.history.pushState({}, '', '/');
    setVerifyPayload(null);
  };

  return (
    <div className="bg-enchanted-night relative min-h-screen overflow-x-clip text-ivory">
      <SnowCanvas intensity={52} />

      {verifyPayload ? (
        <VerificationView payload={verifyPayload} onExitVerify={handleExitVerify} />
      ) : routePage === 'activar' ? (
        <ActivateView
          lang={lang}
          status={activateStatus}
          reason={activateReason}
          initialKey={initialKeyParam}
          onRetryKey={runActivateKey}
          onGoHome={() => navigateTo('/', 'app')}
        />
      ) : routePage === 'gracias' ? (
        <GraciasView
          lang={lang}
          onActivateKey={runActivateKey}
          onGoHome={() => navigateTo('/', 'app')}
        />
      ) : routePage === 'estado' ? (
        <StatusView lang={lang} onGoHome={() => navigateTo('/', 'app')} />
      ) : accessMode === 'locked' || showHome ? (
        <LandingAccess
          lang={lang}
          onChangeLang={handleChangeLang}
          onUnlock={handleUnlock}
          onStartDemo={handleStartDemo}
          onOpenStatus={() => navigateTo('/estado', 'estado')}
        />
      ) : (
        <CommandCenter
          lang={lang}
          accessMode={accessMode}
          accessTier={accessTier}
          maxChildren={maxChildren}
          activeTab={activeTab}
          profiles={effectiveProfiles}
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
          onOpenStatus={() => navigateTo('/estado', 'estado')}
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
