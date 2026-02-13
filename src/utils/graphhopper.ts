// Lightweight GraphHopper helper
export const GRAPHOPPER_API_KEY = '484d5be7-d20b-4d51-88fa-1df553a90602';

export async function fetchGraphHopperRoute(start: [number, number], end: [number, number], via: Array<[number, number]> = []) {
  // GraphHopper expects points as lat,lon
  const base = 'https://graphhopper.com/api/1/route';
  const params = new URLSearchParams();
  params.set('points_encoded', 'false');
  params.set('vehicle', 'car');
  params.set('locale', 'en');
  params.set('instructions', 'false');
  params.set('calc_points', 'true');

  // add start, via points, end
  const allPoints: Array<[number, number]> = [start, ...via, end];
  allPoints.forEach(p => params.append('point', `${p[0]},${p[1]}`));

  params.set('key', GRAPHOPPER_API_KEY);

  const url = `${base}?${params.toString()}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`GraphHopper request failed: ${res.status} ${res.statusText}`);
  const data = await res.json();
  if (!data.paths || !data.paths[0] || !data.paths[0].points) throw new Error('No route returned by GraphHopper');

  // points.coordinates is array of [lon, lat] — convert to [lat, lon]
  const coords = data.paths[0].points.coordinates as Array<[number, number]>;
  // GraphHopper returns [lon, lat] per API docs — convert to [lat, lon] for Leaflet
  const route: Array<[number, number]> = coords.map(([lon, lat]) => [lat, lon]);

  return route;
}
