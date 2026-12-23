# Zwangerschap

Een zwangerschapsapp voor twee, als webapp voor op het beginscherm. Zonder account, server, advertenties of tracking.

- **Week**: hoe ver je bent, met informatie per week op het lintmeter
- **Afspraken**: controles en echo's, met vragenlijst en notities
- **Regelen**: checklist voor Nederland, plus eigen taken
- **Dagboek**: tekst en (buik)foto's
- **Weeën**: timer, en wanneer je moet bellen
- **Instellingen**: datum, telefoonnummer, kopie maken of openen, alles wissen

## Gegevens

Alles staat in de browseropslag (IndexedDB) van het toestel. Een kopie is een gewoon, onversleuteld bestand.
**Zet nooit een kopie in deze repository**: die is openbaar.

De teksten zijn algemene informatie en niet door een zorgverlener nagekeken.

## Ontwikkelen

```
npm start   # http://localhost:8080
npm test
```

Er is geen bouwstap. Verhoog bij elke wijziging `VERSION` in `sw.js` en zet hetzelfde nummer met uitleg bovenaan in `js/changelog.js`. Teksten en taken staan in `js/data.js`.
Het lettertype Familjen Grotesk valt onder de licentie in `fonts/LICENSE`.
