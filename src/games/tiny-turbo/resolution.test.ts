import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const FULL = 1.76;

/** Runs races on a pretend tablet whose frame time depends on the drawing resolution and the clock. */
async function pretendDevice(frameMs: (ratio: number, time: number) => number) {
  const { ResolutionGovernor } = await import('./resolution');
  let ratio = 0;
  const renderer = {
    setPixelRatio: (value: number) => {
      ratio = value;
    },
    setSize: () => undefined,
  };
  return (seconds = 20): number => {
    const governor = new ResolutionGovernor(renderer as never);
    governor.resize(1180, 820);
    for (let time = 1000; time < 1000 + seconds * 1000; ) {
      time += frameMs(ratio, time);
      governor.sample(time);
    }
    return ratio;
  };
}

describe('Tiny Turbo resolution governor', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal('window', { devicePixelRatio: 2 });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('keeps a fast device sharp', async () => {
    const race = await pretendDevice(() => 8.3);
    expect(race()).toBeCloseTo(FULL, 1);
  });

  it('draws fewer pixels until a weak GPU runs smoothly', async () => {
    const cost = (ratio: number) => 4 + 9 * ratio * ratio;
    const race = await pretendDevice(cost);
    expect(cost(race())).toBeLessThan(20);
  });

  it('still steps down when frame times are noisy', async () => {
    let frame = 0;
    const race = await pretendDevice(
      (ratio) => (10 + 9 * ratio * ratio) * (1 + 0.12 * Math.sin(frame++ / 40))
    );
    expect(race()).toBeLessThan(1.4);
  });

  it('gives sharpness back when fewer pixels do not help', async () => {
    const race = await pretendDevice(() => 33.3);
    expect(race()).toBeCloseTo(FULL, 1);
  });

  it('recovers over the next races after a short hiccup', async () => {
    let raceNo = 0;
    const race = await pretendDevice((_ratio, time) => (raceNo === 0 && time < 3000 ? 40 : 8.3));
    const first = race();
    raceNo++;
    race();
    expect(race()).toBeGreaterThanOrEqual(first);
    expect(race()).toBeCloseTo(FULL, 1);
  });
});
