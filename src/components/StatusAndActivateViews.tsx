import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import type { Lang, VerifyReason } from '../types/studio';
import { SITE_CONFIG } from '../config/site';
import { FooterLegal } from './FooterLegal';

interface ActivateViewProps {
  lang: Lang;
  status: 'verifying' | 'error';
  reason?: VerifyReason;
  initialKey?: string;
  onRetryKey: (key: string) => Promise<void>;
  onGoHome: () => void;
}

export function ActivateView({
  lang,
  status,
  reason,
  initialKey = '',
  onRetryKey,
  onGoHome,
}: ActivateViewProps) {
  const [manualKey, setManualKey] = useState(initialKey);
  const [busy, setBusy] = useState(false);
  const isEs = lang === 'es';
  const supportEmail = SITE_CONFIG.legal.supportEmail;
  const supportHintEs = supportEmail ? ` o escríbenos a ${supportEmail}` : '';
  const supportHintEn = supportEmail ? ` or email ${supportEmail}` : '';

  const getMessage = () => {
    if (reason === 'refunded') {
      return isEs
        ? `Este código figura como devuelto o reembolsado. Si crees que es un error, contacta con soporte${supportEmail ? ` (${supportEmail})` : ''}.`
        : `This license appears as refunded or charged back. If this is an error, contact support${supportEmail ? ` (${supportEmail})` : ''}.`;
    }
    if (reason === 'retry' || reason === 'not_configured') {
      return isEs
        ? `No pudimos comprobar el código en este momento (error de red o configuración). Inténtalo de nuevo en unos segundos${supportHintEs}.`
        : `We could not verify this license right now. Please try again in a few seconds${supportHintEn}.`;
    }
    return isEs
      ? `Código no reconocido. Copia la clave completa desde tu recibo de Gumroad${supportHintEs}.`
      : `License key not recognized. Copy the full key from your Gumroad receipt${supportHintEn}.`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualKey.trim()) return;
    setBusy(true);
    await onRetryKey(manualKey.trim());
    setBusy(false);
  };

  return (
    <div className="relative z-10 flex min-h-screen flex-col justify-between">
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="card-velvet w-full max-w-md rounded-2xl p-6 text-center">
          {status === 'verifying' ? (
            <div className="space-y-4 py-6">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-gold-champagne" />
              <h1 className="font-display text-xl font-bold text-ivory">
                {isEs ? 'Activando tu acceso...' : 'Activating your access...'}
              </h1>
              <p className="text-sm text-ivory-muted">
                {isEs
                  ? 'Estamos comprobando tu clave de Gumroad.'
                  : 'Verifying your Gumroad license key.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <AlertTriangle className="mx-auto h-10 w-10 text-gold-bright" />
              <h1 className="font-display text-xl font-bold text-ivory">
                {reason === 'refunded'
                  ? isEs
                    ? 'Acceso devuelto'
                    : 'License refunded'
                  : isEs
                    ? 'No se pudo activar aún'
                    : 'Could not activate yet'}
              </h1>
              <p className="text-sm leading-relaxed text-ivory-muted">{getMessage()}</p>

              <form onSubmit={handleSubmit} className="space-y-3 pt-2">
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-royal" />
                  <input
                    type="text"
                    value={manualKey}
                    onChange={(e) => setManualKey(e.target.value)}
                    placeholder={isEs ? 'Pega tu clave de licencia' : 'Paste your license key'}
                    className="input-royal h-11 pl-10 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy || !manualKey.trim()}
                  className="btn-lacre flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full text-sm disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  <span>{isEs ? 'Activar acceso' : 'Activate access'}</span>
                </button>
              </form>

              <button
                type="button"
                onClick={onGoHome}
                className="btn-secondary flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full text-xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{isEs ? 'Volver al inicio' : 'Back to home'}</span>
              </button>
            </div>
          )}
        </div>
      </main>
      <FooterLegal lang={lang} />
    </div>
  );
}

interface GraciasViewProps {
  lang: Lang;
  onActivateKey: (key: string) => Promise<void>;
  onGoHome: () => void;
}

