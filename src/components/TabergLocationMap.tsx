import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  MapCameraChangedEvent,
  MapCameraProps,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Compass, ExternalLink, MapPin, Navigation } from './Icons';
import { VillaImage } from './VillaImage';

const MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

interface ResolvedPlace {
  key: string;
  displayName: string;
  formattedAddress: string;
  location: google.maps.LatLngLiteral;
  googleMapsURI: string;
}

interface LocationPreset {
  id: string;
  label: string;
  query: string;
  fallbackQuery?: string;
  zoom: number;
}

const LOCATION_PRESETS: LocationPreset[] = [
  {
    id: 'taberg-falls',
    label: 'Tàberg Falls Villas',
    query: 'Taberg Falls Private Villas Annsville NY',
    fallbackQuery: 'Taberg, Annsville, NY 13471',
    zoom: 13,
  },
  {
    id: 'delta-lake',
    label: 'Delta Lake State Park',
    query: 'Delta Lake State Park, Rome, NY 13440',
    zoom: 13,
  },
  {
    id: 'pixley-falls',
    label: 'Pixley Falls State Park',
    query: 'Pixley Falls State Park, Boonville, NY 13309',
    zoom: 13,
  },
  {
    id: 'tailor-cook',
    label: 'The Tailor and the Cook',
    query: 'The Tailor and the Cook, Utica, NY 13502',
    zoom: 14,
  },
  {
    id: 'syr-airport',
    label: 'Syracuse Airport (SYR)',
    query: 'Syracuse Hancock International Airport, NY',
    zoom: 12,
  },
];

const INITIAL_CAMERA: MapCameraProps = {
  center: { lat: 39.8283, lng: -98.5795 },
  zoom: 4,
};

function isQuotaError(err: unknown): boolean {
  const text = err instanceof Error ? err.message : String(err);
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('429')
  );
}

interface TabergMapCanvasProps {
  compact?: boolean;
}

