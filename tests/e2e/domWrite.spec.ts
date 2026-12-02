import { expect, test } from '@playwright/test';

// domWrite 헬퍼는 같은 값이면 쓰기를 생략하되, 결과 DOM은 무조건 쓰기와 항상 같아야 한다.
test('DOM 쓰기 생략 헬퍼는 무조건 쓰기와 같은 결과를 만든다', async ({ page }) => {
  await page.goto('/');
  const mismatches = await page.evaluate(async () => {
    const path = '/src/ui/domWrite.ts';
    const dom = (await import(/* @vite-ignore */ path)) as typeof import('../../src/ui/domWrite');
    const starts = ['', 'A', 'A B', '<b>A</b>', 'A<span>B</span>', '<span>A B</span>'];
    const values = ['', 'A', 'A B', 'A<span>B</span>', '1 웨이브 시작 <span>➜</span>'];
    const failed: string[] = [];
    const make = (html: string, title: string | null, disabled: boolean) => {
      const button = document.createElement('button');
      button.innerHTML = html;
      if (title !== null) button.setAttribute('title', title);
      button.disabled = disabled;
      return button;
    };
    for (const start of starts) {
      for (const value of values) {
        for (const title of [null, '', 'A']) {
          for (const disabled of [false, true]) {
            const cases: [
              string,
              (b: HTMLButtonElement) => void,
              (b: HTMLButtonElement) => void,
            ][] = [
              ['text', (b) => dom.setText(b, value), (b) => (b.textContent = value)],
              ['html', (b) => dom.setHtml(b, value), (b) => (b.innerHTML = value)],
              ['title', (b) => dom.setAttr(b, 'title', value), (b) => (b.title = value)],
              ['disabled', (b) => dom.setDisabled(b, !disabled), (b) => (b.disabled = !disabled)],
              [
                'same-disabled',
                (b) => dom.setDisabled(b, disabled),
                (b) => (b.disabled = disabled),
              ],
            ];
            for (const [name, guarded, plain] of cases) {
              const a = make(start, title, disabled);
              const b = make(start, title, disabled);
              guarded(a);
              plain(b);
              if (!a.isEqualNode(b)) failed.push(`${name}: ${start} -> ${value}`);
            }
          }
        }
      }
    }
    return failed;
  });
  expect(mismatches).toEqual([]);
});
