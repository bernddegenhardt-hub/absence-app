// Bausteine für alle Steps: Felder werden über ihre sichtbare Beschriftung gefunden,
// so wie ein Nutzer sie sieht. Es gibt keine Zuordnung Beschriftung → name-Attribut.
import { expect, type Page } from '@playwright/test';
import type { Szenario } from './fixtures';
import { SEITEN } from './testdaten';

export function pfad(seite: string) {
  const p = SEITEN[seite];
  if (p === undefined) throw new Error(`Unbekannte Seite "${seite}". Bekannt: ${Object.keys(SEITEN).join(', ')}`);
  return p;
}

export function seiteZuPfad(pathname: string) {
  const name = Object.keys(SEITEN).find((s) => SEITEN[s] === pathname);
  if (!name) throw new Error(`Keine Seite für den Pfad "${pathname}" in SEITEN`);
  return name;
}

/** Das sichtbare Eingabefeld (input, select, textarea) mit genau dieser Beschriftung. */
export function feld(page: Page, beschriftung: string) {
  return page.getByLabel(beschriftung, { exact: true }).filter({ visible: true });
}

/** Trägt einen Wert ein; Auswahlfelder werden über den angezeigten Text gewählt, "" leert das Feld. */
export async function eintragen(page: Page, szenario: Szenario, beschriftung: string, wert: string) {
  const el = feld(page, beschriftung);
  await expect(el, `Feld "${beschriftung}"`).toHaveCount(1);
  const art = await el.evaluate((e) => (e instanceof HTMLSelectElement ? 'select' : (e as HTMLInputElement).type));
  if (art === 'select') {
    await el.selectOption(wert === '' ? '' : { label: wert });
  } else {
    await el.fill(art === 'email' ? szenario.email(wert) : wert);
  }
}

/** Klickt eine Schaltfläche, einen Link oder eine Option (Radio-Button) mit genau diesem Text. */
export async function klicken(page: Page, text: string) {
  const ziel = page
    .getByRole('button', { name: text, exact: true })
    .or(page.getByRole('link', { name: text, exact: true }))
    .or(page.getByRole('radio', { name: text, exact: true }))
    .filter({ visible: true });
  await expect(ziel, `Schaltfläche, Link oder Option "${text}"`).toHaveCount(1);
  if (await ziel.evaluate((e) => (e as HTMLInputElement).type === 'radio')) {
    await ziel.check();
  } else {
    await ziel.click();
  }
}

export async function feldfehlerPruefen(page: Page, beschriftung: string, fehler: string) {
  const el = feld(page, beschriftung);
  await expect(el, `Feld "${beschriftung}"`).toHaveAttribute('aria-invalid', 'true');
  await expect(el, `Feld "${beschriftung}"`).toHaveAccessibleErrorMessage(fehler);
}

export async function keinFeldfehler(page: Page, beschriftung: string) {
  await expect(feld(page, beschriftung), `Feld "${beschriftung}"`).not.toHaveAttribute('aria-invalid', 'true');
}

/**
 * Die Meldung des Formulars (Element mit role="alert").
 * Kein Sichtbarkeits-Filter: eine leere Meldung hat keine Höhe und gälte sonst als unsichtbar.
 * Ausgeblendete Formulare (hidden) schließt getByRole ohnehin aus.
 */
export function meldung(page: Page) {
  return page.getByRole('alert');
}

/** Wert zu einer Beschriftung in einer Beschreibungsliste (<dt>/<dd>), z. B. im Profil. */
export function eintrag(page: Page, beschriftung: string) {
  return page.locator('dt').filter({ hasText: new RegExp(`^\\s*${escapeRegExp(beschriftung)}\\s*$`) });
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
