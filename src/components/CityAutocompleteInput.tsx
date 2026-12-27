import { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import type { Lang } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';
import { searchGlobalPlaces, type GeocodingMatch } from '../utils/worldMapGeo';

interface CityAutocompleteInputProps {
  value: string;
  lang: Lang;
  placeholder: string;
  ariaLabel?: string;
  compact?: boolean;
  onManualChange: (city: string) => void;
  onSelectLocation: (city: string, lat: number, lon: number) => void;
}

function CountryBadge({ code }: { code: string }) {
  const [imgFailed, setImgFailed] = useState(false);
  const cleanCode = code.trim().toLowerCase();

  if (!cleanCode || cleanCode.length !== 2) {
    return (
      <span className="inline-flex h-5 w-7 shrink-0 items-center justify-center rounded border border-gold-bright/35 bg-mint-well text-[10px] font-bold text-gold-bright">
        GPS
      </span>
    );
  }

  return (
    <span className="inline-flex h-5 w-7 shrink-0 items-center justify-center overflow-hidden rounded border border-gold-bright/30 bg-mint-well">
      {!imgFailed ? (
        <img
          src={`https://flagcdn.com/w40/${cleanCode}.png`}
          alt={cleanCode.toUpperCase()}
          className="h-full w-full object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className="text-[10px] font-bold text-gold-bright">{cleanCode.toUpperCase()}</span>
      )}
    </span>
  );
}

export function CityAutocompleteInput({
  value,
  lang,
  placeholder,
  ariaLabel,
  compact = false,
  onManualChange,
  onSelectLocation,
}: CityAutocompleteInputProps) {
  const [matches, setMatches] = useState<GeocodingMatch[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [noResults, setNoResults] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const skipValueRef = useRef<string | null>(null);
  const userTypedRef = useRef(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        userTypedRef.current = false;
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!userTypedRef.current) {
      return;
    }

    if (skipValueRef.current !== null && skipValueRef.current === value) {
      skipValueRef.current = null;
      return;
    }
    skipValueRef.current = null;

    const q = value.trim();
    if (q.length < 3) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await searchGlobalPlaces(q, lang, controller.signal);
        if (!controller.signal.aborted && userTypedRef.current) {
          setMatches(res);
          setNoResults(res.length === 0);
          setOpen(res.length > 0);
        }
      } catch {
        if (!controller.signal.aborted) {
          setMatches([]);
          setNoResults(true);
          setOpen(false);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 260);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [value, lang]);

  const handleSelect = (match: GeocodingMatch) => {
    userTypedRef.current = false;
    skipValueRef.current = match.name;
    setOpen(false);
    setMatches([]);
    onSelectLocation(match.name, match.latitude, match.longitude);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <MapPin
          className="pointer-events-none absolute left-3 h-4 w-4 shrink-0 text-gold-bright"
          strokeWidth={1.75}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => {
            const nextVal = e.target.value;
            userTypedRef.current = true;
            skipValueRef.current = null;
            if (nextVal.trim().length < 3) {
              setMatches([]);
              setNoResults(false);
              setOpen(false);
              setLoading(false);
            }
            onManualChange(nextVal);
          }}
          onFocus={() => {
            if (userTypedRef.current && matches.length > 0) setOpen(true);
          }}
          onBlur={() => {
            window.setTimeout(() => {
              userTypedRef.current = false;
              setOpen(false);
            }, 180);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder={placeholder}
          aria-label={ariaLabel}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          inputMode="search"
          className={
            compact
              ? 'h-10 w-full rounded-xl border border-gold-bright/30 bg-night-navy pl-9 pr-9 text-xs font-medium text-ivory placeholder:text-ivory-slate focus:border-gold-bright focus:outline-none sm:text-sm'
              : 'input-royal pl-9 pr-9'
          }
        />
        {loading && (
          <Loader2
            className="pointer-events-none absolute right-3 h-4 w-4 animate-spin text-gold-bright"
            strokeWidth={1.75}
          />
        )}
      </div>

      {noResults && !loading && value.trim().length >= 3 && (
        <p
          role="status"
          className="mt-1.5 rounded-lg border border-gold-royal/25 bg-night-panel px-3 py-2 text-[11px] leading-relaxed text-ivory-muted"
        >
          {TRANSLATIONS[lang].profileBar.cityNoResults.replace('{q}', value.trim())}
        </p>
      )}

      {open && matches.length > 0 && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-gold-bright/55 bg-night-navy p-1.5"
        >
          {matches.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onPointerDown={(e) => e.preventDefault()}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelect(item)}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-ivory transition-colors hover:bg-gold-bright/15 hover:text-gold-bright sm:text-sm"
              >
                <CountryBadge code={item.countryCode} />
                <span className="min-w-0 flex-1 truncate">{item.displayLabel}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
