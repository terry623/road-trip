import { useState, useEffect } from 'react';
import { setOptions, importLibrary } from '@googlemaps/js-api-loader';

let loadPromise: Promise<void> | null = null;

function getLoadPromise(apiKey: string): Promise<void> {
  if (!loadPromise) {
    setOptions({ key: apiKey, v: 'weekly' });
    loadPromise = importLibrary('maps')
      .then(() => importLibrary('places'))
      .then(() => importLibrary('geometry'))
      .then(() => undefined);
  }
  return loadPromise;
}

export function useGoogleMaps() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(null);

  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string;
    if (!apiKey) {
      setLoadError(new Error('VITE_GOOGLE_MAPS_API_KEY 未設定'));
      return;
    }

    getLoadPromise(apiKey)
      .then(() => setIsLoaded(true))
      .catch(err => setLoadError(err instanceof Error ? err : new Error(String(err))));
  }, []);

  return { isLoaded, loadError };
}
