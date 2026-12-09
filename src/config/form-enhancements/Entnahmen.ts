// Auto-generated. Per-entity form-enhancements config for "Entnahmen".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["artikel", {"row": ["menge", "mitarbeiter"], "cols": "1fr 2fr"}, "entnahmezeitpunkt"],
  defaults: {
    'menge': { kind: 'literal', value: 1 },
    'entnahmezeitpunkt': { kind: 'today', withTime: true },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
