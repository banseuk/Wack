import type { ProjectileState } from '../state/GameState';

/** 반납된 투사체 객체 보관 상한. 넘치는 객체는 가비지 컬렉터에 맡긴다. */
const POOL_LIMIT = 1024;
const free: ProjectileState[] = [];

/**
 * 투사체 객체를 재사용한다. 선택 필드는 매번 초기화해 이전 투사체의 관통·속도 값이 남지 않게 한다.
 * 풀은 게임 상태 밖에 있어 저장·복제 대상이 아니다.
 */
export function acquireProjectile(init: ProjectileState): ProjectileState {
  const projectile = free.pop();
  if (!projectile) return { ...init };
  projectile.kind = undefined;
  projectile.element = undefined;
  projectile.vx = undefined;
  projectile.vy = undefined;
  projectile.impactX = undefined;
  projectile.impactY = undefined;
  projectile.magmaPool = undefined;
  projectile.frostPillar = undefined;
  projectile.pierceLeft = undefined;
  projectile.hitIds = undefined;
  projectile.knockbackChance = undefined;
  projectile.launchDelayMs = undefined;
  return Object.assign(projectile, init);
}

export function releaseProjectile(projectile: ProjectileState): void {
  if (free.length < POOL_LIMIT) free.push(projectile);
}

/** 테스트용: 현재 보관 중인 객체 수. */
export function pooledProjectileCount(): number {
  return free.length;
}
