import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import type { Lang } from '../types';
import { IconCube as Cube, IconLayoutGrid as SquaresFour } from '@tabler/icons-react';
import { Brand } from './Icons';
import './contribution-calendar.css';

type Day = { date: string; count: number; level: number };
type Calendar = { user: string; total: number; days: Day[] };

function ActivityGrid({ calendar, lang, relief }: { calendar: Calendar; lang: Lang; relief: boolean }) {
  const { days, total } = calendar;
  const [selected, select] = useState(days.length - 1);
  const viewport = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ index: number; x: number; y: number } | null>(null);
  function showDay(button: HTMLButtonElement, index: number) {
    const bounds = viewport.current?.getBoundingClientRect();
    if (!bounds || !bounds.width) return;
    const cell = button.getBoundingClientRect();
    setTip({ index, x: (cell.left + cell.width / 2 - bounds.left) / bounds.width * 100, y: cell.top - bounds.top });
  }
  useEffect(() => {
    const clear = () => setTip(null);
    window.addEventListener('resize', clear);
    return () => window.removeEventListener('resize', clear);
  }, []);
  const pt = lang === 'pt';
  const locale = pt ? 'pt-BR' : 'en-US';
  const dateText = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const monthText = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
  const offset = new Date(days[0].date).getUTCDay();
  const weeks = Array.from({ length: Math.ceil((days.length + offset) / 7) }, (_, column) => {
    const start = Math.max(0, column * 7 - offset);
    const entries = days.slice(start, (column + 1) * 7 - offset);
    const month = entries.find(day => day.date.endsWith('-01'));
    return { start, entries, month };
  });
  const quantity = (count: number) => `${count.toLocaleString(locale)} ${pt
    ? count === 1 ? 'contribuição' : 'contribuições'
    : count === 1 ? 'contribution' : 'contributions'}`;
  const describe = (day: Day) => `${dateText.format(new Date(day.date))} · ${quantity(day.count)}`;
  const activeDays = days.filter(day => day.count > 0).length;
  const peak = days.reduce((best, day) => day.count > best.count ? day : best);

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const targets: Record<string, number> = {
      ArrowLeft: index - 7, ArrowRight: index + 7, ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: days.length - 1,
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(days.length - 1, targets[event.key]));
    viewport.current?.querySelector<HTMLButtonElement>(`[data-index="${next}"]`)?.focus();
  }

  return <>
    <dl className="contribution-stats">
      <div><dt>{pt ? 'Contribuições' : 'Contributions'}</dt><dd>{total.toLocaleString(locale)}</dd></div>
      <div><dt>{pt ? 'Dias ativos' : 'Active days'}</dt><dd>{activeDays}</dd></div>
      <div><dt>{pt ? 'Recorde diário' : 'Daily best'}</dt><dd>{peak.count.toLocaleString(locale)}</dd></div>
    </dl>
    <div className="contribution-chart" ref={viewport} data-relief={relief} onPointerLeave={() => setTip(null)} style={{ '--weeks': weeks.length } as CSSProperties}>
      {weeks.map(({ start, entries, month }) => <div className="contribution-week" key={entries[0].date}>
        <span className="contribution-month">{month && monthText.format(new Date(month.date)).replace('.', '')}</span>
        {entries.map((day, withinWeek) => {
          const index = start + withinWeek;
          return <button type="button" key={day.date} className="contribution-cell" data-index={index} data-level={day.level}
          style={{ gridRow: (index + offset) % 7 + 2, '--height': `${day.level * 1.6}px` } as CSSProperties}
          tabIndex={selected === index ? 0 : -1} aria-label={describe(day)} aria-pressed={selected === index}
          onPointerEnter={e => showDay(e.currentTarget, index)} onBlur={() => setTip(null)}
          onFocus={e => { select(index); showDay(e.currentTarget, index); }} onClick={e => { select(index); showDay(e.currentTarget, index); }}
          onKeyDown={event => { if (event.key === 'Escape') setTip(null); else navigate(event, index); }} />;
        })}
      </div>)}
      {tip && <span className="map-tip" aria-hidden="true" style={{ '--anchor': `${tip.x}%`, top: tip.y } as CSSProperties}><strong>{quantity(days[tip.index].count)}</strong> {pt ? 'em' : 'on'} {dateText.format(new Date(days[tip.index].date))}</span>}
    </div>
    <div className="contribution-footer">
      <span>{describe(days[selected])}</span>
      <span className="contribution-legend">{pt ? 'Menos' : 'Less'}{[0, 1, 2, 3, 4].map(level => <i key={level} data-level={level} />)}{pt ? 'Mais' : 'More'}</span>
    </div>
  </>;
}

export default function ContributionCalendar({ lang }: { lang: Lang }) {
  const [relief, setRelief] = useState(false);
  const [calendar, setCalendar] = useState<Calendar | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const pt = lang === 'pt';
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/github/contributions', { signal: controller.signal });
        if (!response.ok) throw new Error();
        const data: Calendar = await response.json();
        if (!Array.isArray(data.days) || !data.days.length || !Number.isSafeInteger(data.total)) throw new Error();
        if (!controller.signal.aborted) setCalendar(data);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  const modeLabel = relief ? (pt ? 'Ver mapa plano' : 'Show flat map') : (pt ? 'Ver mapa 3D' : 'Show 3D map');
  return <section className="contribution-calendar" aria-label={pt ? 'Atividade no GitHub' : 'GitHub activity'}>
    <header><h2><Brand name="github" size={17} />{pt ? 'Atividade no GitHub' : 'GitHub activity'}</h2>
      {calendar && <button type="button" className="map-switch" aria-label={modeLabel} onClick={() => setRelief(value => !value)}>{relief ? <SquaresFour size={17} /> : <Cube size={17} />}<span className="map-tip" aria-hidden="true">{modeLabel}</span></button>}
    </header>
    {calendar ? <ActivityGrid key={String(relief)} calendar={calendar} lang={lang} relief={relief} /> : error
      ? <div role="status">{pt ? 'Calendário indisponível.' : 'Calendar unavailable.'} <button className="contribution-retry" type="button" onClick={() => { setError(false); setAttempt(value => value + 1); }}>{pt ? 'Tentar novamente' : 'Try again'}</button></div>
      : <p role="status">{pt ? 'Carregando contribuições…' : 'Loading contributions…'}</p>}
  </section>;
}
