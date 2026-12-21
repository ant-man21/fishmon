import { renderFish } from '../art/render.ts';
import { DEX } from '../battle/mon.ts';
import type { Job } from './sprites.ts';

const post = self as unknown as { postMessage(m: unknown, t: Transferable[]): void };
self.onmessage = (e: MessageEvent<Job>) => {
  const { key, id, view, frame, gape } = e.data;
  const s = renderFish(DEX[id].art, { view, phase: frame / 8, gape });
  post.postMessage({ key, s }, [s.data.buffer]);
};
