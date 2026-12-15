import { PLACES } from './usmap';
import { SCHOOLS, type Kind } from './data';

/** Approximate geographic center of each state, used only to find the nearest school when none is in the state. */
const STATE_CENTER: Record<string, [number, number]> = {
  AL: [32.8, -86.8], AK: [61.4, -152.3], AZ: [34.2, -111.7], AR: [34.9, -92.4], CA: [37.2, -119.5], CO: [39.0, -105.5], CT: [41.6, -72.7],
  DE: [39.0, -75.5], DC: [38.9, -77.0], FL: [28.6, -82.4], GA: [32.7, -83.4], HI: [20.8, -156.3], ID: [44.4, -114.6], IL: [40.0, -89.2],
  IN: [39.9, -86.3], IA: [42.1, -93.5], KS: [38.5, -98.4], KY: [37.5, -85.3], LA: [31.1, -92.0], ME: [45.4, -69.2], MD: [39.0, -76.8],
  MA: [42.3, -71.8], MI: [44.3, -85.4], MN: [46.3, -94.3], MS: [32.7, -89.7], MO: [38.4, -92.5], MT: [47.0, -109.6], NE: [41.5, -99.8],
  NV: [39.3, -116.6], NH: [43.7, -71.6], NJ: [40.2, -74.7], NM: [34.4, -106.1], NY: [42.9, -75.5], NC: [35.6, -79.4], ND: [47.5, -100.5],
  OH: [40.3, -82.8], OK: [35.6, -97.5], OR: [43.9, -120.6], PA: [40.9, -77.8], RI: [41.7, -71.5], SC: [33.9, -80.9], SD: [44.4, -100.2],
  TN: [35.9, -86.4], TX: [31.5, -99.3], UT: [39.3, -111.7], VT: [44.1, -72.7], VA: [37.5, -78.9], WA: [47.4, -120.5], WV: [38.6, -80.6],
  WI: [44.6, -89.9], WY: [43.0, -107.6],
};
const stateOf = (id: string) => PLACES[id]?.city.split(', ').pop() ?? '';
const miles = (a: [number, number], b: [number, number]) => {
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 3958.8 * Math.asin(Math.sqrt(h));
};

/** The school to start with for someone from `state`: one in their state if Bear College has it, else the nearest.
 *  OU Law has two rows (resident and non-resident tuition); Oklahomans get the resident one. */
export function schoolForState(kind: Kind, state: string): { id: string; inState: boolean } | null {
  const c = STATE_CENTER[state];
  if (!c) return null;
  const list = SCHOOLS.filter((s) => s.kind === kind && s.id !== (state === 'OK' ? 'ou' : 'ou-res') && (!s.residentOf || s.residentOf === state) && PLACES[s.id]);
  if (!list.length) return null;
  const here = list.filter((s) => stateOf(s.id) === state);
  const pool = here.length ? here : list;
  const best = pool.map((s) => ({ s, d: miles(c, [PLACES[s.id].lat, PLACES[s.id].lon]) })).sort((a, b) => a.d - b.d)[0].s;
  return { id: best.id, inState: here.length > 0 };
}
