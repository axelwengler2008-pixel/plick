# Nordhavn

Rollspel med spelkort för ett påhittat land. Statisk webbapp utan server eller konton.

1. **Spelledaren** öppnar `#ledare`, väljer antal spelare och delar varje korts QR-kod och spelkod.
2. **Spelarna** skannar, skriver spelkoden och får sitt kort och sin hemliga roll.
3. **Gränsvakten** skannar vaktregistret och kontrollerar sedan spelarnas kort.

Statusändringar når vakten först när registret delas på nytt. Koderna är till för spelet och ger inget riktigt skydd.

Kör lokalt: `python3 -m http.server 8000`. Testa: `node --test`.
Kameran på telefoner kräver https, till exempel GitHub Pages från repots rot.

`vendor/` innehåller qrcode-generator 2.0.4 (MIT) och jsQR 1.4.0 (Apache-2.0).
