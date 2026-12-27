import { type ChangeEvent, lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crown,
  Globe,
  Lock,
  LockOpen,
  LogOut,
  Mic,
  Music,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  VolumeX,
} from 'lucide-react';
import type { AccessMode, AccessTier, ChildProfile, EntityId, Lang, ModuleId } from '../types/studio';
import { SITE_CONFIG } from '../config/site';
import { CUSTOM_ACHIEVEMENT_VALUE, TRANSLATIONS } from '../i18n/translations';
import { royalAudio } from '../utils/audio';
import {
  clearCustomAudio,
  getCustomAudioMeta,
  loadCustomVoiceMode,
  saveCustomAudio,
  saveCustomVoiceMode,
  type CustomAudioMeta,
  type CustomAudioSlot,
  type CustomVoiceMode,
} from '../utils/customAudioStore';
import { voiceNarrator } from '../utils/voiceNarrator';
import { VoiceRecorder } from './VoiceRecorder';
import { BottomGoldNav, TopEditorialNav, type NavSectionId } from './BottomGoldNav';
import { CityAutocompleteInput } from './CityAutocompleteInput';
import { FooterLegal } from './FooterLegal';
import { ModuleRadar } from './ModuleRadar';
import { DosMananasMark } from './BrandMark';

const ModuleCertificate = lazy(() =>
  import('./ModuleCertificate').then((mod) => ({ default: mod.ModuleCertificate })),
);
const ModuleNightProof = lazy(() =>
  import('./ModuleNightProof').then((mod) => ({ default: mod.ModuleNightProof })),
);
const ModuleVault = lazy(() =>
  import('./ModuleVault').then((mod) => ({ default: mod.ModuleVault })),
);
const RealWorldRadarMap = lazy(() =>
  import('./RealWorldRadarMap').then((mod) => ({ default: mod.RealWorldRadarMap })),
);

interface CommandCenterProps {
  lang: Lang;
  accessMode: AccessMode;
  accessTier: AccessTier;
  maxChildren: number;
  activeTab: ModuleId;
  profiles: ChildProfile[];
  activeProfile: ChildProfile;
  soundEnabled: boolean;
  onSelectTab: (tab: ModuleId) => void;
  onGoHome: () => void;
  onChangeLang: (lang: Lang) => void;
  onSelectProfile: (id: string) => void;
  onAddSibling: () => void;
  onRemoveSibling: (id: string) => void;
  onUpdateProfile: (profile: ChildProfile) => void;
  onToggleSound: () => void;
  onRequestUnlock: () => void;
  onLogout: () => void;
  onOpenVerifyUrl: (url: string) => void;
  onOpenStatus: () => void;
}

