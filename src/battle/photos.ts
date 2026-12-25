// Pictures of your best catches: when one is taken, and the album they go into.
import { placeOf } from '../data/places.ts';
import { rarity, type Angler, type Caught, type Photo } from './fishing.ts';
import { DEX } from './mon.ts';
import { own, share, trophy } from './pond.ts';

/** The album is full after this many; then the least of them makes room. */
export const ALBUM = 60;
/** Is it worth a picture? A giant of its kind always is, and so is the first one of a kind that is a trophy by itself. */
export const worth = (c: Caught, first: 'new' | 'best' | ''): boolean => trophy(c) || (first === 'new' && rarity(DEX[c.sp]) === 4);
const size = (p: Photo): number => p.m / DEX[p.sp].m;
export function snap(a: Angler, c: Caught, dive = false): Photo {
  const p: Photo = { sp: c.sp, m: c.m, kg: c.kg, spot: a.spot, look: placeOf(a.spot, a.place?.[a.spot]).look, at: a.clock, ...(dive && { dive }) }, l = album(a);
  l.push(p); if (l.length > ALBUM) l.splice(l.indexOf(l.slice(0, -1).reduce((q, z) => (size(z) < size(q) ? z : q))), 1);
  return p;
}
/** All pictures, the newest last. Whoever caught giants before there was a camera finds the best dozen of them in it. */
export function album(a: Angler): Photo[] {
  if (!a.photos) a.photos = own(a).map((o) => o.c).filter((c) => trophy(c) && c.at && !c.sell).sort((p, q) => share(q) - share(p)).slice(0, 12).map((c) => ({ sp: c.sp, m: c.m, kg: c.kg, spot: c.at, look: placeOf(c.at, c.place).look, ...(c.on !== undefined && { at: c.on }) })).sort((p, q) => (p.at ?? 0) - (q.at ?? 0));
  a.photos = a.photos.filter((p) => DEX[p.sp]); return a.photos;
}
