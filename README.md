# Prima

Open **Prima.html** in a browser to practice piano sight reading offline. Choose a key, style, difficulty from 1 to 10, and piece length. Generate a score, toggle chord names, and adjust the playback tempo. The browser composes each piece locally.

## Reading the score

Baroque studies use a steady pulse, clear releases and contrasting dynamics. Follow the top and bass lines separately, then play them together. From level 5, listen for the bass answering the upper voice. The final bar brings back fuller harmony.

New pieces mix genre-specific openings with freer variations. Classical pieces use broken chords and Alberti bass. Romantic pieces sweep through arpeggios in 12/8. Jazz introduces swung eighths from level 3, then turnarounds and offbeat thirds and sevenths. The score marks swing and writes even eighths. Modern pieces group eight pulses as 3+3+2. Anime pieces use octave bass patterns and can open with the J-pop Royal Road progression (IV–V–iii–vi) in longer exercises. Simpler levels use fewer notes.

Starting at level 4, the treble staff can carry two independent voices. Hold the upper, stems-up melody for its full duration while playing the stems-down notes with the same hand. An inner-voice rest applies only to that voice. Playback and ABC export preserve both parts.

The title line shows the form. Try 12 or more bars for longer thematic returns and level 6 or higher for excursions to related keys. Dynamics and articulation shape each phrase. In lyrical passages, Ped. and * indicate pedal changes. The player approximates pedaling with bass sustain and keeps each bar at the selected tempo when adding rubato.

Anime pieces open with a short melody that returns over a rolling accompaniment. Each bar stays on one simple chord. At higher levels the answering phrases introduce runs, arpeggios and syncopated leaps. Try eight bars or more to hear the return.

Saved pieces retain their generation settings and use the simplified notation.

## Edit from a phone

1. Sign in to GitHub in your phone browser. Open [settings.js](settings.js) to change the starting key, style, difficulty, length or tempo.
2. Tap the pencil icon to edit, then choose **Commit changes** and commit to `main`. For larger changes, edit [music.js](music.js) for composition, [app.js](app.js) for playback and controls, [index.html](index.html) for layout or [style.css](style.css) for styling.
3. In **Actions**, open **Publish Prima**. The site updates automatically after the build and tests pass. Refresh the site when the run is green. If a check fails, the previous release stays live.

The site and repository are public. Keep private information out of commits. Edit the source files above. Each deployment rebuilds the website and its downloadable `Prima.html` from source. The copy of `Prima.html` in Git updates only when a contributor runs the local build and commits it.

## Development

Use Node.js 24. No package installation is needed.

- Run `node serve.cjs` and open http://127.0.0.1:5179/ to work with the source files.
- Run `node test.cjs` to check the generator and `node diversity.cjs` to measure variation.
- Run `node build.cjs` after editing the source to rebuild the standalone HTML file.

## Credits

Notation uses [abcjs](abcjs-license.md). The bundled fonts are [DM Sans](dm-sans-license.txt) and [Fraunces](fraunces-license.txt). Piano samples in `piano.js` come from the [Salamander Grand Piano](https://tonejs.github.io/audio/salamander/) by Alexander Holm, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
