# Swipe4Work 2 – prototype (werkzoekende)

Klikbaar prototype van de nieuwe Swipe4Work-app, alleen de kant van de werkzoekende.
Alles is gesimuleerd: geen database, geen auth. Data staat in `localStorage` (reset via **Demo → Alles resetten**).

Gebaseerd op het concept "Swipe4Work2" (Notion) en de huisstijl van swipe4work.nl.

## Wat zit erin
- **Onboarding** zonder account: cv uploaden (gesimuleerd) of 2 vragen (functie, regio + afstand)
- **Feed** met scrollende vacatures; swipe naar rechts = bewaren
- **Zoeken** met filters, zonder je zoekprofiel aan te passen; opslaan als **zoekprofiel** met meldingen
- **Bewaard** (shortlist) en **vergelijken**
- **Solliciteren** met profiel pas op het laatste moment
- **Berichten** in plaats van chat: per sollicitatie een thread met echte berichten. Screeningsvragen en
  ontbrekende skills worden automatisch uitgevraagd *voordat* de werkgever kijkt; daarna een uitnodiging voor een gesprek
- **Scouting**-schakelaar en deel-knop (WhatsApp / Web Share)
- **Demo-menu** (rechtsboven): binnenkomst via Google of social ad, berichten vooruitspoelen, reset

## Draaien
```bash
npm install
npm run dev
```

## Deploy
Push naar `main`; de workflow in `.github/workflows/deploy.yml` bouwt en publiceert naar GitHub Pages.
Zet in de repo-instellingen **Settings → Pages → Source** op **GitHub Actions**.
De build gebruikt een relatieve `base` en hash-routing, dus werkt onder `/s4w2-proto/` zonder extra config.

## Stack
Vite · React · TypeScript. Bewust zonder extra libraries (eigen hash-router en store).
