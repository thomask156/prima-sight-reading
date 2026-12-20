# Prima

Open **Prima.html** in a browser to practice piano sight reading offline. Choose a key, style, difficulty from 1 to 10, and piece length. Generate a score, toggle chord names, and adjust the playback tempo. The browser composes each piece locally.

## Reading the score

Starting at level 4, the treble staff can carry two independent voices. Hold the upper, stems-up melody for its full duration while playing the stems-down notes with the same hand. An inner-voice rest applies only to that voice. Playback and ABC export preserve both parts.

The title line shows the form. Try 12 or more bars for longer thematic returns and level 6 or higher for excursions to related keys. Dynamics and articulation shape each phrase. In lyrical passages, Ped. and * indicate pedal changes. The player approximates pedaling with bass sustain and keeps each bar at the selected tempo when adding rubato.

Anime pieces open with a short melody that returns over a rolling accompaniment. At higher levels the answering phrases introduce runs, arpeggios and syncopated leaps. Try eight bars or more to hear the return.

Saved pieces retain their generation settings and use the simplified notation.

## Development

Use Node.js 24. No package installation is needed.

- Run `node serve.cjs` and open http://127.0.0.1:5179/ to work with the source files.
- Run `node test.cjs` to check the generator and `node diversity.cjs` to measure variation.
- Run `node build.cjs` after editing the source to rebuild the standalone HTML file.

## Credits

Notation uses [abcjs](abcjs-license.md). The bundled fonts are [DM Sans](dm-sans-license.txt) and [Fraunces](fraunces-license.txt). Piano samples in `piano.js` come from the [Salamander Grand Piano](https://tonejs.github.io/audio/salamander/) by Alexander Holm, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
