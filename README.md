# MTG deck builder

Static browser app (jQuery, jQuery UI, Chart.js, select2). No build step: open `index.html`.
Each file in `js/` is an IIFE that attaches functions to the shared `window.MTG` object, so
load order in `index.html` matters only for code that runs at load time (the `MTG` object
itself, and `main.js`).

## Script load order and responsibilities

| File | Responsibility |
| --- | --- |
| `data/master-data.js` | Oracle card data and search index (globals `masterData`, `masterDataSearchIndex`) |
| `js/core.js` | Creates `window.MTG` with state and `MTG.init`. Must load first |
| `js/utils.js` | Generic helpers (`countOccurrences`) |
| `js/counter.js` | Counter classes and mana/treasure counters |
| `js/data.js` | Import, load, save and validation of card data and files |
| `js/cards.js` | Card data access, classification (`getCardTypeIncludingLandFaces`, `isLandType`), sorting (`compareByName`), images, preview |
| `js/deck.js` | Card tree, comparison view, deck contents and counters |
| `js/meta.js` | Meta categories (strategy, ramp, ...) view and mutations |
| `js/stats.js` | Deck statistics and charts |
| `js/play.js` | Play view entry point, turn label, play reset |
| `js/zones.js` | Play zones (hand, graveyard, exile, tokens, command zone): creation, movement, refresh |
| `js/library.js` | Library view and actions (shuffle, draw, discard) |
| `js/battlefield.js` | Battlefield grid and its cards |
| `js/ui.js` | Layout, view switching, oracle search |
| `js/ui-dialogs.js` | jQuery UI dialog setup |
| `js/ui-controls.js` | Event bindings: menus, files, play controls, card interactions |
| `js/main.js` | Document-ready bootstrap. Must load last |

## Conventions

- Files are organised in `// Section` blocks: constants, helpers, then create, compute, render, mutate, refresh, reset.
- Refer to the shared namespace as `MTG`, never `this`. Use `this` only for the DOM element inside jQuery handlers and inside the `Counter` classes.
- "Mana cost" is the term for a card's converted mana value (`card.cmc` is the Scryfall field name).
- Card classification and shared helpers belong in `cards.js`; do not duplicate Land/BasicLand checks, use `isLandType`.
