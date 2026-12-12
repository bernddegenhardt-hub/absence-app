// Konfiguration der Steps. Für einen neuen Dialog oder ein neues Feld
// wird hier ein Eintrag ergänzt, ein neuer Step ist nicht nötig.

/** Seitenname in den Feature-Dateien → Pfad */
export const SEITEN: Record<string, string> = {
  Anmeldeseite: '/',
  Registrierungsseite: '/registrieren',
  Startseite: '/start',
};

/**
 * Gültige Eingaben je Seite, für "ich fülle das Formular mit gültigen Daten aus".
 * Schlüssel ist die sichtbare Beschriftung des Felds.
 * E-Mail-Felder werden beim Eintragen automatisch pro Szenario eindeutig gemacht.
 */
export const GUELTIGE_DATEN: Record<string, Record<string, string>> = {
  Registrierungsseite: {
    Vorname: 'Max',
    Nachname: 'Mustermann',
    'E-Mail-Adresse': 'max@example.de',
    'Mobile Telefonnummer': '0171 1234567',
    Straße: 'Musterstraße',
    'Hausnr.': '1',
    PLZ: '12345',
    Ort: 'Berlin',
    Passwort: 'Geheim123',
    'Passwort wiederholen': 'Geheim123',
  },
};

export const STANDARD_PASSWORT = 'Geheim123';
