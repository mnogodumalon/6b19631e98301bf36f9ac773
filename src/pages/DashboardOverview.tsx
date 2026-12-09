import { useMemo, useState } from 'react';
import { format, differenceInCalendarDays } from 'date-fns';
import { IconAlertTriangle, IconPlus, IconQrcode, IconPackage, IconUserPlus } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { EnrichedEntnahmen } from '@/types/enriched';
import type { Lagerartikel } from '@/types/app';
import { tx, appLabel } from '@/i18n';
import { useClock, gruss, namen } from '@/lib/polish';
import { countOf } from '@/config/plan';
import { Button } from '@/components/ui/button';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { HeroBanner } from '@/components/HeroBanner';
import { WorkList } from '@/components/WorkList';
import { ChartWidget, type ChartRow, type ChartSegment } from '@/components/widgets/ChartWidget';

const ARTICLE_PAGE = 10;

function entnahmeKey(e: EnrichedEntnahmen): string {
  return e.fields.entnahmezeitpunkt ?? e.createdat ?? '';
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { mitarbeiter, lagerartikel, entnahmen } = data;
  const crud = useEntityCrud(data);
  const enrichedEntnahmen = crud.enriched.entnahmen;
  const clock = useClock();
  const todayKey = format(clock, 'yyyy-MM-dd');

  const [catSel, setCatSel] = useState<ChartSegment<Lagerartikel> | null>(null);
  const [period, setPeriod] = useState<'heute' | 'woche' | null>(null);
  const [showAll, setShowAll] = useState(false);

  const isCritical = (a: Lagerartikel) =>
    a.fields.mindestbestand != null && (a.fields.bestand ?? 0) < a.fields.mindestbestand;

  const critical = useMemo(
    () => lagerartikel.filter(isCritical).sort((a, b) => ratio(a) - ratio(b)),
    [lagerartikel],
  );

  const sortedEntnahmen = useMemo(
    () => [...enrichedEntnahmen].sort((a, b) => entnahmeKey(b).localeCompare(entnahmeKey(a))),
    [enrichedEntnahmen],
  );
  const today = sortedEntnahmen.filter(e => entnahmeKey(e).slice(0, 10) === todayKey);
  const week = sortedEntnahmen.filter(e => {
    const k = entnahmeKey(e).slice(0, 10);
    return k !== '' && differenceInCalendarDays(clock, new Date(k)) <= 6;
  });
  const recent = period === 'heute' ? today : period === 'woche' ? week : sortedEntnahmen;

  const articleRows = useMemo<ChartRow<Lagerartikel>[]>(
    () => lagerartikel.map(a => ({ id: `lagerartikel:${a.record_id}`, data: a })),
    [lagerartikel],
  );
  const entnahmeRows = useMemo<ChartRow<EnrichedEntnahmen>[]>(
    () => enrichedEntnahmen.map(e => ({ id: `entnahmen:${e.record_id}`, data: e })),
    [enrichedEntnahmen],
  );

  const shownArticles = useMemo(() => {
    const list = lagerartikel
      .filter(a => !catSel || catSel.test({ id: `lagerartikel:${a.record_id}`, data: a }))
      .sort((a, b) => {
        const ca = isCritical(a) ? 0 : 1;
        const cb = isCritical(b) ? 0 : 1;
        if (ca !== cb) return ca - cb;
        return (a.fields.bezeichnung ?? '').localeCompare(b.fields.bezeichnung ?? '');
      });
    return list;
  }, [lagerartikel, catSel]);
  const visibleArticles = showAll ? shownArticles : shownArticles.slice(0, ARTICLE_PAGE);

  function ratio(a: Lagerartikel): number {
    const min = a.fields.mindestbestand ?? 0;
    return min > 0 ? (a.fields.bestand ?? 0) / min : 1;
  }

  const last = sortedEntnahmen[0];
  const contextLine = critical.length > 0
    ? tx`${namen(critical.map(a => a.fields.bezeichnung ?? ''))} — Bestand unter dem Mindestbestand.`
    : last
      ? tx`Zuletzt hat ${last.mitarbeiterName} den Artikel ${last.artikelName} entnommen.`
      : tx`Noch keine Entnahmen erfasst — scanne den QR-Code eines Artikels, um zu starten.`;

  const emptyApp = lagerartikel.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{contextLine}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <a href="#/intents/entnahme-erfassen">
              <IconQrcode size={16} className="shrink-0" />
              {tx('Entnahme erfassen')}
            </a>
          </Button>
          {crud.lagerartikel.canWrite && (
            <Button variant="outline" onClick={() => crud.lagerartikel.openCreate({})}>
              <IconPlus size={16} className="shrink-0" />
              {tx('Neuer Artikel')}
            </Button>
          )}
          {crud.mitarbeiter.canWrite && (
            <Button variant="outline" onClick={() => crud.mitarbeiter.openCreate({ aktiv: true })}>
              <IconUserPlus size={16} className="shrink-0" />
              {tx('Neuer Mitarbeiter')}
            </Button>
          )}
        </div>
      </div>

      {emptyApp ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-card p-10 text-center shadow-lg">
          <IconPackage size={48} className="text-muted-foreground" />
          <p className="max-w-md text-sm text-muted-foreground">
            {tx('Richte dein Lager ein: lege den ersten Artikel mit Bestand und Mindestbestand an.')}
          </p>
          {crud.lagerartikel.canWrite && (
            <Button onClick={() => crud.lagerartikel.openCreate({})}>{tx('Ersten Artikel anlegen')}</Button>
          )}
        </div>
      ) : (
        <DashboardGrid
          variant="wide"
          hero={critical.length > 0 && (
            <HeroBanner
              icon={<IconAlertTriangle size={18} />}
              action={{
                label: crud.lagerartikel.canWrite ? tx('Bestand korrigieren') : tx('Artikel öffnen'),
                onClick: () => (crud.lagerartikel.canWrite
                  ? crud.lagerartikel.openEdit(critical[0])
                  : crud.lagerartikel.openDetail(critical[0])),
              }}
            >
              <b>{countOf('lagerartikel', critical.length, appLabel('lagerartikel'))}</b>{' '}
              {tx('unter Mindestbestand')}: {namen(critical.map(a => a.fields.bezeichnung ?? ''), 3)}
            </HeroBanner>
          )}
          kpis={(
            <StatStrip>
              <StatStripItem
                title={tx('Entnahmen heute')}
                value={today.length}
                onClick={() => setPeriod(p => (p === 'heute' ? null : 'heute'))}
                active={period === 'heute'}
              />
              <StatStripItem
                title={tx('Letzte 7 Tage')}
                value={week.length}
                onClick={() => setPeriod(p => (p === 'woche' ? null : 'woche'))}
                active={period === 'woche'}
              />
            </StatStrip>
          )}
          primary={(
            <div className="overflow-hidden rounded-2xl bg-card shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  {catSel ? tx`Bestand — ${catSel.label}` : tx('Bestand und Mindestbestand')}
                </h2>
                <span className="text-xs text-muted-foreground">
                  {countOf('lagerartikel', shownArticles.length, appLabel('lagerartikel'))}
                </span>
              </div>
              <ul className="divide-y divide-border">
                {visibleArticles.map(a => {
                  const bestand = a.fields.bestand ?? 0;
                  const min = a.fields.mindestbestand;
                  const low = isCritical(a);
                  const pct = min && min > 0 ? Math.min(100, Math.round((bestand / (min * 2)) * 100)) : 100;
                  return (
                    <li key={a.record_id}>
                      <button
                        type="button"
                        onClick={() => crud.lagerartikel.openDetail(a)}
                        className="flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 text-left hover:bg-muted/50"
                      >
                        <span className="min-w-0 flex-1 basis-48">
                          <span className="block truncate text-sm font-medium">{a.fields.bezeichnung}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {a.fields.artikelnummer}
                            {a.fields.kategorie?.label ? ` · ${a.fields.kategorie.label}` : ''}
                            {a.fields.lagerort ? ` · ${a.fields.lagerort}` : ''}
                          </span>
                        </span>
                        <span className="flex w-full min-w-0 items-center gap-3 sm:w-64">
                          <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                            <span
                              className={`block h-full rounded-full ${low ? 'bg-destructive' : 'bg-emerald-500'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </span>
                          <span className={`shrink-0 text-sm tabular-nums ${low ? 'font-semibold text-destructive' : ''}`}>
                            {bestand}{min != null ? ` / ${min}` : ''} {a.fields.einheit ?? ''}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
                {visibleArticles.length === 0 && (
                  <li className="px-5 py-6 text-sm text-muted-foreground">{tx('Keine Artikel in dieser Kategorie.')}</li>
                )}
              </ul>
              {shownArticles.length > ARTICLE_PAGE && (
                <div className="border-t border-border px-5 py-3">
                  <Button variant="ghost" size="sm" onClick={() => setShowAll(v => !v)}>
                    {showAll ? tx('Weniger anzeigen') : tx('Alle Artikel anzeigen')}
                  </Button>
                </div>
              )}
            </div>
          )}
          aside={(
            <>
              <ChartWidget<Lagerartikel>
                title={tx('Bestand je Kategorie')}
                rows={articleRows}
                dimension={{ kind: 'category', accessor: r => r.data.fields.kategorie, label: tx('Kategorie') }}
                measure={{ aggregate: 'sum', label: tx('Bestand'), value: r => r.data.fields.bestand ?? null, format: 'number' }}
                interaction={{ mode: 'filter', selectedKey: catSel?.key ?? null, onSelect: setCatSel }}
              />
              <ChartWidget<EnrichedEntnahmen>
                title={tx('Entnahmen je Artikel')}
                rows={entnahmeRows}
                dimension={{ kind: 'category', accessor: r => r.data.artikelName, label: tx('Artikel') }}
              />
              <ChartWidget<EnrichedEntnahmen>
                title={tx('Entnahmen je Mitarbeiter')}
                rows={entnahmeRows}
                dimension={{ kind: 'category', accessor: r => r.data.mitarbeiterName, label: tx('Mitarbeiter') }}
              />
              <WorkList
                title={tx('Letzte Entnahmen')}
                items={recent.map(e => {
                  const art = lagerartikel.find(a => a.record_id === e.fields.artikel?.split('/').pop());
                  const ts = entnahmeKey(e);
                  return {
                    id: e.record_id,
                    title: e.artikelName,
                    secondLine: (
                      <>
                        <span className="font-medium text-foreground">{e.fields.menge} {art?.fields.einheit ?? ''}</span>
                        <span className="text-muted-foreground"> · {e.mitarbeiterName}{ts ? ` · ${format(new Date(ts), 'dd.MM. HH:mm')}` : ''}</span>
                      </>
                    ),
                  };
                })}
                onItemClick={id => {
                  const r = entnahmen.find(x => x.record_id === id);
                  if (r) crud.entnahmen.openDetail(r);
                }}
                empty={{
                  text: tx('Noch keine Entnahmen — scanne den QR-Code eines Artikels.'),
                  action: { label: tx('Entnahme erfassen'), onClick: () => { window.location.hash = '#/intents/entnahme-erfassen'; } },
                }}
              />
            </>
          )}
        />
      )}
      {mitarbeiter.length === 0 && !emptyApp && crud.mitarbeiter.canWrite && (
        <p className="text-sm text-muted-foreground">
          {tx('Noch keine Mitarbeiter angelegt — ohne sie kann niemand Entnahmen erfassen.')}
        </p>
      )}
      {crud.surfaces}
    </div>
  );
}
