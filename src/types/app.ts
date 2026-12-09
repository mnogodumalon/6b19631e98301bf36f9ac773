import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Mitarbeiter {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    personalnummer?: string;
    email?: string;
    telefon?: string;
    aktiv?: boolean;
  };
}

export interface Lagerartikel {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    artikelnummer?: string;
    bezeichnung?: string;
    kategorie?: LookupValue;
    beschreibung?: string;
    einheit?: string;
    lagerort?: string;
    bestand?: number;
    mindestbestand?: number;
  };
}

export interface Entnahmen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    artikel?: RecordUrl; // applookup -> URL zu 'Lagerartikel' Record
    menge?: number;
    mitarbeiter?: RecordUrl; // applookup -> URL zu 'Mitarbeiter' Record
    entnahmezeitpunkt?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export const APP_IDS = {
  MITARBEITER: '6b19630add08b5bf8863d190',
  LAGERARTIKEL: '6b19630e193cdc86ecd32801',
  ENTNAHMEN: '6b19630e7252c4da4f15a861',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'lagerartikel': {
    kategorie: [{ key: "werkzeug", get label() { return lookupLabel('lagerartikel', 'kategorie', "werkzeug") ?? "Werkzeug"; } }, { key: "ersatzteil", get label() { return lookupLabel('lagerartikel', 'kategorie', "ersatzteil") ?? "Ersatzteil"; } }, { key: "material", get label() { return lookupLabel('lagerartikel', 'kategorie', "material") ?? "Material"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'mitarbeiter': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'personalnummer': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'aktiv': 'bool',
  },
  'lagerartikel': {
    'artikelnummer': 'string/text',
    'bezeichnung': 'string/text',
    'kategorie': 'lookup/radio',
    'beschreibung': 'string/textarea',
    'einheit': 'string/text',
    'lagerort': 'string/text',
    'bestand': 'number',
    'mindestbestand': 'number',
  },
  'entnahmen': {
    'artikel': 'applookup/select',
    'menge': 'number',
    'mitarbeiter': 'applookup/select',
    'entnahmezeitpunkt': 'date/datetimeminute',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateMitarbeiter = StripLookup<Mitarbeiter['fields']>;
export type CreateLagerartikel = StripLookup<Lagerartikel['fields']>;
export type CreateEntnahmen = StripLookup<Entnahmen['fields']>;