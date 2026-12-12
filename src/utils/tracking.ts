export interface UtmAttribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  landingPage: string;
  referrer: string;
  capturedAt: string;
}

export interface TrackingConfig {
  gaMeasurementId: string;
  metaPixelId: string;
}

export interface FunnelEventRecord {
  id: string;
  event: string;
  label: string;
  value?: number;
  page: string;
  timestamp: string;
  params?: Record<string, string | number | boolean>;
}

const ATTRIBUTION_KEY = 'taberg_falls_attribution_v1';
const TRACKING_CONFIG_KEY = 'taberg_falls_tracking_config_v1';
const FUNNEL_EVENTS_KEY = 'taberg_falls_funnel_events_v1';

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[] };
    _fbq?: unknown;
  }
}

export function getSavedTrackingConfig(): TrackingConfig {
  const envGa = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined) || '';
  const envMeta = (import.meta.env.VITE_META_PIXEL_ID as string | undefined) || '';
  if (typeof window === 'undefined') {
    return { gaMeasurementId: envGa, metaPixelId: envMeta };
  }
  try {
    const raw = window.localStorage.getItem(TRACKING_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TrackingConfig>;
      return {
        gaMeasurementId: (parsed.gaMeasurementId || envGa || '').trim(),
        metaPixelId: (parsed.metaPixelId || envMeta || '').trim(),
      };
    }
  } catch {
    // Ignore storage access errors
  }
  return { gaMeasurementId: envGa.trim(), metaPixelId: envMeta.trim() };
}

export function saveTrackingConfig(config: TrackingConfig): TrackingConfig {
  const clean: TrackingConfig = {
    gaMeasurementId: config.gaMeasurementId.trim(),
    metaPixelId: config.metaPixelId.trim(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TRACKING_CONFIG_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage access errors
    }
    initializeTrackingPixels(clean);
  }
  return clean;
}

export function initializeTrackingPixels(configOverride?: TrackingConfig): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const config = configOverride || getSavedTrackingConfig();

  window.dataLayer = window.dataLayer || [];

  // Initialize Google Analytics 4 if a valid G- measurement ID is provided
  if (config.gaMeasurementId && /^G-[A-Z0-9]+$/i.test(config.gaMeasurementId)) {
    const gaScriptId = `tf-ga4-${config.gaMeasurementId}`;
    if (!document.getElementById(gaScriptId)) {
      const s = document.createElement('script');
      s.id = gaScriptId;
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
        config.gaMeasurementId
      )}`;
      document.head.appendChild(s);
    }
    if (!window.gtag) {
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer?.push(args as unknown as Record<string, unknown>);
      };
    }
    window.gtag('js', new Date());
    window.gtag('config', config.gaMeasurementId, { send_page_view: false });
  }

  // Initialize Meta Pixel if a numeric Pixel ID is provided
  if (config.metaPixelId && /^\d{8,20}$/.test(config.metaPixelId)) {
    const fbScriptId = `tf-meta-${config.metaPixelId}`;
    if (!window.fbq) {
      const fbqFn = function (...args: unknown[]) {
        if (fbqFn.callMethod) {
          (fbqFn.callMethod as (...a: unknown[]) => void)(...args);
        } else {
          fbqFn.queue?.push(args);
        }
      } as ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[] };
      fbqFn.queue = [];
      window.fbq = fbqFn;
      window._fbq = fbqFn;
    }
    if (!document.getElementById(fbScriptId)) {
      const s = document.createElement('script');
      s.id = fbScriptId;
      s.async = true;
      s.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(s);
    }
    window.fbq('init', config.metaPixelId);
  }
}

export function captureUtmAttribution(): UtmAttribution | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const utm_source = params.get('utm_source') || undefined;
  const utm_medium = params.get('utm_medium') || undefined;
  const utm_campaign = params.get('utm_campaign') || undefined;
  const utm_content = params.get('utm_content') || undefined;
  const utm_term = params.get('utm_term') || undefined;
  const hasUtm = Boolean(utm_source || utm_medium || utm_campaign || utm_content || utm_term);

  const existing = getUtmAttribution();
  if (!hasUtm && existing) {
    return existing;
  }

  const next: UtmAttribution = {
    utm_source: utm_source || existing?.utm_source,
    utm_medium: utm_medium || existing?.utm_medium,
    utm_campaign: utm_campaign || existing?.utm_campaign,
    utm_content: utm_content || existing?.utm_content,
    utm_term: utm_term || existing?.utm_term,
    landingPage: window.location.pathname + window.location.search,
    referrer: document.referrer || existing?.referrer || 'direct',
    capturedAt: new Date().toISOString(),
  };

  try {
    window.sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function getUtmAttribution(): UtmAttribution | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(ATTRIBUTION_KEY);
    return raw ? (JSON.parse(raw) as UtmAttribution) : null;
  } catch {
    return null;
  }
}

export function getFunnelEvents(): FunnelEventRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(FUNNEL_EVENTS_KEY);
    return raw ? (JSON.parse(raw) as FunnelEventRecord[]) : [];
  } catch {
    return [];
  }
}

export function clearFunnelEvents(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(FUNNEL_EVENTS_KEY);
  } catch {
    // Ignore
  }
}

export function trackFunnelEvent(
  event: string,
  label: string,
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window === 'undefined') return;
  const attribution = getUtmAttribution();
  const payload: Record<string, unknown> = {
    event,
    ...(params || {}),
    ...(attribution?.utm_source ? { utm_source: attribution.utm_source } : {}),
    ...(attribution?.utm_medium ? { utm_medium: attribution.utm_medium } : {}),
    ...(attribution?.utm_campaign ? { utm_campaign: attribution.utm_campaign } : {}),
  };

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(payload);

  if (window.gtag) {
    window.gtag('event', event, params || {});
  }

  if (window.fbq) {
    const metaMap: Record<string, string> = {
      page_view: 'PageView',
      view_item: 'ViewContent',
      search: 'Search',
      begin_checkout: 'InitiateCheckout',
      add_payment_info: 'AddPaymentInfo',
      purchase: 'Purchase',
    };
    const fbEvent = metaMap[event];
    if (fbEvent) {
      window.fbq('track', fbEvent, params || {});
    }
  }

  const record: FunnelEventRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    event,
    label,
    value: typeof params?.value === 'number' ? params.value : undefined,
    page: window.location.search || '/',
    timestamp: new Date().toISOString(),
    params,
  };

  try {
    const prev = getFunnelEvents();
    const updated = [record, ...prev].slice(0, 40);
    window.sessionStorage.setItem(FUNNEL_EVENTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
}

export function updateDocumentSeo(meta: {
  title: string;
  description: string;
}): void {
  if (typeof document === 'undefined') return;
  document.title = meta.title;

  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', meta.description);
  setMeta('meta[property="og:title"]', meta.title);
  setMeta('meta[property="og:description"]', meta.description);
  setMeta('meta[name="twitter:title"]', meta.title);
  setMeta('meta[name="twitter:description"]', meta.description);
}
