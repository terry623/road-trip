import { useEffect, useRef, useState } from 'react';
import type { SavedRoute, RoutePoint } from '../types';
import { RouteHistory } from './RouteHistory';

interface Props {
  onStartDriving: (route: SavedRoute) => void;
  savedRoutes: SavedRoute[];
  onSaveRoute: (route: SavedRoute) => void;
  onDeleteRoute: (id: string) => void;
}

export function RouteSetup({ onStartDriving, savedRoutes, onSaveRoute, onDeleteRoute }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const originInputRef = useRef<HTMLInputElement>(null);
  const destInputRef = useRef<HTMLInputElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const directionsRendererRef = useRef<google.maps.DirectionsRenderer | null>(null);

  const [currentRoute, setCurrentRoute] = useState<SavedRoute | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!mapRef.current) return;

    const map = new google.maps.Map(mapRef.current, {
      center: { lat: 25.0478, lng: 121.5318 },
      zoom: 13,
      zoomControl: true,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
    });
    mapInstanceRef.current = map;

    const renderer = new google.maps.DirectionsRenderer({
      suppressMarkers: false,
      polylineOptions: { strokeColor: '#6366f1', strokeWeight: 5 },
    });
    renderer.setMap(map);
    directionsRendererRef.current = renderer;

    const originAC = new google.maps.places.Autocomplete(originInputRef.current!, {
      componentRestrictions: { country: 'tw' },
    });
    const destAC = new google.maps.places.Autocomplete(destInputRef.current!, {
      componentRestrictions: { country: 'tw' },
    });

    originAC.addListener('place_changed', () => { /* value tracked via ref */ });
    destAC.addListener('place_changed', () => { /* value tracked via ref */ });

    // Try to detect current location for the origin field
    if (navigator.geolocation) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const latLng = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          try {
            const geocoder = new google.maps.Geocoder();
            const response = await geocoder.geocode({ location: latLng });
            if (response.results[0] && originInputRef.current) {
              originInputRef.current.value = response.results[0].formatted_address;
            }
            map.setCenter(latLng);
            map.setZoom(14);
          } catch {
            // Geocoding failed, leave input empty
          } finally {
            setIsLocating(false);
          }
        },
        () => setIsLocating(false),
        { timeout: 8000, enableHighAccuracy: false },
      );
    }
  }, []);

  async function handleGetRoute() {
    const origin = originInputRef.current?.value ?? '';
    const destination = destInputRef.current?.value ?? '';
    if (!origin || !destination) {
      setError('請輸入起點和終點');
      return;
    }
    setError('');
    setIsLoading(true);
    setCurrentRoute(null);

    const service = new google.maps.DirectionsService();
    try {
      const result = await service.route({
        origin,
        destination,
        travelMode: google.maps.TravelMode.DRIVING,
      });

      directionsRendererRef.current?.setDirections(result);

      const leg = result.routes[0].legs[0];
      const points: RoutePoint[] = result.routes[0].overview_path.map((p: google.maps.LatLng) => ({
        lat: p.lat(),
        lng: p.lng(),
      }));

      const route: SavedRoute = {
        id: crypto.randomUUID(),
        name: `${origin} → ${destination}`,
        origin: leg.start_address,
        destination: leg.end_address,
        originLabel: origin,
        destLabel: destination,
        createdAt: Date.now(),
        points,
        totalDistance: leg.distance?.text ?? '',
        totalDuration: leg.duration?.text ?? '',
      };
      setCurrentRoute(route);
    } catch {
      setError('找不到路線，請確認起點和終點後重試');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="setup-layout">
      <aside className="setup-sidebar">
        <div className="sidebar-header">
          <h1 className="app-title">Road Trip</h1>
          <p className="app-subtitle">街景駕駛練習</p>
        </div>

        <div className="route-form">
          <div className="input-group">
            <label className="input-label">
              起點
              {isLocating && <span className="locating-badge">📍 定位中...</span>}
            </label>
            <input
              ref={originInputRef}
              className="input"
              type="text"
              placeholder={isLocating ? '正在取得你的位置...' : '例：台北車站'}
              disabled={isLocating}
            />
          </div>
          <div className="input-group">
            <label className="input-label">終點</label>
            <input
              ref={destInputRef}
              className="input"
              type="text"
              placeholder="例：西門町"
            />
          </div>

          {error && <p className="error-msg">{error}</p>}

          <button
            className="btn btn-primary btn-full"
            onClick={handleGetRoute}
            disabled={isLoading || isLocating}
          >
            {isLoading ? '搜尋中...' : '取得路線'}
          </button>

          {currentRoute && (
            <div className="route-preview">
              <div className="route-preview-info">
                <span className="route-name">{currentRoute.name}</span>
                <span className="route-meta">
                  {currentRoute.totalDistance} · {currentRoute.totalDuration}
                </span>
              </div>
              <div className="route-preview-actions">
                <button className="btn btn-accent btn-full" onClick={() => onStartDriving(currentRoute)}>
                  開始駕駛
                </button>
                <button className="btn btn-ghost btn-full" onClick={() => onSaveRoute(currentRoute)}>
                  儲存路線
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="history-section">
          <h2 className="section-title">歷史路線</h2>
          <RouteHistory
            routes={savedRoutes}
            onDrive={onStartDriving}
            onDelete={onDeleteRoute}
          />
        </div>
      </aside>

      <div className="setup-map" ref={mapRef} />
    </div>
  );
}
