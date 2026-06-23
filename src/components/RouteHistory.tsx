import type { SavedRoute } from '../types';

interface Props {
  routes: SavedRoute[];
  onDrive: (route: SavedRoute) => void;
  onDelete: (id: string) => void;
}

export function RouteHistory({ routes, onDrive, onDelete }: Props) {
  if (routes.length === 0) {
    return (
      <div className="history-empty">
        <p>還沒有儲存的路線，開始你的第一次練習吧！</p>
      </div>
    );
  }

  return (
    <ul className="history-list">
      {routes.map(route => (
        <li key={route.id} className="history-item">
          <div className="history-info">
            <span className="history-name">{route.name}</span>
            <span className="history-meta">
              {route.totalDistance} · {route.totalDuration} ·{' '}
              {new Date(route.createdAt).toLocaleDateString('zh-TW')}
            </span>
          </div>
          <div className="history-actions">
            <button className="btn btn-primary btn-sm" onClick={() => onDrive(route)}>
              重新駕駛
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => onDelete(route.id)}
            >
              刪除
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
