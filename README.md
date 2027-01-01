# Dispensa

App personale per le scadenze di cibo e farmaci (compresi cerotti, garze, disinfettanti e termometro), per le scorte di casa (batterie, detersivi, carta igienica) e per la manutenzione (attrezzi, colle, feltrini): cosa scade prima, cosa è aperto, cosa è stato usato o buttato.

- **Nessun server:** i dati restano nel browser del dispositivo (con copia e ripristino da file).
- **Codici:** legge i codici a barre (nome da Open Food Facts) e il DataMatrix dei farmaci, che contiene anche la scadenza.
- **Ricette:** mostra i cibi in scadenza e propone ricette e altri utilizzi, da un ricettario interno che funziona offline.
- **Emoji:** ogni prodotto ha la sua, scelta dal nome; se il nome non è riconosciuto vale quella della categoria.
- **Freschi senza scadenza:** per frutta, verdura, pane, carne, pesce e avanzi propone una data in base al nome e al posto (frigo, freezer, dispensa). È una stima prudente, da accettare con un tocco, e resta segnata come tale; le fonti sono in `fresh.js`.
- **Aperto da quanto:** segnando un prodotto come aperto (oggi, ieri, qualche giorno fa) propone quanti giorni dura da aperto e la nuova data; se quella stampata arriva prima, vale quella stampata. Anche questa è una stima e si può correggere; le fonti sono in `opened.js`.
- **Riconosci e conta da una foto:** l'app propone il nome e segna i pezzi che riconosce; si correggono con un tocco. Se nella foto ci sono tipi diversi (arance e mandarini), si separano a mano e diventano prodotti distinti. Il riconoscimento avviene sul dispositivo (circa 36 MB, scaricati al primo uso): la foto non viene salvata né inviata.
- **Promemoria:** crea un file `.ics` con gli avvisi da aprire nel calendario del telefono.

## Provarla

```
python3 -m http.server 8000    # poi http://localhost:8000
node --test                    # prove della logica
```

Non c'è niente da installare o compilare. `logic.js` contiene le regole, `recipes.js` il ricettario e gli abbinamenti, `emoji.js` le emoji dei prodotti, `fresh.js` le durate dei freschi, `opened.js` quelle da aperto, `app.js` le schermate, `barcode.js` il lettore (ripreso da MAGPIE), `conta.js` il conteggio da foto.
A ogni pubblicazione aumenta `CACHE` in `sw.js`.

Il lettore usa [ZXing](vendor/zxing/LICENSE) quando il browser non ne ha uno proprio.

Il conteggio da foto usa il modello D-FINE-S addestrato su Objects365 e ONNX Runtime ([licenze](vendor/conta/LICENSE.md)).
