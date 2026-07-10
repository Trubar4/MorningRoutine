# Morgenroutine

Eine minimalistische Miracle-Morning-App (S.A.V.E.R.S.) als Progressive Web App — deutsch, privat, offline-fähig. Alle Daten bleiben ausschließlich im localStorage deines Geräts.

**Die sechs Schritte:** Stille · Affirmationen · Visualisierung · Exercises · Reading · Schreiben

## Funktionen

- **Dashboard** mit Tagesserie, Gesamtzahl der Routinen, Wochenstreifen und den sechs Schritten
- **Timer** je Schritt (Standarddauer in Minuten und Sekunden einstellbar), Pause, ±1 Minute, vorzeitiges Abschließen; Signal am Ende wahlweise leiser Zweiklang, Vibration (wo der Browser sie unterstützt) oder stumm
- **Geführter Flow** durch alle sechs Schritte oder Einzelstart je Schritt
- **Journal** im Schreiben-Schritt, **Affirmationen** speicherbar und im Affirmationen-Schritt eingeblendet
- **Monatskalender** zum Blättern: ausgelassene Tage sofort sichtbar, pro Tag Gesamtdauer und Dauer je Schritt
- **Einstellungen**: Dauer je Schritt, Signalart, Serienlogik (streng: alle 6 / locker: mind. 1), Serienbeginn und Gesamtzahl bisheriger Routinen manuell setzbar
- **Export/Import** aller Daten als JSON-Datei
- **PWA**: über Safari „Zum Home-Bildschirm" auf iPhone/iPad installierbar, läuft offline

## Entwicklung

```bash
npm install
npm run dev        # Entwicklungsserver
npm run build      # Produktions-Build nach dist/
npm run icons      # PWA-Icons neu erzeugen (scripts/icons.mjs)
```

Stack: Vite · React · Tailwind CSS 4 · vite-plugin-pwa

## Deployment

Jeder Push baut die App über GitHub Actions und veröffentlicht sie auf GitHub Pages:
**https://trubar4.github.io/MorningRoutine/**

Einmalig nötig: In den Repository-Einstellungen unter **Settings → Pages** die Source auf **GitHub Actions** stellen.

## Installation auf dem iPhone/iPad

1. Die Pages-URL in Safari öffnen
2. Teilen-Symbol → **„Zum Home-Bildschirm"**
3. Die App startet dann im Vollbild wie eine native App

> **Wichtig:** Da alle Daten nur lokal gespeichert sind, regelmäßig in den Einstellungen **„Daten exportieren"** nutzen. Beim Löschen der Safari-Website-Daten gehen die Einträge sonst verloren.