const TabergMapCanvas: React.FC<TabergMapCanvasProps> = ({ compact = false }) => {
  const apiStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');

  const [activePresetId, setActivePresetId] = useState<string>('taberg-falls');
  const [cameraProps, setCameraProps] = useState<MapCameraProps>(INITIAL_CAMERA);
  const [resolvedPlace, setResolvedPlace] = useState<ResolvedPlace | null>(null);
  const [infoOpen, setInfoOpen] = useState<boolean>(true);
  const [searching, setSearching] = useState<boolean>(false);
  const [lookupError, setLookupError] = useState<string>('');

  const [markerRef, marker] = useAdvancedMarkerRef();

  // Cache resolved places in memory during this view session & deduplicate in-flight requests
  const placeCacheRef = useRef<Record<string, ResolvedPlace>>({});
  const inFlightRef = useRef<{
    key: string;
    promise: Promise<ResolvedPlace | null>;
  } | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);

  const activePreset =
    LOCATION_PRESETS.find((p) => p.id === activePresetId) || LOCATION_PRESETS[0];

  useEffect(() => {
    if (!placesLib) return;
    const presetKey = activePreset.id;

    const cached = placeCacheRef.current[presetKey];
    if (cached) {
      setResolvedPlace(cached);
      setCameraProps({ center: cached.location, zoom: activePreset.zoom });
      setInfoOpen(true);
      setLookupError('');
      setSearching(false);
      return;
    }

    if (lastFetchedKeyRef.current === presetKey) return;

    let cancelled = false;
    setSearching(true);
    setLookupError('');

    const runLookup = async (): Promise<ResolvedPlace | null> => {
      const searchOnce = async (textQuery: string) => {
        const res = await placesLib.Place.searchByText({
          textQuery,
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'googleMapsURI',
          ],
          maxResultCount: 1,
          language: 'en-US',
          region: 'us',
          internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
        } as google.maps.places.SearchByTextRequest);
        return res.places || [];
      };

      let places = await searchOnce(activePreset.query);
      if (places.length === 0 && activePreset.fallbackQuery) {
        places = await searchOnce(activePreset.fallbackQuery);
      }

      const first = places[0];
      if (!first || !first.location) {
        return null;
      }

      const lat =
        typeof first.location.lat === 'function'
          ? first.location.lat()
          : (first.location as unknown as google.maps.LatLngLiteral).lat;
      const lng =
        typeof first.location.lng === 'function'
          ? first.location.lng()
          : (first.location as unknown as google.maps.LatLngLiteral).lng;

      const resolved: ResolvedPlace = {
        key: presetKey,
        displayName: first.displayName || activePreset.label,
        formattedAddress: first.formattedAddress || 'Tàberg, Annsville, NY',
        location: { lat, lng },
        googleMapsURI:
          first.googleMapsURI ||
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${lat},${lng}`
          )}`,
      };
      placeCacheRef.current[presetKey] = resolved;
      return resolved;
    };

    const activePromise =
      inFlightRef.current && inFlightRef.current.key === presetKey
        ? inFlightRef.current.promise
        : (() => {
            const p = runLookup();
            inFlightRef.current = { key: presetKey, promise: p };
            return p;
          })();

    activePromise
      .then((place) => {
        if (cancelled) return;
        lastFetchedKeyRef.current = presetKey;
        if (place) {
          setResolvedPlace(place);
          setCameraProps({ center: place.location, zoom: activePreset.zoom });
          setInfoOpen(true);
        } else {
          setLookupError('Location details could not be resolved on the map.');
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        lastFetchedKeyRef.current = presetKey;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setLookupError('Unable to load location coordinates right now.');
      })
      .finally(() => {
        if (!cancelled) {
          setSearching(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, activePreset.id, activePreset.query, activePreset.fallbackQuery, activePreset.zoom]);

  const handleCameraChanged = useCallback((ev: MapCameraChangedEvent) => {
    setCameraProps(ev.detail);
  }, []);

  const [quotaReached, setQuotaReached] = useState<boolean>(false);

  useEffect(() => {
    const handleQuota = () => setQuotaReached(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  if (
    quotaReached ||
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="border border-white/15 bg-[#121712] overflow-hidden">
        <div className="relative">
          <VillaImage
            src="/photos/site/topo-map.webp"
            alt="Map overview of Tàberg Falls in Oneida County, New York"
            className="w-full h-[340px] object-cover opacity-85"
          />
          <div className="p-4 bg-[#151A14]/95 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#D0D5CE]">
              Tàberg Falls · Town of Annsville / Tàberg, Oneida County, NY 13471
            </div>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Taberg%2C+Annsville%2C+NY+13471"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D3A976] hover:text-[#F5F1E8] transition-colors shrink-0"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-white/15 bg-[#121712] overflow-hidden shadow-[0_18px_45px_rgba(0,0,0,0.35)]">
      {/* Quick Location Selector Tabs */}
      <div className="bg-[#151A14] border-b border-white/10 px-3 py-2.5 flex items-center gap-1.5 overflow-x-auto">
        {LOCATION_PRESETS.map((preset) => {
          const isActive = preset.id === activePresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                lastFetchedKeyRef.current = null;
                setActivePresetId(preset.id);
              }}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#D3A976] text-[#151A14]'
                  : 'bg-[#1F2A1F] text-[#D0D5CE] border border-white/10 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Explicit-Height Interactive Map Container (CF2) */}
      <div className={`relative w-full ${compact ? 'h-[320px] sm:h-[360px]' : 'h-[360px] sm:h-[420px]'}`}>
        <GoogleMap
          {...cameraProps}
          mapId="DEMO_MAP_ID"
          onCameraChanged={handleCameraChanged}
          gestureHandling="cooperative"
          mapTypeControl={true}
          streetViewControl={false}
          fullscreenControl={true}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          {resolvedPlace && (
            <AdvancedMarker
              ref={markerRef}
              position={resolvedPlace.location}
              title={resolvedPlace.displayName}
              onClick={() => setInfoOpen((prev) => !prev)}
            >
              <Pin
                background="#D3A976"
                borderColor="#151A14"
                glyphColor="#151A14"
                scale={1.15}
              />
            </AdvancedMarker>
          )}

          {resolvedPlace && infoOpen && marker && (
            <InfoWindow
              anchor={marker}
              maxWidth={270}
              onCloseClick={() => setInfoOpen(false)}
            >
              <div className="text-[#151A14] p-1 space-y-1.5 font-sans">
                <div className="font-semibold text-sm leading-snug">
                  {resolvedPlace.displayName}
                </div>
                <div className="text-xs text-[#4A534A] leading-relaxed">
                  {resolvedPlace.formattedAddress}
                </div>
                <a
                  href={resolvedPlace.googleMapsURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F2A1F] underline underline-offset-2 hover:text-[#7A592F]"
                >
                  <Navigation className="w-3 h-3" />
                  <span>Directions in Google Maps</span>
                </a>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>

        {searching && (
          <div className="absolute top-3 left-3 z-10 px-3 py-1.5 bg-[#151A14]/90 border border-white/15 text-xs text-[#F5F1E8] flex items-center gap-2">
            <Compass className="w-3.5 h-3.5 text-[#D3A976] animate-spin" />
            <span>Locating {activePreset.label}...</span>
          </div>
        )}
      </div>

      {/* Map Footer Info Bar */}
      <div className="bg-[#151A14] border-t border-white/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-start sm:items-center gap-2 text-[#D0D5CE] min-w-0">
          <MapPin className="w-3.5 h-3.5 text-[#D3A976] shrink-0 mt-0.5 sm:mt-0" />
          <span className="truncate">
            {lookupError
              ? lookupError
              : resolvedPlace
              ? `${resolvedPlace.displayName} · ${resolvedPlace.formattedAddress}`
              : 'Annsville & Tàberg, Oneida County, NY · Adirondack Foothills'}
          </span>
        </div>

        <a
          href={
            resolvedPlace?.googleMapsURI ||
            'https://www.google.com/maps/search/?api=1&query=Taberg%2C+Annsville%2C+NY+13471'
          }
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-[#D3A976] hover:text-[#F5F1E8] transition-colors whitespace-nowrap shrink-0"
        >
          <span>Get Directions</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
};

interface TabergLocationMapProps {
  compact?: boolean;
}

export const TabergLocationMap: React.FC<TabergLocationMapProps> = ({
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoadMap, setShouldLoadMap] = useState<boolean>(false);

  useEffect(() => {
    if (!MAPS_API_KEY || shouldLoadMap) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldLoadMap(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoadMap]);

  if (!MAPS_API_KEY || !shouldLoadMap) {
    return (
      <div ref={containerRef} className="border border-white/15 bg-[#121712] overflow-hidden">
        <VillaImage
          src="/photos/site/topo-map.webp"
          alt="Topographic map of Tàberg Falls in the Adirondack foothills, New York"
          className="w-full h-[340px] object-cover"
        />
        <div className="bg-[#151A14] border-t border-white/10 px-4 py-3 flex items-center justify-between gap-3 text-xs">
          <span className="text-[#D0D5CE]">
            Annsville &amp; Tàberg, Oneida County, NY · East Branch Fish Creek
          </span>
          <a
            href="https://www.google.com/maps/search/?api=1&query=Taberg%2C+Annsville%2C+NY+13471"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-[#D3A976] hover:text-[#F5F1E8] transition-colors shrink-0"
          >
            <span>Open in Google Maps</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef}>
      <APIProvider
        apiKey={MAPS_API_KEY}
        libraries={['places', 'marker']}
        language="en"
        region="US"
      >
        <TabergMapCanvas compact={compact} />
      </APIProvider>
    </div>
  );
};