export function CommandCenter({
  lang,
  accessMode,
  accessTier,
  maxChildren,
  activeTab,
  profiles,
  activeProfile: profile,
  soundEnabled,
  onSelectTab,
  onGoHome,
  onChangeLang,
  onSelectProfile,
  onAddSibling,
  onRemoveSibling,
  onUpdateProfile,
  onToggleSound,
  onRequestUnlock,
  onLogout,
  onOpenVerifyUrl,
  onOpenStatus,
}: CommandCenterProps) {
  const t = TRANSLATIONS[lang];
  const [profileExpanded, setProfileExpanded] = useState(false);
  const [showParentMap, setShowParentMap] = useState(false);
  const [customAdviceProfileId, setCustomAdviceProfileId] = useState<string | null>(null);
  const [musicMeta, setMusicMeta] = useState<CustomAudioMeta | null>(null);
  const [voiceMeta, setVoiceMeta] = useState<CustomAudioMeta | null>(null);
  const [voiceMode, setVoiceMode] = useState<CustomVoiceMode>(() => loadCustomVoiceMode());
  const [audioUploadError, setAudioUploadError] = useState<string | null>(null);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);
  const musicInputRef = useRef<HTMLInputElement | null>(null);
  const voiceInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const [m, v] = await Promise.all([
        getCustomAudioMeta('music'),
        getCustomAudioMeta('voice'),
      ]);
      if (!mounted) return;
      setMusicMeta(m);
      setVoiceMeta(v);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleAudioUpload = async (
    slot: CustomAudioSlot,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const looksLikeAudio =
      file.type.startsWith('audio/') ||
      /\.(mp3|wav|m4a|ogg|aac|opus|flac|webm)$/i.test(file.name);
    if (!looksLikeAudio) {
      setAudioUploadError(t.customAudio.invalidFile);
      return;
    }

    setAudioUploadError(null);
    try {
      const meta = await saveCustomAudio(slot, file);
      if (slot === 'music') {
        setMusicMeta(meta);
        royalAudio.reloadAmbientIfPlaying();
      } else {
        setVoiceMeta(meta);
        voiceNarrator.stop();
      }
    } catch {
      setAudioUploadError(t.customAudio.invalidFile);
    }
  };

  const handleRemoveAudio = async (slot: CustomAudioSlot) => {
    setAudioUploadError(null);
    await clearCustomAudio(slot);
    if (slot === 'music') {
      setMusicMeta(null);
      royalAudio.reloadAmbientIfPlaying();
    } else {
      setVoiceMeta(null);
      voiceNarrator.stop();
    }
  };

  const handleChangeVoiceMode = (mode: CustomVoiceMode) => {
    setVoiceMode(mode);
    saveCustomVoiceMode(mode);
  };

  const achievementOptions = t.profileBar.achievementOptions;
  const isPresetAchievement = achievementOptions.includes(profile.achievement);
  const [customAchProfileId, setCustomAchProfileId] = useState<string | null>(null);

  const adviceOptions = t.profileBar.adviceOptions;
  const currentAdvice = (profile.advice || '').trim();
  const adviceSelectValue =
    customAdviceProfileId === profile.id ||
    (currentAdvice.length > 0 && !adviceOptions.includes(currentAdvice))
      ? '__CUSTOM__'
      : currentAdvice;

  const isDemo = accessMode !== 'unlocked';

  const updateField = <K extends keyof ChildProfile>(key: K, value: ChildProfile[K]) => {
    onUpdateProfile({ ...profile, [key]: value });
  };

  const updateCityManual = (city: string) => {
    onUpdateProfile({
      ...profile,
      city,
      cityLat: undefined,
      cityLon: undefined,
    });
  };

  const updateCityLocation = (city: string, lat: number, lon: number) => {
    onUpdateProfile({
      ...profile,
      city,
      cityLat: lat,
      cityLon: lon,
    });
  };

  const handleSelectAchievement = (val: string) => {
    if (val === CUSTOM_ACHIEVEMENT_VALUE) {
      setCustomAchProfileId(profile.id);
      if (isPresetAchievement) {
        updateField('achievement', '');
      }
    } else {
      setCustomAchProfileId(null);
      updateField('achievement', val);
    }
  };

  const handleBottomNav = (section: NavSectionId) => {
    if (section === 'home') {
      onGoHome();
      return;
    }
    onSelectTab(section);
  };

  const selectValue =
    customAchProfileId === profile.id ||
    (!isPresetAchievement && profile.achievement.trim().length > 0)
      ? CUSTOM_ACHIEVEMENT_VALUE
      : isPresetAchievement
        ? profile.achievement
        : CUSTOM_ACHIEVEMENT_VALUE;
  const effectiveEntity = lang === 'en' ? 'santa' : profile.entity;
  const entityShort = t.entities[effectiveEntity].shortName;

  return (
    <div className="relative z-10 flex min-h-[100dvh] w-full flex-col items-center justify-center sm:px-4">
      <div className="app-mobile-shell flex flex-col">
        {/* Compact Native Header (Mobile) + Unified Editorial Top Bar (Desktop) */}
        <header className="sticky top-0 z-30 border-b border-gold-royal/25 bg-night-deep/95 px-3.5 py-2.5 sm:rounded-t-[32px] lg:rounded-t-[28px] lg:px-6 lg:py-3">
          <div className="flex items-center justify-between gap-2 lg:gap-4">
            <div className="flex min-w-0 items-center gap-2">
              <DosMananasMark className="h-7 w-7 shrink-0" />
              <div className="min-w-0">
                <p className="font-display truncate text-xs font-bold text-gold-champagne lg:text-sm">
                  {SITE_CONFIG.brandName}
                </p>
                <div className="flex items-center gap-1.5">
                  {isDemo ? (
                    <span className="text-[11px] font-semibold text-gold-royal">
                      {t.header.demoBadge}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-mint-live">
                      <Crown className="h-2.5 w-2.5" />
                      {t.header.unlockedBadge}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <TopEditorialNav active={activeTab} lang={lang} onSelect={handleBottomNav} />

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? t.header.soundOn : t.header.soundOff}
                className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors ${
                  soundEnabled
                    ? 'border-gold-champagne/70 bg-gold-royal/20 text-gold-champagne'
                    : 'border-gold-royal/25 bg-night-panel text-ivory-muted hover:text-ivory'
                }`}
              >
                {soundEnabled ? (
                  <Music className="h-3.5 w-3.5 animate-pulse" strokeWidth={1.75} />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </button>

              <div className="inline-flex h-8 items-center rounded-lg border border-gold-royal/30 bg-night-panel p-0.5">
                <button
                  type="button"
                  onClick={() => onChangeLang('es')}
                  className={`h-6 cursor-pointer rounded px-1.5 text-[11px] font-bold transition-colors ${
                    lang === 'es'
                      ? 'bg-gradient-to-r from-gold-champagne to-gold-royal text-[var(--gold-ink)]'
                      : 'text-ivory-muted hover:text-ivory'
                  }`}
                >
                  ES
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLang('en')}
                  className={`h-6 cursor-pointer rounded px-1.5 text-[11px] font-bold transition-colors ${
                    lang === 'en'
                      ? 'bg-gradient-to-r from-gold-champagne to-gold-royal text-[var(--gold-ink)]'
                      : 'text-ivory-muted hover:text-ivory'
                  }`}
                >
                  EN
                </button>
              </div>

              {isDemo && (
                <button
                  type="button"
                  onClick={onRequestUnlock}
                  className="btn-lacre inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs"
                >
                  <LockOpen className="h-3 w-3" strokeWidth={2.2} />
                  <span>{lang === 'es' ? 'Activar' : 'Unlock'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onLogout}
                title={t.header.exitAccess}
                aria-label={t.header.exitAccess}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gold-royal/25 bg-night-panel text-ivory-muted transition-colors hover:border-gold-royal/60 hover:text-ivory"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content: 430px Mobile Flow -> 1360px Widescreen Studio */}
        <main className="flex-1 space-y-4 px-3.5 pb-6 pt-3.5 lg:space-y-6 lg:px-8 lg:py-6">
          {/* Discrete Collapsible Profile & Multi-Sibling Bar */}
          <section className="card-velvet relative z-20 overflow-visible rounded-2xl">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center justify-between gap-2 px-3 py-2 lg:px-4 lg:py-2.5">
                <button
                  type="button"
                  onClick={() => setProfileExpanded((prev) => !prev)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                >
                  <UserCheck className="h-4 w-4 shrink-0 text-gold-royal" strokeWidth={1.75} />
                  <p className="truncate text-xs font-medium text-ivory-warm lg:text-sm">
                    <span className="font-semibold text-ivory">
                      {profile.name || t.profileBar.namePlaceholder}
                    </span>
                    {profile.city ? `, ${profile.city}` : ''}
                    <span className="text-gold-champagne"> · {entityShort}</span>
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setProfileExpanded((prev) => !prev)}
                  className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-gold-royal/40 bg-night-panel px-2.5 text-xs font-semibold text-gold-champagne transition-colors hover:border-gold-champagne lg:hidden"
                >
                  <Pencil className="h-3 w-3" strokeWidth={1.75} />
                  <span>{profileExpanded ? t.profileBar.doneBtn : t.profileBar.editBtn}</span>
                  {profileExpanded ? (
                    <ChevronUp className="h-3 w-3" strokeWidth={1.75} />
                  ) : (
                    <ChevronDown className="h-3 w-3" strokeWidth={1.75} />
                  )}
                </button>
              </div>

              {/* Quick Multi-Sibling Selector Strip (up to 4 siblings) */}
              <div className="flex flex-wrap items-center gap-1.5 border-t border-gold-royal/15 px-3 py-2 lg:border-t-0 lg:px-4 lg:py-2.5">
                {profiles.map((child) => {
                  const isActive = child.id === profile.id;
                  const canRemove = !isDemo && profiles.length > 1;
                  const removing = pendingRemoveId === child.id;
                  return (
                    <div key={child.id} className="inline-flex flex-col items-start">
                      <div
                        className={`inline-flex items-center rounded-full border text-xs font-semibold transition-colors ${
                          isActive
                            ? 'border-gold-champagne bg-gold-royal/25 text-gold-champagne'
                            : 'border-gold-royal/25 bg-night-panel text-ivory-muted hover:text-ivory'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectProfile(child.id)}
                          className="cursor-pointer px-2.5 py-1"
                        >
                          {child.name.trim() || t.profileBar.namePlaceholder}
                        </button>
                        {canRemove && (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingRemoveId((prev) => (prev === child.id ? null : child.id))
                            }
                            aria-label={`${t.profileBar.removeSiblingBtn}: ${child.name}`}
                            title={t.profileBar.removeSiblingBtn}
                            className="mr-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-ivory-dim transition-colors hover:bg-wax/70 hover:text-ivory"
                          >
                            <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                          </button>
                        )}
                      </div>
                      {removing && canRemove && (
                        <div className="mt-1 inline-flex items-center gap-1 rounded-lg border border-gold-royal/35 bg-night-surface px-2 py-1 text-[11px] text-ivory-warm">
                          <span>{t.profileBar.removeSiblingConfirm.replace('{name}', child.name.trim() || t.profileBar.namePlaceholder)}</span>
                          <button
                            type="button"
                            onClick={() => {
                              onRemoveSibling(child.id);
                              setPendingRemoveId(null);
                            }}
                            className="cursor-pointer rounded-full bg-wax px-2 py-0.5 font-semibold text-ivory hover:bg-wax/80"
                          >
                            {t.profileBar.removeSiblingBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingRemoveId(null)}
                            className="cursor-pointer rounded-full border border-gold-royal/35 px-2 py-0.5 text-ivory-muted hover:text-ivory"
                          >
                            {t.profileBar.doneBtn}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {!isDemo && profiles.length < maxChildren ? (
                  <button
                    type="button"
                    onClick={onAddSibling}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-dashed border-gold-royal/45 bg-night-panel px-2.5 py-1 text-xs font-semibold text-gold-royal transition-colors hover:border-gold-champagne hover:text-gold-champagne"
                  >
                    <Plus className="h-3 w-3" strokeWidth={2} />
                    <span>{t.profileBar.addSiblingBtn.replace(/^\+\s*/, '')}</span>
                  </button>
                ) : !isDemo && profiles.length >= maxChildren ? (
                  <span className="text-xs text-ivory-dim">
                    {lang === 'es'
                      ? maxChildren === 1
                        ? 'Pase Único: 1 niño'
                        : `Máximo ${maxChildren} niños en tu pase`
                      : maxChildren === 1
                        ? 'Single Pass: 1 child'
                        : `Up to ${maxChildren} children on your pass`}
                  </span>
                ) : null}

                <button
                  type="button"
                  onClick={() => setProfileExpanded((prev) => !prev)}
                  className="ml-1 hidden h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-gold-royal/45 bg-night-panel px-3 text-xs font-semibold text-gold-champagne transition-colors hover:border-gold-champagne lg:inline-flex"
                >
                  <Pencil className="h-3 w-3" strokeWidth={1.75} />
                  <span>{profileExpanded ? t.profileBar.doneBtn : t.profileBar.editBtn}</span>
                  {profileExpanded ? (
                    <ChevronUp className="h-3 w-3" strokeWidth={1.75} />
                  ) : (
                    <ChevronDown className="h-3 w-3" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            {profileExpanded && isDemo && (
              <div className="border-t border-gold-royal/20 bg-night-deep px-4 py-4">
                <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-gold-royal/30 bg-night-panel p-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-gold-champagne">
                      <Lock className="h-3.5 w-3.5" />
                      <span>{t.profileBar.demoEditTitle}</span>
                    </p>
                    <p className="text-xs text-ivory-muted">{t.profileBar.demoEditDesc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={onRequestUnlock}
                    className="btn-lacre inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs"
                  >
                    <LockOpen className="h-3.5 w-3.5" />
                    <span>{lang === 'es' ? 'Activar acceso' : 'Activate access'}</span>
                  </button>
                </div>
              </div>
            )}

            {profileExpanded && (
              <div className="grid grid-cols-1 gap-4 border-t border-gold-royal/20 bg-night-deep px-3.5 pb-4 pt-3 lg:grid-cols-12 lg:gap-6 lg:px-5 lg:py-5">
                <div className="space-y-3 lg:col-span-6">
                  {lang === 'es' && (
                    <div>
                      <span className="mb-1.5 block text-xs font-medium text-ivory-muted">
                        {t.profileBar.entityLabel}
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {(['santa', 'reyes'] as EntityId[]).map((ent) => {
                          const selected = profile.entity === ent;
                          return (
                            <button
                              key={ent}
                              type="button"
                              onClick={() => updateField('entity', ent)}
                              className={`flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition-colors ${
                                selected
                                  ? 'border-gold-champagne bg-gold-royal/20 text-gold-champagne'
                                  : 'border-gold-royal/25 bg-night-panel text-ivory-muted hover:text-ivory'
                              }`}
                            >
                              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                              <span>{t.entities[ent].shortName}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2.5">
                    <label className="col-span-2 block">
                      <span className="mb-1 block text-xs font-medium text-ivory-muted">
                        {t.profileBar.nameLabel}
                      </span>
                      <input
                        type="text"
                        value={profile.name}
                        onChange={(e) => updateField('name', e.target.value)}
                        placeholder={t.profileBar.namePlaceholder}
                        className="input-royal h-10 text-sm"
                      />
                    </label>

                    <label className="col-span-1 block">
                      <span className="mb-1 block text-xs font-medium text-ivory-muted">
                        {t.profileBar.ageLabel}
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={profile.age}
                        onChange={(e) => updateField('age', e.target.value)}
                        placeholder={t.profileBar.agePlaceholder}
                        className="input-royal h-10 text-sm"
                      />
                    </label>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-ivory-muted">
                        {t.profileBar.cityLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowParentMap((prev) => !prev)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-gold-royal/45 bg-night-panel px-2.5 py-0.5 text-[11px] font-semibold text-gold-champagne transition-colors hover:border-gold-champagne"
                      >
                        <Globe className="h-3 w-3 text-gold-royal" strokeWidth={1.75} />
                        <span>
                          {showParentMap
                            ? lang === 'es'
                              ? 'Ocultar mapa'
                              : 'Hide map'
                            : lang === 'es'
                              ? 'Mapa global'
                              : 'Global map'}
                        </span>
                      </button>
                    </div>

                    <CityAutocompleteInput
                      value={profile.city}
                      lang={lang}
                      compact
                      placeholder={t.profileBar.cityPlaceholder}
                      ariaLabel={t.profileBar.cityLabel}
                      onManualChange={updateCityManual}
                      onSelectLocation={(cityName, lat, lon) => {
                        updateCityLocation(cityName, lat, lon);
                        setShowParentMap(true);
                      }}
                    />

                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {(lang === 'es'
                        ? [
                            { name: 'Madrid', lat: 40.4168, lon: -3.7038 },
                            { name: 'Mallorca', lat: 39.5696, lon: 2.6502 },
                            { name: 'Londres', lat: 51.5072, lon: -0.1276 },
                            { name: 'París', lat: 48.8566, lon: 2.3522 },
                            { name: 'Buenos Aires', lat: -34.6037, lon: -58.3816 },
                          ]
                        : [
                            { name: 'London', lat: 51.5072, lon: -0.1276 },
                            { name: 'Mallorca', lat: 39.5696, lon: 2.6502 },
                            { name: 'New York', lat: 40.7128, lon: -74.006 },
                            { name: 'Toronto', lat: 43.6532, lon: -79.3832 },
                            { name: 'Sydney', lat: -33.8688, lon: 151.2093 },
                          ]
                      ).map((sample) => (
                        <button
                          key={sample.name}
                          type="button"
                          onClick={() => {
                            updateCityLocation(sample.name, sample.lat, sample.lon);
                            setShowParentMap(true);
                          }}
                          className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                            profile.city.trim().toLowerCase() === sample.name.toLowerCase()
                              ? 'border-gold-champagne bg-gold-royal/20 text-gold-champagne'
                              : 'border-gold-royal/25 bg-night-panel text-ivory-muted hover:text-ivory'
                          }`}
                        >
                          {sample.name}
                        </button>
                      ))}
                    </div>

                    {showParentMap && (
                      <div className="mt-2.5 space-y-1.5">
                        <Suspense
                          fallback={
                            <div className="flex h-[240px] items-center justify-center rounded-xl border border-gold-royal/30 bg-night-panel text-xs text-ivory-muted">
                              {lang === 'es' ? 'Cargando mapa...' : 'Loading map...'}
                            </div>
                          }
                        >
                          <RealWorldRadarMap
                            city={profile.city || (lang === 'es' ? 'Sevilla' : 'London')}
                            lat={profile.cityLat}
                            lon={profile.cityLon}
                            entityKey={effectiveEntity}
                            lang={lang}
                            onPinCoords={(pinLat, pinLon) =>
                              updateCityLocation(
                                profile.city || (lang === 'es' ? 'Sevilla' : 'London'),
                                pinLat,
                                pinLon,
                              )
                            }
                          />
                        </Suspense>
                        <p className="text-[11px] text-ivory-dim">
                          {lang === 'es'
                            ? 'Haz clic en el mapa para ajustar el punto exacto y pulsa «Listo» arriba antes de mostrarlo al niño.'
                            : 'Click anywhere on the map to fine-tune the pin, then tap "Done" above before showing the phone to your child.'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-3 lg:col-span-6">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-ivory-muted">
                      {t.profileBar.achievementLabel}
                    </span>
                    <div className="relative">
                      <select
                        value={selectValue}
                        onChange={(e) => handleSelectAchievement(e.target.value)}
                        className="input-royal h-10 cursor-pointer appearance-none pr-9 text-sm"
                      >
                        {achievementOptions.map((opt) => (
                          <option key={opt} value={opt} className="bg-night-navy text-ivory">
                            {opt}
                          </option>
                        ))}
                        <option
                          value={CUSTOM_ACHIEVEMENT_VALUE}
                          className="bg-night-navy font-semibold text-gold-champagne"
                        >
                          {t.profileBar.otherAchievementOption}
                        </option>
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-royal"
                        strokeWidth={1.75}
                      />
                    </div>
                  </label>

                  {selectValue === CUSTOM_ACHIEVEMENT_VALUE && (
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-gold-champagne">
                        {t.profileBar.customAchievementLabel}
                      </span>
                      <input
                        type="text"
                        value={profile.achievement}
                        onChange={(e) => updateField('achievement', e.target.value)}
                        placeholder={t.profileBar.customAchievementPlaceholder}
                        className="input-royal h-10 border-gold-royal/55 text-sm"
                      />
                    </label>
                  )}

                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-ivory-muted">
                      {t.profileBar.giftLabel}
                    </span>
                    <input
                      type="text"
                      value={profile.gift}
                      onChange={(e) => updateField('gift', e.target.value)}
                      placeholder={t.profileBar.giftPlaceholder}
                      className="input-royal h-10 text-sm"
                    />
                  </label>

                  {/* Special Parent Advice (optional) */}
                  <div className="space-y-1.5">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-ivory-muted">
                        {t.profileBar.adviceLabel}
                      </span>
                      <div className="relative">
                        <select
                          value={adviceSelectValue}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === '__CUSTOM__') {
                              setCustomAdviceProfileId(profile.id);
                              if (adviceOptions.includes(currentAdvice)) {
                                updateField('advice', '');
                              }
                            } else {
                              setCustomAdviceProfileId(null);
                              updateField('advice', val);
                            }
                          }}
                          className="input-royal h-10 cursor-pointer appearance-none pr-9 text-sm"
                        >
                          <option value="" className="bg-night-navy text-ivory-dim">
                            {t.profileBar.adviceNoneOption}
                          </option>
                          {adviceOptions.map((opt) => (
                            <option key={opt} value={opt} className="bg-night-navy text-ivory">
                              {opt}
                            </option>
                          ))}
                          <option
                            value="__CUSTOM__"
                            className="bg-night-navy font-semibold text-gold-champagne"
                          >
                            {t.profileBar.adviceCustomOption}
                          </option>
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-royal"
                          strokeWidth={1.75}
                        />
                      </div>
                    </label>

                    {adviceSelectValue === '__CUSTOM__' && (
                      <input
                        type="text"
                        value={profile.advice || ''}
                        onChange={(e) => updateField('advice', e.target.value)}
                        placeholder={t.profileBar.advicePlaceholder}
                        className="input-royal h-10 border-gold-royal/55 text-sm"
                      />
                    )}
                  </div>

                  {/* Custom Audio Upload (Parent-Only, IndexedDB persisted) — bloqueado en demo */}
                  {!isDemo && (
                  <div className="space-y-2.5 rounded-xl border border-gold-royal/25 bg-night-obsidian/55 p-3">
                    <div>
                      <p className="text-xs font-semibold text-gold-champagne">
                        {t.customAudio.sectionTitle}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-ivory-dim">
                        {t.customAudio.sectionDesc}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {/* Music slot */}
                      <div className="flex flex-col justify-between gap-2 rounded-lg border border-gold-royal/20 bg-night-navy/60 p-2.5">
                        <div className="min-w-0">
                          <span className="flex items-center gap-1.5 text-[11px] font-medium text-ivory-muted">
                            <Music className="h-3.5 w-3.5 shrink-0 text-gold-royal" />
                            <span className="truncate">{t.customAudio.musicLabel}</span>
                          </span>
                          <p className="mt-1 truncate text-[11px] text-gold-champagne">
                            {musicMeta
                              ? `${musicMeta.name} (${t.customAudio.savedNote})`
                              : t.customAudio.musicDefaultTag}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            ref={musicInputRef}
                            type="file"
                            accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
                            onChange={(e) => void handleAudioUpload('music', e)}
                            className="sr-only"
                            aria-label={t.customAudio.musicLabel}
                          />
                          <button
                            type="button"
                            onClick={() => musicInputRef.current?.click()}
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gold-royal/40 bg-gold-royal/15 px-2.5 py-1.5 text-[11px] font-semibold text-gold-champagne transition hover:bg-gold-royal/25"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>
                              {musicMeta
                                ? t.customAudio.musicReplaceBtn
                                : t.customAudio.musicUploadBtn}
                            </span>
                          </button>
                          {musicMeta && (
                            <button
                              type="button"
                              onClick={() => void handleRemoveAudio('music')}
                              title={t.customAudio.removeBtn}
                              aria-label={`${t.customAudio.removeBtn} ${t.customAudio.musicLabel}`}
                              className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/10 p-1.5 text-rose-200 transition hover:bg-rose-500/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Voice slot */}
                      <div className="flex flex-col justify-between gap-2 rounded-lg border border-gold-royal/20 bg-night-navy/60 p-2.5">
                        <div className="min-w-0">
                          <span className="flex items-center gap-1.5 text-[11px] font-medium text-ivory-muted">
                            <Mic className="h-3.5 w-3.5 shrink-0 text-gold-royal" />
                            <span className="truncate">{t.customAudio.voiceLabel}</span>
                          </span>
                          <p className="mt-1 truncate text-[11px] text-gold-champagne">
                            {voiceMeta
                              ? `${voiceMeta.name} (${t.customAudio.savedNote})`
                              : t.customAudio.voiceDefaultTag}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            ref={voiceInputRef}
                            type="file"
                            accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
                            onChange={(e) => void handleAudioUpload('voice', e)}
                            className="sr-only"
                            aria-label={t.customAudio.voiceLabel}
                          />
                          {/* Grabar la voz del padre con el micrófono (alternativa a subir un audio) */}
                          <VoiceRecorder
                            lang={lang}
                            onError={(message) => setAudioUploadError(message || null)}
                            onSaved={async (file) => {
                              const meta = await saveCustomAudio('voice', file);
                              setVoiceMeta(meta);
                              voiceNarrator.stop();
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => voiceInputRef.current?.click()}
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gold-royal/40 bg-gold-royal/15 px-2.5 py-1.5 text-[11px] font-semibold text-gold-champagne transition hover:bg-gold-royal/25"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>
                              {voiceMeta
                                ? t.customAudio.voiceReplaceBtn
                                : t.customAudio.voiceUploadBtn}
                            </span>
                          </button>
                          {voiceMeta && (
                            <button
                              type="button"
                              onClick={() => void handleRemoveAudio('voice')}
                              title={t.customAudio.removeBtn}
                              aria-label={`${t.customAudio.removeBtn} ${t.customAudio.voiceLabel}`}
                              className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/10 p-1.5 text-rose-200 transition hover:bg-rose-500/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {voiceMeta && (
                      <div className="flex flex-col gap-1.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-[11px] text-ivory-muted">
                          {t.customAudio.voiceModeLabel}
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleChangeVoiceMode('replace')}
                            className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                              voiceMode === 'replace'
                                ? 'border-gold-royal bg-gold-royal/20 text-gold-champagne'
                                : 'border-gold-royal/25 bg-night-navy/50 text-ivory-dim hover:text-ivory'
                            }`}
                          >
                            {t.customAudio.voiceModeReplace}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleChangeVoiceMode('intro')}
                            className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                              voiceMode === 'intro'
                                ? 'border-gold-royal bg-gold-royal/20 text-gold-champagne'
                                : 'border-gold-royal/25 bg-night-navy/50 text-ivory-dim hover:text-ivory'
                            }`}
                          >
                            {t.customAudio.voiceModeIntro}
                          </button>
                        </div>
                      </div>
                    )}

                    {audioUploadError && (
                      <p className="text-[11px] font-medium text-rose-300">
                        {audioUploadError}
                      </p>
                    )}
                  </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Active Module Workspace */}
          <section>
            <Suspense
              fallback={
                <div className="card-velvet flex h-48 items-center justify-center rounded-2xl text-xs text-ivory-muted">
                  {lang === 'es' ? 'Cargando módulo...' : 'Loading module...'}
                </div>
              }
            >
              {activeTab === 'certificate' && (
                <ModuleCertificate
                  profile={profile}
                  profileIndex={Math.max(
                    0,
                    profiles.findIndex((item) => item.id === profile.id),
                  )}
                  lang={lang}
                  accessMode={accessMode}
                  onRequestUnlock={onRequestUnlock}
                  onOpenVerifyUrl={onOpenVerifyUrl}
                />
              )}
              {activeTab === 'radar' && (
                <ModuleRadar
                  profile={profile}
                  profileIndex={Math.max(
                    0,
                    profiles.findIndex((item) => item.id === profile.id),
                  )}
                  isDemo={isDemo}
                  lang={lang}
                  soundEnabled={soundEnabled}
                  onToggleSound={onToggleSound}
                />
              )}
              {activeTab === 'proof' && (
                <ModuleNightProof
                  lang={lang}
                  accessMode={accessMode}
                  onRequestUnlock={onRequestUnlock}
                  defaultEntity={profile.entity}
                />
              )}
              {activeTab === 'vault' && (
                <ModuleVault
                  lang={lang}
                  accessMode={accessMode}
                  accessTier={accessTier}
                  profiles={profiles}
                  onRequestUnlock={onRequestUnlock}
                />
              )}
            </Suspense>
          </section>
        </main>

        <FooterLegal lang={lang} onOpenStatus={onOpenStatus} />

        {/* Fixed Metallic Gold Bottom Navigation Bar */}
        <BottomGoldNav active={activeTab} lang={lang} onSelect={handleBottomNav} />
      </div>
    </div>
  );
}
