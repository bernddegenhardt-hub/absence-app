// Fachliche Steps: Abkürzungen für häufige Abläufe und Dinge, die man über die
// Oberfläche nicht ausdrücken kann (Daten über die API anlegen, Cookies, Browser-Neustart).
// Die Bedienung läuft über dieselben Bausteine wie die allgemeinen Steps.
import { expect, type APIRequestContext } from '@playwright/test';
import { Given, When, Then } from './fixtures';
import { eintragen, klicken } from './bedienung';
import { GUELTIGE_DATEN, STANDARD_PASSWORT } from './testdaten';

function nutzerdaten(name: string, email: string, passwort = STANDARD_PASSWORT) {
  const [first_name, ...rest] = name.split(' ');
  return {
    first_name,
    last_name: rest.join(' '),
    email,
    password: passwort,
    mobile_phone: '0171 1234567',
    address: { street: 'Musterstraße', house_number: '1', postal_code: '12345', city: 'Berlin' },
  };
}

function emailAusName(name: string) {
  return `${name.toLowerCase().replace(/\s+/g, '.')}@example.de`;
}

async function kontoAnlegen(request: APIRequestContext, daten: ReturnType<typeof nutzerdaten>) {
  const res = await request.post('/api/register', { data: daten });
  expect(res.status(), await res.text()).toBe(201);
}

// ---------- Vorbedingungen über die API ----------

// Der `request`-Kontext ist vom Browser getrennt, der Browser ist danach also nicht angemeldet.
Given(
  'es gibt ein Konto für {string} mit {string} und Passwort {string}',
  async ({ request, szenario }, name: string, email: string, passwort: string) => {
    await kontoAnlegen(request, nutzerdaten(name, szenario.email(email), passwort));
  },
);

// Legt ein Konto an und meldet den Browser über die API an (Cookie landet im Browser).
Given('ich bin als {string} angemeldet', async ({ page, request, szenario }, name: string) => {
  const daten = nutzerdaten(name, szenario.email(emailAusName(name)));
  await kontoAnlegen(request, daten);
  const res = await page.request.post('/api/login', {
    data: { email: daten.email, password: daten.password },
  });
  expect(res.ok(), await res.text()).toBeTruthy();
});

// ---------- Abkürzungen über die Oberfläche ----------

When(
  'ich mich mit {string} und Passwort {string} anmelde',
  async ({ page, szenario }, email: string, passwort: string) => {
    await eintragen(page, szenario, 'E-Mail-Adresse', email);
    await eintragen(page, szenario, 'Passwort', passwort);
    await klicken(page, 'Anmelden');
  },
);

When(
  'ich mich {int}-mal mit {string} und einem falschen Passwort anmelde',
  async ({ page, szenario }, anzahl: number, email: string) => {
    for (let i = 0; i < anzahl; i++) {
      await eintragen(page, szenario, 'E-Mail-Adresse', email);
      await eintragen(page, szenario, 'Passwort', 'Falsch123');
      // Auf die Antwort warten, damit jeder Versuch wirklich beim Server ankommt und gezählt wird
      const [antwort] = await Promise.all([
        page.waitForResponse((r) => r.url().endsWith('/api/login')),
        klicken(page, 'Anmelden'),
      ]);
      expect(antwort.status(), `Fehlversuch ${i + 1}`).toBe(401);
    }
  },
);

When(
  'ich mich als {string} mit {string} registriere',
  async ({ page, szenario }, name: string, email: string) => {
    const [vorname, ...rest] = name.split(' ');
    const daten = {
      ...GUELTIGE_DATEN.Registrierungsseite,
      Vorname: vorname,
      Nachname: rest.join(' '),
      'E-Mail-Adresse': email,
    };
    for (const [beschriftung, wert] of Object.entries(daten)) await eintragen(page, szenario, beschriftung, wert);
    await klicken(page, 'Konto erstellen');
  },
);

// ---------- Browser und Sitzung ----------

// Ein Browser-Neustart verwirft alle Cookies ohne Ablaufdatum (Sitzungs-Cookies)
// und behält nur die mit Ablaufdatum.
When('ich den Browser schließe und wieder öffne', async ({ context }) => {
  const bleibende = (await context.cookies()).filter((c) => c.expires > 0);
  await context.clearCookies();
  await context.addCookies(bleibende);
});

Then('die Anmeldung ist {int} Tage gültig', async ({ context }, tage: number) => {
  const cookie = (await context.cookies()).find((c) => c.name === 'session');
  expect(cookie, 'Sitzungs-Cookie "session"').toBeDefined();
  const erwartet = Date.now() / 1000 + tage * 24 * 60 * 60;
  // 5 Minuten Spielraum für die Laufzeit des Tests
  expect(Math.abs(cookie!.expires - erwartet)).toBeLessThan(5 * 60);
});