export function GraciasView({ lang, onActivateKey, onGoHome }: GraciasViewProps) {
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const isEs = lang === 'es';
  const supportEmail = SITE_CONFIG.legal.supportEmail;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!key.trim()) return;
    setBusy(true);
    await onActivateKey(key.trim());
    setBusy(false);
  };

  return (
    <div className="relative z-10 flex min-h-screen flex-col justify-between">
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="card-velvet w-full max-w-lg rounded-2xl p-6 text-center sm:p-8">
          <CheckCircle2 className="mx-auto h-11 w-11 text-mint-live" />
          <h1 className="font-display mt-3 text-2xl font-bold text-ivory">
            {isEs ? '¡Compra completada!' : 'Order complete!'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ivory-muted">
            {isEs
              ? 'Esto es un pago único: no hay suscripción ni renovación automática. Abre el recibo de Gumroad y pulsa «Abrir mi pase», o pega tu clave aquí debajo:'
              : 'This is a one-time payment—no subscription or renewal. Open your Gumroad receipt and tap "Open my pass", or paste your license key below:'}
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            <input
              type="text"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder={isEs ? 'Clave de Gumroad (ej. A1B2C3D4-...)' : 'Gumroad license key'}
              className="input-royal h-12 text-center text-sm"
            />
            <button
              type="submit"
              disabled={busy || !key.trim()}
              className="btn-lacre flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full text-sm disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>{isEs ? 'Abrir mi acceso ahora' : 'Unlock my access now'}</span>
            </button>
          </form>

          <p className="mt-4 text-xs text-ivory-dim">
            {isEs
              ? `Garantía de 30 días sin preguntas${supportEmail ? ` · Soporte (<24 h): ${supportEmail}` : ''}`
              : `30-day no-questions refund${supportEmail ? ` · Support (<24h): ${supportEmail}` : ''}`}
          </p>

          <button
            type="button"
            onClick={onGoHome}
            className="btn-secondary mt-4 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isEs ? 'Volver al inicio' : 'Back to home'}</span>
          </button>
        </div>
      </main>
      <FooterLegal lang={lang} />
    </div>
  );
}

interface StatusViewProps {
  lang: Lang;
  onGoHome: () => void;
}

export function StatusView({ lang, onGoHome }: StatusViewProps) {
  const isEs = lang === 'es';
  const supportEmail = SITE_CONFIG.legal.supportEmail;

  const checks = isEs
    ? [
        ['Web, Demo, Radar y PDFs (Cloudflare CDN)', 'Operativo'],
        ['Generación local de PDF, fotomontaje y audios', 'En el dispositivo (sin caídas)'],
        ['Verificación de licencias Gumroad', 'Activa + caché de respaldo 7 días'],
        [
          'Garantía de devolución 30 días',
          supportEmail ? `Activa vía ${supportEmail}` : 'Activa (30 días sin preguntas)',
        ],
      ]
    : [
        ['Web, Demo, Radar & PDFs (Cloudflare CDN)', 'Operational'],
        ['Local PDF, photo proof & custom audio', 'On-device (zero server downtime)'],
        ['Gumroad license verification', 'Active + 7-day offline resilience'],
        [
          '30-day refund guarantee',
          supportEmail ? `Active via ${supportEmail}` : 'Active (30-day no-questions)',
        ],
      ];

  return (
    <div className="relative z-10 flex min-h-screen flex-col justify-between">
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="card-velvet w-full max-w-lg rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6 text-mint-live" />
            <h1 className="font-display text-xl font-bold text-ivory">
              {isEs ? 'Estado del servicio — Dos Mañanas' : 'Service Status — Dos Mañanas'}
            </h1>
          </div>

          <div className="mt-5 space-y-2.5">
            {checks.map(([label, state]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 rounded-xl border border-gold-royal/20 bg-night-panel px-4 py-3 text-xs sm:text-sm"
              >
                <span className="text-ivory-muted">{label}</span>
                <span className="shrink-0 font-semibold text-mint-live">{state}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onGoHome}
            className="btn-secondary mt-6 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isEs ? 'Volver a Dos Mañanas' : 'Back to Dos Mañanas'}</span>
          </button>
        </div>
      </main>
      <FooterLegal lang={lang} />
    </div>
  );
}
