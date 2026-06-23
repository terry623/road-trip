import { useState, useCallback } from 'react';
import type { SavedRoute } from '../types';

const STORAGE_KEY = 'road-trip-routes';

function loadRoutes(): SavedRoute[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRoutes(routes: SavedRoute[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(routes));
}

export function useRouteStorage() {
  const [routes, setRoutes] = useState<SavedRoute[]>(loadRoutes);

  const addRoute = useCallback((route: SavedRoute) => {
    setRoutes(prev => {
      const next = [route, ...prev];
      saveRoutes(next);
      return next;
    });
  }, []);

  const deleteRoute = useCallback((id: string) => {
    setRoutes(prev => {
      const next = prev.filter(r => r.id !== id);
      saveRoutes(next);
      return next;
    });
  }, []);

  return { routes, addRoute, deleteRoute };
}
