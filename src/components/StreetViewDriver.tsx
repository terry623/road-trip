import { useEffect, useRef, useState, useCallback } from 'react';
import type { SavedRoute } from '../types';

type Speed = 'slow' | 'medium' | 'fast';
const SPEED_MS: Record<Speed, number> = { slow: 2000, medium: 1000, fast: 400 };
const SPEED_LABEL: Record<Speed, string> = { slow: '慢', medium: '中', fast: '快' };

interface Props {
  route: SavedRoute;
  onExit: () => void;
}

export function StreetViewDriver({ route, onExit }: Props) {
  const svRef = useRef<HTMLDivElement>(null);
  const minimapRef = useRef<HTMLDivElement>(null);
  const panoramaRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const minimapRef2 = useRef<google.maps.Map | null>(null);
  const posMarkerRef = useRef<google.maps.Marker | null>(null);
  const autoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cumDistRef = useRef<number[]>([0]);

  const [index, setIndex] = useState(0);
  const [isAuto, setIsAuto] = useState(false);
  const [speed, setSpeed] = useState<Speed>('medium');
  const [noStreetView, setNoStreetView] = useState(false);
  const [currentAddress, setCurrentAddress] = useState('');

  const total = route.points.length;

  function computeHeading(fromIdx: number, toIdx: number): number {
    const from = route.points[Math.max(0, fromIdx)];
    const to = route.points[Math.min(total - 1, toIdx)];
    return google.maps.geometry.spherical.computeHeading(
      new google.maps.LatLng(from.lat, from.lng),
      new google.maps.LatLng(to.lat, to.lng),
    );
  }

  useEffect(() => {
    const dists: number[] = [0];
    for (let i = 1; i < route.points.length; i++) {
      const prev = route.points[i - 1];
      const curr = route.points[i];
      dists.push(
        dists[i - 1] +
        google.maps.geometry.spherical.computeDistanceBetween(
          new google.maps.LatLng(prev.lat, prev.lng),
          new google.maps.LatLng(curr.lat, curr.lng),
        ),
      );
    }
    cumDistRef.current = dists;
  }, [route.points]);

  useEffect(() => {
    if (!svRef.current) return;
    const pt = route.points[0];
    const pano = new google.maps.StreetViewPanorama(svRef.current, {
      position: { lat: pt.lat, lng: pt.lng },
      pov: { heading: computeHeading(0, 1), pitch: 0 },
      zoom: 0,
      addressControl: false,
      showRoadLabels: false,
      motionTracking: false,
      motionTrackingControl: false,
      fullscreenControl: false,
      linksControl: false,
      panControl: false,
      zoomControl: false,
    });
    pano.addListener('position_changed', () => {
      const loc = pano.getLocation();
      if (loc?.description) setCurrentAddress(loc.description);
    });
    panoramaRef.current = pano;
    return () => { panoramaRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!minimapRef.current) return;
    const first = route.points[0];
    const last = route.points[route.points.length - 1];

    const map = new google.maps.Map(minimapRef.current, {
      center: { lat: first.lat, lng: first.lng },
      zoom: 14,
      disableDefaultUI: true,
      gestureHandling: 'none',
      clickableIcons: false,
    });

    new google.maps.Polyline({
      path: route.points.map(p => ({ lat: p.lat, lng: p.lng })),
      strokeColor: '#6366f1',
      strokeWeight: 3,
      map,
    });

    new google.maps.Marker({
      position: { lat: first.lat, lng: first.lng },
      map,
      icon: { path: google.maps.SymbolPath.CIRCLE, scale: 7, fillColor: '#22c55e', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 },
    });

    new google.maps.Marker({
      position: { lat: last.lat, lng: last.lng },
      map,
      icon: { path: google.maps.SymbolPath.CIRCLE, scale: 7, fillColor: '#ef4444', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 },
    });

    const posMarker = new google.maps.Marker({
      position: { lat: first.lat, lng: first.lng },
      map,
      icon: {
        path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
        scale: 5, fillColor: '#22d3ee', fillOpacity: 1,
        strokeColor: '#fff', strokeWeight: 1.5,
        rotation: computeHeading(0, 1),
      },
      zIndex: 10,
    });
    posMarkerRef.current = posMarker;
    minimapRef2.current = map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const pano = panoramaRef.current;
    if (!pano) return;
    const pt = route.points[index];
    const heading = computeHeading(index, index + 1);
    const pos = { lat: pt.lat, lng: pt.lng };

    const sv = new google.maps.StreetViewService();
    sv.getPanorama({ location: pos, radius: 50 }, (_data, status) => {
      if (status === google.maps.StreetViewStatus.OK) {
        setNoStreetView(false);
        pano.setPosition(pos);
        pano.setPov({ heading, pitch: 0 });
      } else {
        setNoStreetView(true);
      }
    });

    posMarkerRef.current?.setPosition(pos);
    posMarkerRef.current?.setIcon({
      path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
      scale: 5, fillColor: '#22d3ee', fillOpacity: 1,
      strokeColor: '#fff', strokeWeight: 1.5,
      rotation: heading,
    });
    minimapRef2.current?.panTo(pos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const advance = useCallback((delta: number) => {
    setIndex(prev => Math.max(0, Math.min(total - 1, prev + delta)));
  }, [total]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowUp') { e.preventDefault(); advance(1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); advance(-1); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance]);

  useEffect(() => {
    if (autoTimerRef.current) clearInterval(autoTimerRef.current);
    if (!isAuto) return;
    autoTimerRef.current = setInterval(() => {
      setIndex(prev => {
        if (prev >= total - 1) { setIsAuto(false); return prev; }
        return prev + 1;
      });
    }, SPEED_MS[speed]);
    return () => { if (autoTimerRef.current) clearInterval(autoTimerRef.current); };
  }, [isAuto, speed, total]);

  const progress = total > 1 ? (index / (total - 1)) * 100 : 0;
  const traveledM = cumDistRef.current[index] ?? 0;
  const totalM = cumDistRef.current[total - 1] ?? 0;

  function fmtDist(m: number) {
    return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`;
  }

  const originShort = route.origin.split(',')[0];
  const destShort = route.destination.split(',')[0];

  return (
    <div className="sv-container">
      <div className="sv-view" ref={svRef} />

      {noStreetView && (
        <div className="sv-no-coverage">此位置無街景資料，請前進或後退</div>
      )}

      <div className="sv-overlay">
        {/* ── Top bar ── */}
        <div className="hud-topbar">
          <button className="hud-back-btn" onClick={onExit}>← 路線選擇</button>
          {currentAddress && (
            <div className="hud-address">
              <span className="hud-address-dot">📍</span>
              {currentAddress}
            </div>
          )}
        </div>

        {/* ── Bottom HUD ── */}
        <div className="hud-bottom">
          {/* Left: Route info + reset */}
          <div className="hud-panel hud-route-panel">
            <div className="hud-waypoint">
              <span className="hud-wp-dot wp-start" />
              <span className="hud-wp-name">{originShort}</span>
            </div>
            <div className="hud-progress-row">
              <div className="hud-track">
                <div className="hud-fill" style={{ width: `${progress}%` }} />
                <div className="hud-thumb" style={{ left: `calc(${progress}% - 6px)` }} />
              </div>
              <span className="hud-pct">{Math.round(progress)}%</span>
              <button
                className="hud-reset-btn"
                onClick={() => setIndex(0)}
                title="重置到起點"
                disabled={index === 0}
              >↺</button>
            </div>
            <div className="hud-waypoint">
              <span className="hud-wp-dot wp-end" />
              <span className="hud-wp-name">{destShort}</span>
            </div>
            <div className="hud-dist-row">
              <span>{fmtDist(traveledM)}</span>
              <span className="hud-dist-sep">/</span>
              <span>{fmtDist(totalM)}</span>
            </div>
          </div>

          {/* Center: Auto-drive only */}
          <div className="hud-panel hud-controls-panel">
            <button
              className={`hud-auto-btn ${isAuto ? 'active' : ''}`}
              onClick={() => setIsAuto(v => !v)}
            >
              {isAuto ? '⏸ 暫停' : '▶ 自動駕駛'}
            </button>
            <div className="hud-speed-row">
              {(['slow', 'medium', 'fast'] as Speed[]).map(s => (
                <button
                  key={s}
                  className={`hud-speed-btn ${speed === s ? 'active' : ''}`}
                  onClick={() => setSpeed(s)}
                >
                  {SPEED_LABEL[s]}
                </button>
              ))}
            </div>
            <div className="hud-hint">↑ 前進　↓ 後退</div>
          </div>

          {/* Right: Minimap */}
          <div className="hud-panel hud-minimap-panel">
            <div className="hud-minimap" ref={minimapRef} />
            <div className="hud-minimap-counter">{index + 1} / {total}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
