import { useState } from 'react';
import { useGoogleMaps } from './hooks/useGoogleMaps';
import { useRouteStorage } from './hooks/useRouteStorage';
import { RouteSetup } from './components/RouteSetup';
import { StreetViewDriver } from './components/StreetViewDriver';
import type { AppView, SavedRoute } from './types';
import './App.css';

export default function App() {
  const { isLoaded, loadError } = useGoogleMaps();
  const { routes, addRoute, deleteRoute } = useRouteStorage();
  const [view, setView] = useState<AppView>('setup');
  const [currentRoute, setCurrentRoute] = useState<SavedRoute | null>(null);

  if (loadError) {
    return (
      <div className="error-screen">
        <h2>無法載入 Google Maps</h2>
        <p>{loadError.message}</p>
        <p>
          請在 <code>.env</code> 檔案中設定 <code>VITE_GOOGLE_MAPS_API_KEY</code>，
          然後重新啟動開發伺服器。
        </p>
        <ol>
          <li>前往 Google Cloud Console 建立 API Key</li>
          <li>開啟：Maps JavaScript API、Places API、Directions API、Street View API</li>
          <li>將 Key 填入 <code>.env</code></li>
          <li>重新執行 <code>bun dev</code></li>
        </ol>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>載入地圖中...</p>
      </div>
    );
  }

  function handleStartDriving(route: SavedRoute) {
    setCurrentRoute(route);
    setView('driving');
  }

  return (
    <div className="app">
      {view === 'setup' && (
        <RouteSetup
          onStartDriving={handleStartDriving}
          savedRoutes={routes}
          onSaveRoute={addRoute}
          onDeleteRoute={deleteRoute}
        />
      )}
      {view === 'driving' && currentRoute && (
        <StreetViewDriver
          route={currentRoute}
          onExit={() => setView('setup')}
        />
      )}
    </div>
  );
}
