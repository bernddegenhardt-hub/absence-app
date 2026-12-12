// Allgemeine Bedien-Steps: gelten für jeden Dialog.
// Felder, Schaltflächen und Links werden über ihre sichtbare Beschriftung gefunden.
// Neue Felder oder Dialoge brauchen hier keinen neuen Step.
// Fachliche Abkürzungen (Konto anlegen, anmelden …) stehen in fachlich.ts.
import { expect } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { Given, Then } from './fixtures';
import {
  eintrag,
  eintragen,
  feld,
  feldfehlerPruefen,
  keinFeldfehler,
  klicken,
  meldung,
  pfad,
  seiteZuPfad,
} from './bedienung';
import { GUELTIGE_DATEN } from './testdaten';

/**
 * Registriert denselben Step für mehrere Satzstellungen, z. B.
 * "Dann bin ich auf …" und "Und ich bin auf …".
 * playwright-bdd unterscheidet beim Zuordnen nicht zwischen Given/When/Then.
 */
type StepFn = Extract<Parameters<typeof Given>[1], (...args: any[]) => unknown>;
function satzstellungen(muster: string[], fn: StepFn) {
  for (const m of muster) Given(m, fn);
}

// ---------- Navigation ----------

satzstellungen(['ich öffne die {word}', 'ich die {word} öffne'], async ({ page }, seite: string) => {
  await page.goto(pfad(seite));
});

satzstellungen(['bin ich auf der {word}', 'ich bin auf der {word}'], async ({ page }, seite: string) => {
  const erwartet = pfad(seite);
  await expect(page).toHaveURL((url) => url.pathname === erwartet);
});

// ---------- Eingaben ----------

satzstellungen(
  ['ich bei {string} {string} eintrage', 'ich trage bei {string} {string} ein'],
  async ({ page, szenario }, beschriftung: string, wert: string) => {
    await eintragen(page, szenario, beschriftung, wert);
  },
);

// Tabelle "| Feld | Wert |", wird in Zeilenfolge abgearbeitet. Leere Zellen leeren das Feld.
satzstellungen(
  ['ich folgende Werte eintrage:', 'ich trage folgende Werte ein:'],
  async ({ page, szenario }, tabelle: DataTable) => {
    for (const [beschriftung, wert] of tabelle.raw()) await eintragen(page, szenario, beschriftung, wert);
  },
);

// Nimmt die Werte für die aktuelle Seite aus GUELTIGE_DATEN (testdaten.ts).
satzstellungen(
  ['ich fülle das Formular mit gültigen Daten aus', 'ich das Formular mit gültigen Daten ausfülle'],
  async ({ page, szenario }) => {
    const seite = seiteZuPfad(new URL(page.url()).pathname);
    const daten = GUELTIGE_DATEN[seite];
    if (!daten) throw new Error(`Keine gültigen Daten für "${seite}" in testdaten.ts`);
    for (const [beschriftung, wert] of Object.entries(daten)) await eintragen(page, szenario, beschriftung, wert);
  },
);

satzstellungen(['ich {string} ankreuze', 'ich kreuze {string} an'], async ({ page }, beschriftung: string) => {
  await page.getByLabel(beschriftung, { exact: true }).check();
});

satzstellungen(['ich auf {string} klicke', 'ich klicke auf {string}'], async ({ page }, text: string) => {
  await klicken(page, text);
});

// ---------- Erwartungen: Seite ----------

Then('sehe ich den Titel {string}', async ({ page }, titel: string) => {
  await expect(page).toHaveTitle(titel);
});

satzstellungen(['sehe ich den Text {string}', 'ich sehe den Text {string}'], async ({ page }, text: string) => {
  await expect(page.getByText(text, { exact: true }).filter({ visible: true })).toBeVisible();
});

satzstellungen(['sehe ich die Meldung {string}', 'ich sehe die Meldung {string}'], async ({ page }, text: string) => {
  await expect(meldung(page)).toHaveText(text);
});

satzstellungen(['sehe ich keine Meldung', 'ich sehe keine Meldung'], async ({ page }) => {
  await expect(meldung(page)).toBeEmpty();
});

// ---------- Erwartungen: Felder ----------

satzstellungen(
  ['steht beim Feld {string} der Fehler {string}', 'beim Feld {string} steht der Fehler {string}'],
  async ({ page }, beschriftung: string, fehler: string) => {
    await feldfehlerPruefen(page, beschriftung, fehler);
  },
);

// Tabelle mit einer Beschriftung pro Zeile
satzstellungen(
  ['steht bei diesen Feldern der Fehler {string}:', 'bei diesen Feldern steht der Fehler {string}:'],
  async ({ page }, fehler: string, felder: DataTable) => {
    for (const [beschriftung] of felder.raw()) await feldfehlerPruefen(page, beschriftung, fehler);
  },
);

satzstellungen(
  ['steht beim Feld {string} kein Fehler', 'beim Feld {string} steht kein Fehler'],
  async ({ page }, beschriftung: string) => {
    await keinFeldfehler(page, beschriftung);
  },
);

satzstellungen(
  ['steht im Feld {string} {string}', 'im Feld {string} steht {string}'],
  async ({ page }, beschriftung: string, wert: string) => {
    await expect(feld(page, beschriftung)).toHaveValue(wert);
  },
);

satzstellungen(['ist das Feld {string} leer', 'das Feld {string} ist leer'], async ({ page }, beschriftung: string) => {
  await expect(feld(page, beschriftung)).toHaveValue('');
});

// ---------- Erwartungen: angezeigte Daten (Beschreibungslisten wie das Profil) ----------

satzstellungen(
  ['steht bei {string} {string}', 'bei {string} steht {string}'],
  async ({ page }, beschriftung: string, wert: string) => {
    await expect(eintrag(page, beschriftung).locator('+ dd')).toHaveText(wert);
  },
);

satzstellungen(['gibt es keinen Eintrag {string}', 'es gibt keinen Eintrag {string}'], async ({ page }, beschriftung: string) => {
  // Erst warten, bis die Liste geladen ist, sonst wäre "fehlt" immer wahr
  await expect(page.locator('dt').first()).toBeVisible();
  await expect(eintrag(page, beschriftung)).toHaveCount(0);
});
