# Deutschbek card metadata — v292

The six JSON packs use stable case-folded keys `[German, Uzbek]`, scoped to level. Existing vocabulary, lesson/test results, Asaka decks and account storage identifiers are not rewritten. The optional corrected German headword is a display-layer correction, not a change of the test key.

Record layout: type, grammatical form, German sentence, Uzbek sentence, provenance, optional corrected German headword, optional corrected Uzbek gloss.

- `curated`: existing translated example or newly written example.
- `course`: matched existing course example with Uzbek translation.
- `pattern`: original bilingual sentence constructed with a level-specific grammar pattern. These are not individually reviewed by a native-speaking editor.
- `study`: educational example about learning the term, distinguished visually from a contextual usage example; especially for source fragments/ambiguous expressions that still need editorial review.
- Exact duplicates within the same level/translation are consolidated in metadata only. Lesson order and progress remain unchanged.

## Morphology sources and license

Noun morphology was checked against [gambolputty/german-nouns](https://github.com/gambolputty/german-nouns), derived from [German Wiktionary](https://de.wiktionary.org/). Relevant extracts and transformations in the grammatical-form fields are attributed to the contributors and made available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The upstream license is provided as `NOUNS-LICENSE.txt`. The noun data was filtered to course entries; compound and plural forms were derived, and targeted corrections made.

Verb morphology: [viorelsfetea/german-verbs-database](https://github.com/viorelsfetea/german-verbs-database), compiled from Wiktionary including factual preterite/participle/auxiliary forms. Original Wiktionary contributors are credited under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). No raw verb database is redistributed.

Targeted individual checks included [Aufgabegepäck](https://www.duden.de/rechtschreibung/Aufgabegepaeck), [Satrapie](https://www.duden.de/rechtschreibung/Satrapie), [Stupa](https://www.duden.de/suchen/dudenonline/stupa), [Emplastrifikation](https://de.wikipedia.org/wiki/Emplastrifikation). Examples are independently constructed, and existing course content is retained; no Duden definitions/example sentences copied.

`coverage.json` reports the static bundled corpus by level as of release 291. Future remotely added lessons may use the existing course example until their metadata is prepared. The German phrase/word and Uzbek meaning always remain on separate sides. Audio uses the existing German device TTS / existing word audio, not a new set of recorded MP3s.
