import { useLayoutEffect, useState } from 'react';
import { IconMoon as Moon, IconSun as Sun } from '@tabler/icons-react';
import { storageRead } from '../lib/documents';
import type { Lang } from '../types';

export default function ThemeSwitch({ lang }: { lang: Lang }) {
  const [light, setLight] = useState(() => storageRead('directory.theme', 'dark') === 'light');
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#fdfdfb' : '#080808');
    try { localStorage.setItem('directory.theme', light ? 'light' : 'dark'); } catch {}
  }, [light]);
  const label = lang === 'pt' ? 'Tema claro' : 'Light theme';
  return <button type="button" className="frame-terminal" aria-label={label} aria-pressed={light} title={label} onClick={() => setLight(value => !value)}>
    {light ? <Moon size={17} /> : <Sun size={17} />}
  </button>;
}
