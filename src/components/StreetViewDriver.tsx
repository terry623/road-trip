import { useEffect, useRef, useState, useCallback } from 'react';
import type { SavedRoute } from '../types';

type Speed = 'slow' | 'medium' | 'fast';
const SPEED_MS: Record<Speed, number> = { slow: 2000, medium: 1000, fast: 400 };
const SPEED_LABEL: Record<Speed, string> = { slow: '慢速', medium: '中速', fast: '快速' };

interface Props {
  route: SavedRoute;
  onExit: () => void;
}

export function StreetViewDriver({ route, onExit }: Props) {
  const svRef = useRef<HTMLDivElement>(null);
  const panoramaRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const autoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [index, setIndex] = useState(0);
  const [isAuto, setIsAuto] = useState(false);
  const [speed, setSpeed] = useState<Speed>('medium');
  const [noStreetView, setNoStreetView] = useState(false);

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
    if (!svRef.current) return;
    const point = route.points[0];
    const pano = new google.maps.StreetViewPanorama(svRef.current, {
      position: { lat: point.lat, lng: point.lng },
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
    panoramaRef.current = pano;

    return () => {
      panoramaRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const pano = panoramaRef.current;
    if (!pano) return;
    const pt = route.points[index];
    const heading = computeHeading(index, index + 1);

    const sv = new google.maps.StreetViewService();
    sv.getPanorama({ location: { lat: pt.lat, lng: pt.lng }, radius: 50 }, (_data, status) => {
      if (status === google.maps.StreetViewStatus.OK) {
        setNoStreetView(false);
        pano.setPosition({ lat: pt.lat, lng: pt.lng });
        pano.setPov({ heading, pitch: 0 });
      } else {
        setNoStreetView(true);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const advance = useCallback((delta: number) => {
    setIndex(prev => Math.max(0, Math.min(total - 1, prev + delta)));
  }, [total]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        e.preventDefault();
        advance(1);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        e.preventDefault();
        advance(-1);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance]);

  useEffect(() => {
    if (autoTimerRef.current) clearInterval(autoTimerRef.current);
    if (!isAuto) return;
    autoTimerRef.current = setInterval(() => {
      setIndex(prev => {
        if (prev >= total - 1) {
          setIsAuto(false);
          return prev;
        }
        return prev + 1;
      });
    }, SPEED_MS[speed]);
    return () => {
      if (autoTimerRef.current) clearInterval(autoTimerRef.current);
    };
  }, [isAuto, speed, total]);

  const progress = total > 1 ? (index / (total - 1)) * 100 : 0;

  return (
    <div className="sv-container">
      <div className="sv-view" ref={svRef} />

      {noStreetView && (
        <div className="sv-no-coverage">此位置無街景資料，請前進或後退</div>
      )}

      <div className="sv-overlay">
        <div className="sv-topbar">
          <button className="btn btn-ghost-dark" onClick={onExit}>
            ← 返回
          </button>
          <div className="sv-route-name">{route.name}</div>
          <div className="sv-counter">
            {index + 1} / {total}
          </div>
        </div>

        <div className="sv-progress-wrap">
          <div className="sv-progress-bar" style={{ width: `${progress}%` }} />
        </div>

        <div className="sv-controls">
          <div className="sv-nav-btns">
            <button
              className="sv-nav-btn"
              onClick={() => advance(-1)}
              disabled={index === 0}
              title="後退 (←↓)"
            >
              ◀
            </button>
            <button
              className={`sv-auto-btn ${isAuto ? 'active' : ''}`}
              onClick={() => setIsAuto(v => !v)}
            >
              {isAuto ? '⏸ 暫停' : '▶ 自動'}
            </button>
            <button
              className="sv-nav-btn"
              onClick={() => advance(1)}
              disabled={index === total - 1}
              title="前進 (→↑)"
            >
              ▶
            </button>
          </div>

          <div className="sv-speed">
            {(['slow', 'medium', 'fast'] as Speed[]).map(s => (
              <button
                key={s}
                className={`sv-speed-btn ${speed === s ? 'active' : ''}`}
                onClick={() => setSpeed(s)}
              >
                {SPEED_LABEL[s]}
              </button>
            ))}
          </div>
        </div>

        <div className="sv-hint">方向鍵 ↑↓←→ 控制前進後退</div>
      </div>
    </div>
  );
}
