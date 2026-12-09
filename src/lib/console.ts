import { terminalMark } from './terminal';

function asDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Chrome's console %c formatter accepts only data: image URLs. Loading our own
// asset on idle keeps the signature out of the critical rendering path.
export function welcomeConsole() {
  const render = async () => {
    try {
      const response = await fetch('/media/console-signature.png');
      if (!response.ok) throw new Error('Banner unavailable');
      const image = await asDataUrl(await response.blob());
      console.log('%c ', `font-size:1px;line-height:1px;padding:100px 280px;background:#161616 url("${image}") center/cover no-repeat;border-radius:8px;`);
    } catch {
      console.log(`%c${terminalMark}`, 'font-family:monospace;color:#bcbcbc;background:#161616;padding:18px;line-height:1.3;');
    }
    console.log('%ccrafted by Ygor %c♥', 'font:12px monospace;color:#aaa;', 'font:14px monospace;color:#ddd;');
    console.log(`%cportfolio v${__APP_VERSION__} · build ${__BUILD_TIME__}`, 'font:10px monospace;color:#999;');
    console.log('%cCurioso? Abra o terminal do portfólio e digite help.\nCurious? Open the portfolio terminal and type help.', 'font:11px monospace;color:#aaa;line-height:1.8;');
  };
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(() => { void render(); }, { timeout: 2500 });
  else window.setTimeout(() => { void render(); }, 500);
}
