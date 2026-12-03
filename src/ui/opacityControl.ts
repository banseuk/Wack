import './opacity-control.css';
import { isWebsiteTransparencyAvailable } from './browserEnvironment';

const STORAGE_KEY = 'castle-defense-transparency';

export function connectOpacityControl(root: HTMLElement): void {
  if (!isWebsiteTransparencyAvailable()) return;
  const shell = root.querySelector<HTMLElement>('.shell');
  if (!shell) throw new Error('Missing game shell');
  const control = document.createElement('div');
  control.className = 'opacity-control';
  control.innerHTML = `
    <label for="screen-transparency">화면 투명도</label>
    <input id="screen-transparency" type="range" min="0" max="80" step="1" value="0" aria-describedby="transparency-help">
    <output for="screen-transparency">0%</output>
    <span id="transparency-help" class="opacity-help">0%는 선명하게 · 페이지 배경에 적용</span>`;
  root.prepend(control);
  const slider = control.querySelector('input')!;
  const output = control.querySelector('output')!;
  const apply = (value: number) => {
    const percent = Number.isFinite(value) ? Math.min(80, Math.max(0, Math.round(value))) : 0;
    slider.value = String(percent);
    output.textContent = `${percent}%`;
    slider.setAttribute('aria-valuetext', `투명도 ${percent}%`);
    shell.style.opacity = String(1 - percent / 100);
  };
  try {
    apply(Number(localStorage.getItem(STORAGE_KEY)));
  } catch {
    apply(0);
  }
  slider.addEventListener('input', () => {
    apply(slider.valueAsNumber);
    try {
      localStorage.setItem(STORAGE_KEY, slider.value);
    } catch {
      // 저장 차단 환경에서도 현재 화면 조절은 유지한다.
    }
  });
}
