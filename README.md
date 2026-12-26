# Zwangerschap

Een zwangerschapsapp voor twee, als webapp voor op het beginscherm. Zonder account, server, advertenties of tracking.

- **Week**: hoe ver je bent, met informatie per week op het lintmeter en vergelijkingen op grootte
- **Afspraken**: controles en echo's, met vragenlijst en notities
- **Regelen**: checklist voor België (uitgangspunt Vlaanderen), plus eigen taken
- **Dagboek**: tekst en (buik)foto's
- **Klachten en gewicht** (via Meer): per dag, met alarmsignalen, grafiek en overzicht voor de raadpleging
- **Mag ik dit eten?** en **Kaartjes en doopsuiker** (via Meer)
- **Babynamen** (via Meer): los van elkaar kiezen, met een lijst van namen waar jullie allebei ja op zeiden
- **Geboorteplan** en **Ziekenhuiskoffer** (via Meer, Regelen en Weeën)
- **Weeën** (via Meer, vanaf week 36 ook bij Week): timer, en wanneer je moet bellen
- **Noodkaart** (via Meer) en **losse vragen**, die vanzelf bij de volgende afspraak komen
- **Medicatie en vitamines**, **De baby voelen** en **Klaar voor vertrek** (via Meer)
- **Boekje**: het dagboek als pdf (`js/book.js`), op de telefoon gemaakt
- **Herinneringen**: meldingen voor afspraken en taken, via de koppeling
- **Babyfase**: na de geboorte vervangen Vandaag (voeding, slaap, luiers, temperatuur) het tabblad Week; Groei staat dan bij Meer
- **Instellingen** (onderaan bij Meer): kleuren, datum, telefoonnummer, kopie maken of openen, alles wissen

## Gegevens

Alles staat in de browseropslag (IndexedDB) van het toestel. Wie telefoons koppelt, bewaart de gegevens ook in
Supabase, vooraf op de telefoon versleuteld (AES-GCM, sleutel uit de koppelcode). De server ziet wel wanneer en hoeveel
er wordt gewijzigd, maar niet wat. Zie `js/sync.js` en `supabase/koppeling.sql`. Een koppelcode hoort nooit in deze repository.

Voor herinneringen kent de server alleen de tijdstippen en het meldadres van elke telefoon (`supabase/meldingen.sql`,
`supabase/functions/melder`; `supabase/meldingen_eigen.sql` voor medicatie staat nog niet op de server). Het seintje is leeg; `sw.js` toont de tekst die de app zelf heeft klaargezet.

Een kopie is een gewoon, onversleuteld bestand.
**Zet nooit een kopie in deze repository**: die is openbaar.

De teksten zijn algemene informatie en niet door een zorgverlener nagekeken.

## Ontwikkelen

```
npm start   # http://localhost:8080
npm test
```

Er is geen bouwstap. Verhoog bij elke wijziging `VERSION` in `sw.js` en zet hetzelfde nummer met uitleg bovenaan in `js/changelog.js`. Teksten en taken staan in `js/data.js`.
Het lettertype Familjen Grotesk valt onder de licentie in `fonts/LICENSE`.
