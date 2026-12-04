# Count the Bugs!

A counting 1 to 10 game for the classroom iPad (it also fits phones, laptops and the TV). Touch each bug to count it,
then say how many. Level 3: catch just the right number of bugs and touch Done.

**Play:** https://alexstavrev-ctrl.github.io/count-the-bugs-game/

- Level 1: count to 5, numbers with dots. Level 2: count to 10, numbers only. Level 3: catch the bugs.
- Round 1 of every level is "Do it together". A star only for a right first pick; the bug party only for 4 of 5.
- Teacher buttons (Easier, Skip, Sound, Back) work with a press-and-hold. Scores stay on the device (Scores, Save as CSV).
- Level 1: after every problem counted and answered right, the bugs glow and bounce like rubber balls (`js/dance.js`).
- Nothing flashes. Everything is read aloud except the answer number cards (the question "How many?" is spoken once).

Design and research: [docs/DESIGN.md](docs/DESIGN.md). No student names or data are in this repository.

## Before every publish
```
node tests/level1.js                      # ALL PASSED (the Level 1 counting core, the row of numbers, the dance)
node tests/robot.js                       # ALL PASSED (right, wrong, palm/double touch, mashing never wins)
node tests/shots.js OUTDIR                # six screen sizes, no errors, no scrolling
python3 tools/ff_engine.py check ../fun-friday-game/index.html          # PASS: the Fun Friday engine is an exact copy
python3 ../classroom-assets/tools/assets.py check --site . --baseline-git origin/gh-pages   # PASS
git push origin main && git push origin main:gh-pages
```
Tests need a local server: `python3 -m http.server 8811`. Handy addresses: `?level=2&round=3`, `?screen=pick`, `?seed=4`.

## Voice
Every line is a recorded clip (Kokoro af_bella, the classroom apps' voice), checked by two speech recognizers.
Change a line in `js/lines.js`, then `node tools/voice_lines.mjs`, `tools/voice_build.py ...` (see its header) and
`node tools/voice_lines.mjs --js`.
