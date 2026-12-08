import type { EntityId, Lang } from '../types/studio';

/**
 * Fechas de la campaña Navidad + Reyes para las marcas de tiempo decorativas
 * (sello "REC" del fotomontaje). Se calculan a partir de la fecha actual para que
 * el sello nunca quede desfasado respecto a la temporada en curso:
 *
 *  - Reyes: el 6 de enero más próximo por delante (el de este año si aún no ha pasado).
 *  - Navidad: el 25 de diciembre de la temporada en curso (el del año pasado si ya
 *    estamos entre el 1 de enero y el 6 de enero).
 */
export interface CampaignDates {
  christmas: Date;
  epiphany: Date;
}

const endOfDay = (year: number, monthIndex: number, day: number): Date =>
  new Date(year, monthIndex, day, 23, 59, 59);

export function getCampaignDates(now: Date = new Date()): CampaignDates {
  const year = now.getFullYear();
  const epiphanyThisYear = endOfDay(year, 0, 6);
  if (now <= epiphanyThisYear) {
    // Del 1 al 6 de enero: los Reyes de este año son los próximos; la Navidad fue la del año anterior.
    return { christmas: endOfDay(year - 1, 11, 25), epiphany: epiphanyThisYear };
  }
  // Del 7 de enero al 31 de diciembre: Navidad de este año y Reyes del año que viene.
  return { christmas: endOfDay(year, 11, 25), epiphany: endOfDay(year + 1, 0, 6) };
}

const MONTH_ABBR: Record<Lang, string[]> = {
  es: ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'],
  en: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
};

/**
 * Sello horario nocturno del fotomontaje, p. ej. "06 ENE 2027 · 02:41:19".
 * La hora es fija (momento decorativo de la "visita"); la fecha depende de la campaña.
 */
export function formatCampaignNightStamp(
  visitor: EntityId,
  lang: Lang,
  now: Date = new Date(),
): string {
  const dates = getCampaignDates(now);
  const effectiveVisitor: EntityId = lang === 'en' ? 'santa' : visitor;
  const date = effectiveVisitor === 'reyes' ? dates.epiphany : dates.christmas;
  const time = effectiveVisitor === 'reyes' ? '02:41:19' : '02:18:44';
  const day = String(date.getDate()).padStart(2, '0');
  return `${day} ${MONTH_ABBR[lang][date.getMonth()]} ${date.getFullYear()} · ${time}`;
}
