export type AnalyticsEventName =
  | 'page_view'
  | 'demo_start'
  | 'voice_play'
  | 'call_play'
  | 'paywall_open'
  | 'checkout_click'
  | 'license_activated';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    va?: (event: string, data?: Record<string, unknown>) => void;
  }
}

let gaLoaded = false;

export function initAnalytics(): void {
  if (typeof window === 'undefined' || gaLoaded) return;
  const gaId = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim();
  if (!gaId) return;

  gaLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', gaId, { anonymize_ip: true });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
  document.head.appendChild(script);
}

const SRC_KEY = 'np_src_v1';

/**
 * Marca de origen de la campaña (?ref=instagram, ?utm_source=tiktok...). Se guarda
 * en sessionStorage para que valga durante toda la visita, porque los navegadores
 * internos de Instagram/TikTok no siempre envían la página de origen.
 */
function campaignSource(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = (params.get('ref') || params.get('utm_source') || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .slice(0, 24);
    if (fromUrl) {
      sessionStorage.setItem(SRC_KEY, fromUrl);
      return fromUrl;
    }
    return sessionStorage.getItem(SRC_KEY) || '';
  } catch {
    return '';
  }
}

/**
 * Contador propio (€0, sin cookies, sin datos personales): cada evento se envía a
 * /api/track y se suma al día en curso. Permite ver el embudo real en /stats.
 */
function trackFirstParty(
  name: AnalyticsEventName,
  params?: Record<string, string | number | boolean>,
): void {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  try {
    const src = campaignSource();
    const body = JSON.stringify({
      event: name,
      path: window.location.pathname,
      ref: document.referrer || '',
      ...(src ? { src } : {}),
      ...params,
    });
    void fetch('/api/track', {
      method: 'POST',
      headers: { 'content-type': 'text/plain;charset=UTF-8' },
      body,
      keepalive: true,
    }).catch(() => {
      // nunca bloquear la experiencia por analítica
    });
  } catch {
    // never block UX for analytics
  }
}

export function trackEvent(
  name: AnalyticsEventName,
  params?: Record<string, string | number | boolean>,
): void {
  if (typeof window === 'undefined') return;
  trackFirstParty(name, params);
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, params || {});
    }
    if (typeof window.va === 'function') {
      window.va('event', { name, ...params });
    }
  } catch {
    // never block UX for analytics
  }
}
