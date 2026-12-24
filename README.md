# Riftcards

[Open the tracker](https://toasterdoodle.github.io/riftbound-card-tracker/)

Track Riftbound cards across decks and check imported lists against available copies. Collections stay in browser storage. Use Settings to export or restore a backup.

Run locally with `npm start` (requires Python 3), then open http://127.0.0.1:5173. Run tests with `node --test decklist.test.mjs`.

Unofficial fan project. Card data from Riftcodex. Card artwork © Riot Games.

Radiance, Bird and Buff are sourced from the [October 2026 Riftbound card gallery snapshot](https://github.com/Dystorted888/riftbound-card-data). The catalog uses gallery IDs for these printings and retains existing IDs for compatibility with saved collections.

Use **Decks → New deck** or **Add cards** inside a deck to plan with the full catalog. **Missing cards** shows the total copies requested across all decks minus copies owned, calculated separately for each printing. Switch to list view for deck quantities. Select a card to update ownership.

Deck imports use available printings first and put any remaining demand on the default printing. For older imports that saved only available copies, open **Check list → Add remaining** to include the rest of the original list.
