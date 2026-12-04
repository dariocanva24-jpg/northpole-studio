import { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import type { Lang } from '../types/studio';
import { hasCompleteLegalData, SITE_CONFIG } from '../config/site';

interface FooterLegalProps {
  lang: Lang;
  onOpenStatus?: () => void;
}

export function FooterLegal({ lang, onOpenStatus }: FooterLegalProps) {
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const { holderName, taxId, address, supportEmail } = SITE_CONFIG.legal;
  const legalComplete = hasCompleteLegalData();
  const isEs = lang === 'es';

  return (
    <>
      <footer className="border-t border-gold-royal/20 bg-night-void/90 px-6 py-5 pb-24 text-center text-xs text-ivory-dim lg:pb-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 sm:flex-row sm:text-left">
          <div className="space-y-1">
            <p className="font-semibold text-ivory-warm">
              {isEs ? SITE_CONFIG.brandName : SITE_CONFIG.brandDescriptorEn}
            </p>
            {legalComplete && (
              <>
                <p className="text-[11px] leading-relaxed text-ivory-dim">
                  {holderName} · CUIT/ID: {taxId} · {address}
                </p>
                <p className="text-[11px] text-ivory-muted">
                  {isEs ? 'Soporte (<24 h): ' : 'Support (<24h): '}
                  <a
                    href={`mailto:${supportEmail}`}
                    className="underline decoration-gold-royal/60 underline-offset-2 hover:text-gold-champagne"
                  >
                    {supportEmail}
                  </a>
                </p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-full border border-mint-border/35 bg-mint-well px-2.5 py-1 font-medium text-mint-live">
              <ShieldCheck className="h-3.5 w-3.5" />
              {isEs ? 'Garantía 30 días sin preguntas' : '30-day no-questions refund'}
            </span>
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="cursor-pointer underline decoration-gold-royal/50 underline-offset-2 hover:text-gold-champagne"
            >
              {isEs ? 'Privacidad y menores' : 'Privacy & Children'}
            </button>
            {onOpenStatus && (
              <button
                type="button"
                onClick={onOpenStatus}
                className="cursor-pointer underline decoration-gold-royal/50 underline-offset-2 hover:text-gold-champagne"
              >
                {isEs ? 'Estado del servicio' : 'Service Status'}
              </button>
            )}
          </div>
        </div>
      </footer>

      {privacyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-night-void/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-modal-title"
        >
          <div className="card-velvet relative w-full max-w-lg rounded-2xl p-6 text-left">
            <button
              type="button"
              onClick={() => setPrivacyOpen(false)}
              aria-label={isEs ? 'Cerrar' : 'Close'}
              className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-ivory-muted hover:bg-night-elevated hover:text-ivory"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 id="privacy-modal-title" className="font-display text-lg font-bold text-gold-champagne">
              {isEs
                ? 'Privacidad, datos de menores y devoluciones'
                : 'Privacy, Children’s Data & Refunds'}
            </h2>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-ivory-muted sm:text-sm">
              <p>
                <strong className="text-ivory">
                  {isEs ? '1. Procesamiento local en tu móvil:' : '1. Processed locally on your device:'}
                </strong>{' '}
                {isEs
                  ? 'Las fotos del fotomontaje, los PDFs y los audios propios que subes se procesan y guardan únicamente en tu dispositivo. Nunca se suben a servidores externos.'
                  : 'Photo composites, PDFs, and custom audio recordings you upload are processed and stored locally on your device only.'}
              </p>
              <p>
                <strong className="text-ivory">
                  {isEs ? '2. Verificación QR sin datos personales:' : '2. Privacy-first QR verification:'}
                </strong>{' '}
                {isEs
                  ? 'El código QR impreso apunta a un identificador aleatorio (/v/<id>) bloqueado para buscadores (noindex). Muestra únicamente el nombre de pila y nunca apellidos, ciudad ni edad. Puedes borrar cualquier certificado al instante.'
                  : 'Printed QR codes link to a random ID (/v/<id>) with noindex headers. Only the first name is shown—never surname, city, or age. You can delete any record anytime.'}
              </p>
              <p>
                <strong className="text-ivory">
                  {isEs ? '3. Pagos y garantía de 30 días:' : '3. Payments & 30-day guarantee:'}
                </strong>{' '}
                {isEs
                  ? `El cobro (tarjeta o PayPal) lo procesa Gumroad como comercio autorizado. Es un pago único sin suscripción ni renovación. Si no te convence, solicita el reembolso dentro de los 30 días${supportEmail ? ` escribiendo a ${supportEmail}` : ''} y devolvemos el importe sin preguntas.`
                  : `Checkout (card or PayPal) is handled by Gumroad as Merchant of Record. One-time payment, zero subscriptions. If you are not satisfied within 30 days${supportEmail ? `, email ${supportEmail}` : ''} for a full no-questions refund.`}
              </p>
              {legalComplete && (
                <p className="text-[11px] text-ivory-dim">
                  {holderName} · {taxId} · {address}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
