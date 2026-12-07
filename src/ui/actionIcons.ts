/** 해상도에 독립적인 수비대 장비 아이콘. */
export type ActionIcon =
  'bow' | 'fist' | 'arrows' | 'promote' | 'staff' | 'shield' | 'castle' | 'storm';

const PATHS: Record<ActionIcon, string> = {
  bow: '<path d="M8 3c14 5 14 13 0 18L12 12 8 3Zm4 9h10m-4-3 4 3-4 3M4 12h5"/>',
  fist: '<path d="m8 21-3-8V8a2 2 0 0 1 4 0V5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v6l-4 7H8Zm1-13v5m4-7v7m4-5v5M7 17h11"/>',
  arrows: '<path d="m4 20 16-16m-6 0h6v6M4 4l16 16M4 10V4h6m-6 12 4 4m8-16 4 4"/>',
  promote: '<path d="m4 12 8-8 8 8M4 20l8-8 8 8"/><path d="M12 2v2"/>',
  staff: '<path d="m6 22 9-15m-4-3 5-3 5 5-5 5-5-7Zm2 1 5 3M3 9h4M5 7v4m13 6h4m-2-2v4"/>',
  shield: '<path d="m12 2 9 4v7c0 5-9 9-9 9s-9-4-9-9V6l9-4Zm0 4v12m-5-9h10"/>',
  castle: '<path d="M3 21V7h3V3h3v4h6V3h3v4h3v14H3Zm5 0v-7h8v7M3 10h18M11 7v3m2-3v3"/>',
  storm:
    '<path d="M6 3c12 4 12 14 0 18M3 8h15m-3-3 4 3-4 3M3 13h18m-3-3 4 3-4 3M3 18h12m-3-3 4 3-4 3"/>',
};

export function actionIcon(icon: ActionIcon, className = 'action-icon'): string {
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[icon]}</svg>`;
}
