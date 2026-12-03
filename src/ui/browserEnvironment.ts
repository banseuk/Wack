const MOBILE_USER_AGENT = /Android|iPhone|iPad|iPod|Mobile|webOS/i;
const EMBEDDED_BROWSER_USER_AGENT = /KAKAOTALK|Instagram|FBAN|FBAV|Line\//i;

export function isWebsiteTransparencyAvailable(): boolean {
  const userAgent = navigator.userAgent;
  const mobile =
    MOBILE_USER_AGENT.test(userAgent) || window.matchMedia('(pointer: coarse)').matches;
  const embedded =
    EMBEDDED_BROWSER_USER_AGENT.test(userAgent) ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return !mobile && !embedded;
}
