/**
 * widgets/JoinQr.tsx — the plan's public pages as BOUND QR codes and links.
 *
 * @since 2026-11-26 (a QR view asked for its page by an entity the page has no link to and
 *        read „noch nicht veröffentlicht“ over a published page)
 *
 * GENERATED FROM THE PLAN — one component and one hook per public page, already tied to
 * its page. Place it; never name an entity or a slug, never call PublicPageQr or
 * usePublicPageLink yourself for a page listed here:
 *   <EntnahmeQr recordId={<id of the lagerartikel record>} size="34vh" />   → #/public/entnahme?…=<that record>
 * Every component takes the QR's own props (size, showLink, linkClassName …).
 */
import { PublicPageQr, usePublicPageLink, type PublicPageQrProps } from '@/components/widgets/PublicPageQr';

type QrProps = Omit<PublicPageQrProps, 'entity' | 'recordId' | 'page'>;
type ForRecord = QrProps & { recordId: string | null | undefined };

/** „entnahme“ for ONE lagerartikel record — Mitarbeiter scannen den QR-Code eines Artikels und landen auf dieser Seite. Der Artikel ist über den Link bereits gewählt. Sie wählen ihren Namen aus den aktive */
export function EntnahmeQr({ recordId, ...qr }: ForRecord) {
  return <PublicPageQr entity="lagerartikel" recordId={recordId} page="entnahme" {...qr} />;
}
export function useEntnahmeLink(recordId: string | null | undefined) {
  return usePublicPageLink('lagerartikel', recordId, 'entnahme');
}
