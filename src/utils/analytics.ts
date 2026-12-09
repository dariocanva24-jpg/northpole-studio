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

export function trackEvent(
  name: AnalyticsEventName,
  params?: Record<string, string | number | boolean>,
): void {
  if (typeof window === 'undefined') return;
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
