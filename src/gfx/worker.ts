import { renderFish } from '../art/render.ts';
import { DEX } from '../battle/mon.ts';
import { jobOpts, type Job } from './sprites.ts';

const post = self as unknown as { postMessage(m: unknown, t: Transferable[]): void };
self.onmessage = (e: MessageEvent<Job>) => {
  const s = renderFish(DEX[e.data.id].art, jobOpts(e.data));
  post.postMessage({ key: e.data.key, s }, [s.data.buffer]);
};
