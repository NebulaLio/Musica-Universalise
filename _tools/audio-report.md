# Audio scout — coverage report

**Run:** 2026-11-28 · **Verifier:** Node 24 (`_tools/verify.js`) · **Deliverable:** `audio/manifest.json`

## Result: 15 / 63 tracks have a verified, legally free, direct audio URL

| Universe | Verified | Total | Share |
|---|---:|---:|---:|
| I — art music (`app.js` → `ERAS`) | 12 | 21 | 57% |
| II — popular music (`pop.js` → `GENRES`) | 1 | 21 | 5% |
| III — music media (`media.js` → `MEDIA`) | 2 | 21 | 10% |
| **All** | **15** | **63** | **24%** |

Sources of the 15 recordings: **12 Wikimedia Commons**, **3 Internet Archive**.
Every URL was fetched in this run; each returned `200/206`, an audio content type
(`audio/mpeg` / `application/ogg`), `OggS` / `ID3` file magic, and a size between
100 KB and 8 MB. `archive.org/download/...` URLs redirect to an `ia*.us.archive.org`
node and serve `audio/mpeg` (verified after redirect).

## Per-planet coverage

| Universe | Planet id | Filled | Recordings used |
|---|---|---:|---|
| art | `medieval` | 1/3 | Puer natus est nobis (Commons) |
| art | `renaissance` | 3/3 | Missa Pange lingua; Il bianco e dolce cigno; Belle qui tiens ma vie |
| art | `baroque` | 3/3 | L'Orfeo Toccata; Four Seasons "Spring"; Fugue BWV 846 |
| art | `classical` | 1/3 | Haydn Symphony No. 94, II. Andante |
| art | `romantic` | 3/3 | Erlkönig; Les Préludes; Tristan Liebestod |
| art | `modern` | 1/3 | Prélude à l'après-midi d'un faune |
| art | `contemporary` | 0/3 | — |
| pop | `blues` | 0/3 | — |
| pop | `jazz` | 1/3 | West End Blues (1928) |
| pop | `rock` | 0/3 | — |
| pop | `soul` | 0/3 | — |
| pop | `hiphop` | 0/3 | — |
| pop | `electronic` | 0/3 | — |
| pop | `pop` | 0/3 | — |
| media | `vinyl` | 1/3 | St. Louis Blues (Bessie Smith, 1925) |
| media | `radio` | 0/3 | — |
| media | `cassette` | 0/3 | — |
| media | `tv` | 0/3 | — |
| media | `film` | 1/3 | Singin' in the Rain (CC BY 4.0 vocal cover) |
| media | `game` | 0/3 | — |
| media | `internet` | 0/3 | — |

Nine of the 21 planets now have at least one playable track; six art planets plus
`jazz`, `vinyl` and `film`.

## Failures and why

### Art music

- **Viderunt omnes (Léonin)** — no free recording on Commons. Search hit only
  images, MIDI and a spoken-word file; the Internet Archive organum uploads carry
  no licence and appear to be unlicensed dubs of commercial records.
- **Sederunt principes (Pérotin)** — the only Commons audio files are explicitly
  synthesised ("midi version by Tetraktys"; a 25-second counterpoint example by
  Andiport). Rejected as not a human performance.
- **Rondo alla turca (Mozart)** — Commons only has MIDI-derived renderings
  (`Rondo Alla Turka.ogg` states "this is synthesized music, not a live recording")
  and Bernd Krueger's piano-midi.de renders, which are also synthesised.
- **String Quartet Op. 18 No. 4 (Beethoven)** — Commons only has Op. 18 No. 6.
  Internet Archive has an Artemis Quartet upload but no licence (plain
  `opensource_audio` community item), so it is not a clear free source.
- **The Rite of Spring (Stravinsky)** — the Commons file
  `Ostrowski The-Rite-of-Springs.ogg` (CC BY-SA 3.0) is currently nominated for
  deletion because Stravinsky's works are still copyrighted in Russia/France;
  excluded to avoid a link that will disappear. The CC0 `Sacre du Printemps.ogg`
  is a 28-second spoken introduction, not a performance.
- **Suite for Piano, Op. 25 (Schoenberg)** — no free recording found (work still
  in copyright in most jurisdictions).
- **Music for 18 Musicians (Reich)**, **Music for Airports (Eno)**,
  **Merry Christmas, Mr. Lawrence (Sakamoto)** — all in copyright; no CC/PD
  performance exists on Commons or in the Internet Archive open collections.

### Popular music / media

- **Post-1929 commercial recordings** are still under US copyright, so almost the
  whole pop and media list has no legal free recording: Cross Road Blues (1936),
  Hoochie Coochie Man (1954), The Thrill Is Gone (1969), Ko-Ko (1945), So What
  (1959), the rock/soul/hip-hop/electronic/pop tracks, and the radio, cassette,
  TV, game and internet tracks. Commons holds only cover versions or
  unlicensed community uploads for these; none were used.
- **Public-domain wins** were limited to recordings first published before 1929:
  West End Blues (1928, Louis Armstrong's Hot Five) and St. Louis Blues (1925,
  Bessie Smith). Both verified on Internet Archive / Commons.
- **Singin' in the Rain** is a 2025 CC BY 4.0 a cappella performance of the 1929
  song (the composition entered the US public domain in 2025) — a genuine free
  performance, so it was used instead of the 1952 film recording.

## Known limitations of the used files (documented in `audio/CREDITS.md`)

- **Les Préludes** — the 1928 Victor 78 transfer is the *final side only*
  (an excerpt of the symphonic poem), not the complete work.
- **Tristan: Prelude & Liebestod** — 1915 National Jukebox recording of the
  *Liebestod* (Gadski), not the complete prelude + liebestod. The complete
  Commons "Vorspiel" is 13.85 MB, over the 8 MB budget, so the shorter PD
  excerpt was preferred.
- **Prélude à l'après-midi d'un faune** — 1930 Columbia recording, part 1 of 2
  (roughly the first half; the second side exists on Commons but a track holds
  a single URL).
- **Missa Pange lingua** — Kyrie II only, served as a Commons-transcoded MP3 of
  the uploaded WAV (798 KB rather than the 5.97 MB original).
- **Puer natus est nobis** — Commons PD-self recording by user Membeth; it is
  the only free chant recording of this introit found and is labelled as a
  Gregorian chant performance, but it is a contributor recording rather than a
  documented schola release.

## Method / reproducibility

1. Extracted the 63 tracks and planet ids from `app.js` (`ERAS`), `pop.js`
   (`GENRES`) and `media.js` (`MEDIA`).
2. Discovered files through the Commons API (category enumeration + CirrusSearch
   `filetype:audio`) and the Internet Archive advanced-search API; inspected
   file pages / wikitext and `extmetadata` for performer and licence, rejecting
   MIDI/synthesised renders and unlicensed community uploads.
3. `_tools/picks.json` → `_tools/verify.js` fetched each URL (HEAD + ranged GET,
   magic-byte check) and wrote `_tools/verified.json`. All 15 entries are
   `ok: true`. `_tools/build-manifest.js` then generated `audio/manifest.json`
   and `audio/CREDITS.md` directly from the verified byte counts.
4. No audio was downloaded into the repository; only URLs and metadata are used.
