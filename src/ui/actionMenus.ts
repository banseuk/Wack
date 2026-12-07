/** 하단 분류 버튼: 호버와 클릭 모두 지원하고 바깥쪽 터치로 접는다. */
export function connectActionMenus(root: HTMLElement): void {
  const groups = Array.from(root.querySelectorAll<HTMLElement>('.action-bar .action-group'));
  const close = (): void => {
    for (const group of groups) {
      group.classList.remove('is-open');
      group.querySelector('.action-trigger')?.setAttribute('aria-expanded', 'false');
    }
  };
  for (const group of groups) {
    const trigger = group.querySelector<HTMLButtonElement>('.action-trigger')!;
    trigger.addEventListener('click', () => {
      const open = !group.classList.contains('is-open');
      close();
      group.classList.toggle('is-dismissed', !open);
      group.classList.toggle('is-open', open);
      trigger.setAttribute('aria-expanded', String(open));
    });
    group.addEventListener('pointerleave', () => group.classList.remove('is-dismissed'));
  }
  root.addEventListener('pointerdown', (event) => {
    if (!(event.target as Element).closest('.action-group')) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });
}
