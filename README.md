# Swipe4Work 2 – prototype (werkzoekende)

Klikbaar prototype van de nieuwe Swipe4Work-app, alleen de kant van de werkzoekende.
Alles is gesimuleerd: geen database, geen auth. Data staat in `localStorage` (reset via **Demo → Alles resetten**).

Gebaseerd op het concept "Swipe4Work2" (Notion) en de huisstijl van swipe4work.nl.

## Wat zit erin
- **Voor jou**: verticale feed (TikTok-stijl) met nieuwe, nog niet geziene vacatures die passen bij je zoekprofielen. Bewaren of direct solliciteren; doorscrollen = niet geïnteresseerd. Elke vacature toont via welk zoekprofiel hij er staat, met een link naar alle vacatures van dat profiel in Zoeken
- Cv uploaden en zoekprofielen laten voorstellen kan op verzoek (geen popup meer)
- **Zoeken** met zoekprofielen als tabs en filters, zonder je zoekprofiel aan te passen; opslaan als **zoekprofiel** met meldingen
- **Bewaard** (shortlist) en **vergelijken**
- **Solliciteren**: een popup vraagt alleen om een account (Google, LinkedIn of e-mail/telefoon + wachtwoord); daarna staat de sollicitatie direct onder Sollicitaties
- **Sollicitaties** met filter (alle, actie nodig, open, gesloten) en per sollicitatie fases als blokken: profiel op orde (%), vragen incl. motivatie,
  skills, verzonden, reactie werkgever, gesprek, besluit (afgewezen met reden of aangenomen). Actieve blokken staan open, afgeronde zijn ingeklapt.
  Pas als de eerste drie klaar zijn wordt de sollicitatie verzonden. Belletje met alles wat nog moet
- Een sollicitatie afbreken kan altijd, met een verplichte reden (andere redenen vóór en na verzenden)
- **Profiel** met volledig cv: werkervaring, opleidingen, skills, talen, cursussen; bewaren/sollicitaties sturen aan op een account
- **Scouting**-schakelaar en deel-knop (WhatsApp / Web Share)
- **Demo-menu** (rechtsboven): binnenkomst via Google of social ad, sollicitatie-fases doorlopen (interesse, gesprek, afwijzing, aangenomen), reset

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
