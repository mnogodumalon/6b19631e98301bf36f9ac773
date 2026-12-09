import { useRef } from 'react';
import { PublicShell } from '@/components/PublicShell';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { ChoiceGroup } from '@/components/blocks/ChoiceGroup';
import { BudgetTracker } from '@/components/blocks/BudgetTracker';
import { LoadProblem } from '@/components/blocks/LoadProblem';
import { SuccessCard } from '@/components/blocks/SuccessStep';
import { FieldErrorSummary } from '@/components/blocks/FieldErrorSummary';
import { Button } from '@/components/ui/button';
import { fieldNumber, fieldText, type PlanContext, type StepForm } from '@/lib/journey';
import { useEntnahmePage } from '@/lib/journey/pages/Entnahme';
import { tx } from '@/i18n';

export default function Entnahme() {
  const formRef = useRef<StepForm | null>(null);
  const linkedRef = useRef<string | null>(null);

  const check = async (ctx: PlanContext): Promise<string | null> => {
    const id = linkedRef.current;
    const menge = Number(String(formRef.current?.get('menge') ?? '').replace(',', '.'));
    if (!id || !Number.isFinite(menge)) return null;
    const fresh = await ctx.port.get('lagerartikel', id);
    const bestand = fresh ? fieldNumber(fresh, 'bestand') : null;
    if (bestand !== null && menge > bestand) return tx('Es ist nicht genug Bestand von diesem Artikel vorhanden.');
    return null;
  };

  const page = useEntnahmePage({ check });
  formRef.current = page.forms.entnahmen;
  linkedRef.current = page.linkedId;

  if (page.state === 'loading') return <PublicShell loading />;
  if (page.state === 'unavailable') return <PublicShell unavailable />;

  const articles = page.lists.lagerartikel;
  const article = articles.records.find(r => r.id === page.linkedId) ?? null;

  if (page.state === 'missing-link') {
    return (
      <PublicShell title={page.title} description={page.description}>
        <p className="text-sm text-muted-foreground">
          {tx('Dieser Link ist unvollständig. Scanne bitte den QR-Code des Artikels noch einmal.')}
        </p>
      </PublicShell>
    );
  }

  if (!articles.loaded && articles.error) {
    return (
      <PublicShell title={page.title} description={page.description}>
        <LoadProblem onRetry={articles.reload} />
      </PublicShell>
    );
  }

  if (articles.loaded && !article) {
    return (
      <PublicShell title={page.title} description={page.description}>
        <p className="text-sm text-muted-foreground">
          {tx('Dieser Link passt zu keinem Artikel. Scanne bitte den QR-Code noch einmal.')}
        </p>
      </PublicShell>
    );
  }

  if (page.state === 'sent') {
    return (
      <PublicShell title={page.title} description={page.description}>
        <SuccessCard
          heading={tx('Entnahme gespeichert')}
          rows={[
            ...(article ? [{ label: tx('Artikel'), value: fieldText(article, 'bezeichnung') }] : []),
            ...(page.sent?.sent ?? []).map(r => ({ key: r.key, label: r.label, value: r.value })),
          ]}
          actions={
            <Button type="button" variant="outline" className="min-h-11" data-journey-again="" onClick={page.another}>
              {tx('Weitere Entnahme erfassen')}
            </Button>
          }
        />
      </PublicShell>
    );
  }

  const form = page.forms.entnahmen;
  const mitarbeiter = page.pick('entnahmen', 'mitarbeiter');
  const einheit = article ? fieldText(article, 'einheit') : '';
  const bestand = article ? fieldNumber(article, 'bestand') : null;
  const menge = Number(String(form.get('menge') ?? '').replace(',', '.'));
  const over = bestand !== null && Number.isFinite(menge) && menge > bestand;

  return (
    <PublicShell title={page.title} description={page.description}>
      <form
        className="space-y-5"
        noValidate
        onSubmit={e => {
          e.preventDefault();
          void page.send();
        }}
      >
        {article && (
          <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-1 min-w-0">
            <p className="text-base font-semibold break-words">{fieldText(article, 'bezeichnung')}</p>
            <p className="text-sm text-muted-foreground break-words">
              {[fieldText(article, 'artikelnummer'), fieldText(article, 'lagerort')].filter(Boolean).join(' · ')}
            </p>
          </div>
        )}

        {mitarbeiter && (
          <Field form={form} name="mitarbeiter">
            <ChoiceGroup {...mitarbeiter} />
          </Field>
        )}

        <Bound form={form} name="menge" hint={einheit ? tx`Menge in ${einheit}` : undefined} />

        {bestand !== null && (
          <div className="space-y-2">
            <BudgetTracker
              format="count"
              budget={bestand}
              booked={Number.isFinite(menge) ? menge : 0}
              unit={einheit || tx('Stück')}
              label={tx('Bestand')}
              texts={{ booked: tx('Entnahme'), over: tx('Mehr als im Bestand!') }}
            />
            {over && (
              <p className="text-sm text-destructive" role="alert">
                {tx('Es ist nicht genug Bestand von diesem Artikel vorhanden.')}
              </p>
            )}
          </div>
        )}

        <FieldErrorSummary forms={[form]} />

        {page.submit.error && (
          <p className="text-sm text-destructive" role="alert">{page.submit.error.message}</p>
        )}
        {page.submit.offline && (
          <p className="text-sm text-muted-foreground">{tx('Keine Verbindung — deine Eingaben sind gesichert.')}</p>
        )}

        <Button type="submit" className="w-full min-h-11" disabled={page.submit.submitting}>
          {tx('Entnahme speichern')}
        </Button>
      </form>
    </PublicShell>
  );
}
