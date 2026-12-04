// Phaser에 의존하지 않는 이펙트 풀·예산 도구. 단위 테스트에서 직접 검증한다.

/** 동시 활성 상한(임시값). 마법사가 많이 쌓여도 그리기 비용이 이 값을 넘지 않는다. */
export const EFFECT_LIMITS = {
  particles: 600,
  rings: 80,
  bolts: 12,
  labels: 40,
  /** 한 프레임에 새로 만드는 착탄·스킬 이펙트 수. */
  impactsPerFrame: 12,
  /** 같은 종류 이펙트를 하나로 합치는 거리(px). */
  mergeDistance: 24,
  /** 풀 사용률이 이 값을 넘으면 새 이펙트의 파티클 수를 절반으로 줄인다. */
  lodThreshold: 0.7,
} as const;

/**
 * 객체를 재사용하는 고정 상한 목록. acquire는 상한에 닿으면 undefined를 돌려주고,
 * sweep은 순서와 무관하게 마지막 항목과 자리를 바꿔 빼므로 매 프레임 새 배열을 만들지 않는다.
 */
export class PooledList<T extends object> {
  readonly active: T[] = [];
  private readonly free: T[] = [];
  private readonly create: () => T;
  readonly capacity: number;

  constructor(create: () => T, capacity: number) {
    this.create = create;
    this.capacity = capacity;
  }

  get load(): number {
    return this.active.length / this.capacity;
  }

  get freeCount(): number {
    return this.free.length;
  }

  acquire(): T | undefined {
    if (this.active.length >= this.capacity) return undefined;
    const item = this.free.pop() ?? this.create();
    this.active.push(item);
    return item;
  }

  sweep(alive: (item: T) => boolean): void {
    let index = 0;
    while (index < this.active.length) {
      const item = this.active[index]!;
      if (alive(item)) {
        index += 1;
        continue;
      }
      this.active[index] = this.active[this.active.length - 1]!;
      this.active.pop();
      this.free.push(item);
    }
  }

  clear(): void {
    this.free.push(...this.active);
    this.active.length = 0;
  }
}

/**
 * 프레임 단위 이펙트 예산. 같은 key의 이펙트가 mergeDistance 안에서 다시 요청되면 합치고,
 * 프레임당 허용 수를 넘으면 거절한다. 장면이 프레임마다 reset을 호출한다.
 */
export class ImpactBudget {
  private accepted: { key: string; x: number; y: number }[] = [];
  private readonly limit: number;
  private readonly distance: number;

  constructor(
    limit: number = EFFECT_LIMITS.impactsPerFrame,
    distance = EFFECT_LIMITS.mergeDistance,
  ) {
    this.limit = limit;
    this.distance = distance;
  }

  reset(): void {
    this.accepted.length = 0;
  }

  allow(key: string, x: number, y: number): boolean {
    if (this.accepted.length >= this.limit) return false;
    for (const item of this.accepted) {
      if (item.key === key && Math.hypot(item.x - x, item.y - y) <= this.distance) return false;
    }
    this.accepted.push({ key, x, y });
    return true;
  }
}

/** 같은 프레임에 가까운 위치에서 난 피해 숫자를 합친다. */
export function mergeNumbers(
  items: readonly { x: number; y: number; value: number }[],
  distance: number,
): { x: number; y: number; value: number }[] {
  const merged: { x: number; y: number; value: number }[] = [];
  for (const item of items) {
    const near = merged.find((other) => Math.hypot(other.x - item.x, other.y - item.y) <= distance);
    if (near) near.value += item.value;
    else merged.push({ ...item });
  }
  return merged;
}
