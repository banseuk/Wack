/**
 * 100ms 구독 갱신에서 같은 값을 다시 쓰면 노드 재생성·속성 변경 기록·스타일 재계산이 반복된다.
 * 아래 함수는 무조건 쓴 결과와 DOM이 정확히 같을 때만 쓰기를 생략한다.
 */

/** `node.textContent = value`와 같은 결과(텍스트 노드 1개, 빈 값이면 자식 없음)일 때만 생략한다. */
export function setText(node: Node, value: string): void {
  const child = node.firstChild;
  const same =
    value === ''
      ? child === null
      : child !== null &&
        child === node.lastChild &&
        child.nodeType === Node.TEXT_NODE &&
        child.nodeValue === value;
  if (!same) node.textContent = value;
}

/** 현재 직렬화가 같으면 생략한다. 정규형이 아닌 HTML은 항상 다시 써서 기존 동작과 같다. */
export function setHtml(element: Element, html: string): void {
  if (element.innerHTML !== html) element.innerHTML = html;
}

export function setDisabled(element: HTMLButtonElement | HTMLSelectElement, value: boolean): void {
  if (element.disabled !== value) element.disabled = value;
}

/** 속성이 없을 때와 빈 값을 구분하기 위해 getAttribute로 비교한다(`title` 포함). */
export function setAttr(element: Element, name: string, value: string): void {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}
