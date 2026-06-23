export interface RoutePoint {
  lat: number;
  lng: number;
}

export interface SavedRoute {
  id: string;
  name: string;
  origin: string;
  destination: string;
  originLabel: string;
  destLabel: string;
  createdAt: number;
  points: RoutePoint[];
  totalDistance: string;
  totalDuration: string;
}

export type AppView = 'setup' | 'driving';
