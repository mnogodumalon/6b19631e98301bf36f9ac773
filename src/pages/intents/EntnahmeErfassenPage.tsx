/**
 * Entnahme erfassen — 4-Schritt-Wizard.
 * Steps: 1) Artikel wählen (Suche nach Nummer/Name, z. B. vom QR-Code) → 2) Menge eingeben → 3) Mitarbeiter bestätigen → 4) Prüfen & speichern.
 * Reads: lagerartikel, mitarbeiter. Writes: entnahmen (Zeitpunkt setzt der Flow selbst; Bestandsprüfung vor dem Schreiben).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useRef, useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldNumber, fieldRef } from '@/lib/journey';
import type { StepForm } from '@/lib/journey';
import { useEntnahmeErfassenFlow } from '@/lib/journey/flows/EntnahmeErfassen';
import { tx } from '@/i18n';

export default function EntnahmeErfassenPage() {
  const [step, setStep] = useState(1);
  const formRef = useRef<StepForm<'entnahmen'> | null>(null);

  const flow = useEntnahmeErfassenFlow({
    steps: { artikel: 1, menge: 2, mitarbeiter: 3 },
    items: {
      artikel: a => ({
        id: a.id,
        title: fieldText(a, 'bezeichnung'),
        subtitle: [fieldText(a, 'artikelnummer'), fieldText(a, 'lagerort')].filter(Boolean).join(' · '),
        stats: [{ label: tx('Bestand'), value: `${fieldNumber(a, 'bestand') ?? 0} ${fieldText(a, 'einheit')}`.trim() }],
      }),
      mitarbeiter: m => ({
        id: m.id,
        title: `${fieldText(m, 'vorname')} ${fieldText(m, 'nachname')}`.trim(),
        subtitle: fieldText(m, 'personalnummer'),
      }),
    },
    check: async ctx => {
      const form = formRef.current;
      const artikelId = form ? String(form.get('artikel') ?? '') : '';
      if (!artikelId) return null;
      const menge = Number(form?.get('menge') ?? 0);
      const rec = await ctx.port.get('lagerartikel', artikelId);
      const bestand = rec ? fieldNumber(rec, 'bestand') : null;
      if (bestand !== null && menge > bestand) {
        return tx('Es ist nicht genug Bestand von diesem Artikel vorhanden.');
      }
      return null;
    },
  });
  formRef.current = flow.forms.entnahmen;

  const form = flow.forms.entnahmen;
  const artikelId = String(form.get('artikel') ?? '');
  const artikelRec = artikelId ? flow.picks.artikel.recordOf(artikelId) : undefined;
  const bestand = artikelRec ? fieldNumber(artikelRec, 'bestand') : null;
  const einheit = artikelRec ? fieldText(artikelRec, 'einheit') : '';
  const menge = Number(form.get('menge') ?? 0);
  const overshoot = bestand !== null && menge > bestand;
  void fieldRef;

  return (
    <IntentWizardShell
      title={tx('Entnahme erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Entnimm einen Artikel aus dem Lager und halte die Menge fest.'),
        needs: [tx('Artikelnummer oder QR-Code'), tx('Entnommene Menge')],
      }}
    >
      <WizardStep label={tx('Artikel')} description={tx('Suche den Artikel per Nummer oder Name.')}>
        <EntitySelectStep
          {...flow.picks.artikel.select}
          {...flow.pick('artikel')}
          searchPlaceholder={tx('Artikelnummer oder Bezeichnung …')}
          avatar="none"
        />
      </WizardStep>

      <WizardStep label={tx('Menge')} description={tx('Wie viel entnimmst du?')} needs={['artikel']}>
        <div className="space-y-4">
          {artikelRec && (
            <div className="rounded-xl border border-border bg-muted p-3 text-sm">
              <div className="font-medium text-foreground">{fieldText(artikelRec, 'bezeichnung')}</div>
              <div className="text-muted-foreground">
                {tx('Verfügbarer Bestand')}: {bestand ?? '—'} {einheit}
              </div>
            </div>
          )}
          <Bound form={form} name="menge" hint={einheit ? tx`Angabe in ${einheit}` : undefined} />
          {overshoot && (
            <p className="text-xs text-destructive">
              {tx('Die Menge übersteigt den verfügbaren Bestand.')}
            </p>
          )}
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Mitarbeiter')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Mitarbeiter')} description={tx('Wähle den Mitarbeiter, der entnimmt.')} needs={['artikel', 'menge']}>
        <EntitySelectStep
          {...flow.picks.mitarbeiter.select}
          {...flow.pick('mitarbeiter')}
          searchPlaceholder={tx('Name oder Personalnummer …')}
          avatar="initials"
        />
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'zeitpunkt', label: tx('Entnahmezeitpunkt'), value: tx('Wird beim Speichern automatisch gesetzt') }]}
            whatHappensNext={tx('Die Entnahme wird gespeichert, der Bestand wird anschließend automatisch angepasst.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[{ label: tx('Zum Dashboard'), href: '#/' }]}
        />
      )}
    </IntentWizardShell>
  );
}
