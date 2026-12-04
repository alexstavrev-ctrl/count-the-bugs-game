# Count the Bugs! Design and the research behind it

A counting 1 to 10 game for a classroom. Built 12/01/2026 with the same staged steps as the classroom worksheets:
**profile, profile check, match, design, design check, build, review, gate**. The teacher keeps the profile and its
sources privately; this public page keeps only the design rules that came out of it.

## 1. Design rules

| Rule | What it means for the game |
|---|---|
| Teach the counting chain itself | One touch = one number, and the last number says how many |
| 6 and 9 can be mixed up | 6 and 9 are always underlined; Level 2 puts them side by side sometimes |
| Every answer is one touch | No typing and no speaking; plain taps only, never a press-and-hold for the student |
| Three answer cards at the most | Never more than 3 answer cards, spaced far apart |
| Big, still targets | A whole frame cell per bug, nothing moves away from the finger, no timers |
| Everything is read aloud | A recorded voice reads every question, count and praise; the answer number cards are never read aloud |
| Short, predictable sittings with a warm-up | 6 rounds, stars on a strip show what is left, round 1 is "Do it together" |
| Music and cartoons motivate | Each counted bug rings one note higher (counting makes a little tune); cute cartoon bugs; a bug dance at the end |
| Nothing flashes or blinks | See the motion rule below |
| Landscape only | The game is laid out for an iPad lying on its side |

## 2. Level 1 counting core (revision of 12/02/2026)
Level 1 now teaches and measures one-to-one counting and "how many" (the last number said tells how many) with sets
of 1 to 3 bugs first, then up to 5. The game says each number as a bug is touched.

- **Set sizes in two bands.** Band A (sets of 1 to 3): "Do it together" with 2 bugs, then 5 scored problems with 1, 2
  or 3 bugs (each size at least once, never the same size twice in a row). Band B (up to 5): "Do it together" with 4
  bugs, then 5 scored problems with 1 to 5 bugs, at least 3 of them with 4 or 5 bugs, never the same size twice in a
  row. Band B opens only after the mark is met 3 sittings in a row in band A.
- **A problem is right** only when the count and the how-many pick are both right: every bug touched once and none
  twice, and the first card picked is the right number before the right card glowed, with no Easier and no Skip.
  A "Touch a bug." reminder after a 7 s stop does not make the problem wrong; it is recorded and shown on Scores.
- **A sitting** is the "Do it together" round plus the 5 scored problems; a sitting left early does not count and does
  not break a run. It meets the mark at 4 or 5 of 5 right. Three sittings in a row at the mark in band A move play to
  band B from the next sitting; three in a row in band B record "mastered up to 5" with the date (play stays in band B).
- **Right and wrong signs.** A new bug: hop, the next number over it, the number said, a note one step higher. A touch
  on a bug already counted: the bug wiggles, the soft "uh-oh", "You counted that one." (at most once in 3 s), and it
  is recorded; a second touch on the same bug within 0.25 s is the same touch (a double tap) and is ignored. Only a
  whole right problem earns the jingle and the star; a right pick that is not a whole right problem ends with one
  bell note and no star. The bug party comes at 4 or 5 stars of 5.
- **Records** (on the device only): every touch on a bug (place, new or repeat, seconds), and per problem the band,
  set size, repeat touches, "Touch a bug." reminders, count right, first pick right, problem right, and whether the
  touch after each repeat went to a new bug. The Scores page shows the band, the run, the dates band B opened and
  mastery was reached, and these fields; "Save as CSV" carries them with the touch log.
- **Background:** the approved lawn with the lighter play patch (classroom-assets `scene.count-the-bugs-lawn`).
- **Review hook:** `index.html#screen=S1` to `#screen=S11` opens each screen in its starting state for captures
  (S3 to S10 are Level 1; add `&band=B` to see band B). These views save nothing.

### Level 1: moving bugs and the bug party
- **Moving bugs.** In Level 1 the bugs wander calmly around the play patch (about 3 to 5 percent of the screen width a
  second, a tilt of at most 6 degrees), drawn above the bars, buttons and the frame, keeping one bug width apart and off
  the heading's words (`js/field.js`). Teacher's request (Dec 3): they stay near the middle of the screen and may fly
  over the frame; about 7 in 10 start inside an oval reaching a third of the screen out from the centre, drawn from a
  soft, slightly irregular density that changes a little each round, and a gentle pull keeps them mostly there (with 5 bugs
  about 70 percent of the time, about half of them at the start). In about 4 rounds in 10 one bug starts almost dead
  centre. Bugs are never closer than 2 bug lengths, centre to centre (the teacher's choice), so they never overlap.
  The round circles sit in the top-left row beside the pills; the heading starts just under the lawn's darker top
  border, with the frame right under it. A touch catches the bug where it is at that moment (its drawn
  size plus 30 percent); the bug darts into the next empty box in 0.42 s, then hops. The bug nearest the next empty box
  stands still with the halo. A bug in flight ignores touches; a touch on a bug in the frame is a repeat while bugs are
  left (gray for a moment, the soft "uh-oh", no wiggle) and does nothing after the last bug. The question comes 0.9 s
  after the last bug lands, and the last number pulses in place.
- **Wrong pick.** The picked card, the frame's bugs and their numbers go gray and still; then the bugs are counted
  again with numbers and voice only, the other wrong card fades and the right card glows.
- **Bug party** (only after a problem right on the first try): a praise line (never the same twice in a row), every
  bug glows in turn and dances for about 2.5 s to one of 4 bell tunes in one of 3 keys (never the same tune twice in a
  row), then Next and the next problem. A help ending has no party and no wave.
- **Round 3 (Dec 4), built to the teacher's approved pictures and his words of Dec 3.**
  - *The numbers.* Each number has its own fixed place above its box (a row of numbers above the frame), twice the old
    size (8.4 units; the last one 12.8, yellow, pulsing in place and growing upward only). The lower edge of every
    disc is on one line, 22 px at 1024 x 768 above a resting bug. A number is not part of its bug: the bob, the hop and
    the dance never move it, it takes its place at the touch (while the bug is still flying to its box), and every
    bug is drawn above every number.
  - *The layout on a tablet lying down.* Heading right under the lawn's darker top border, then the numbers, the frame,
    the cards (1.25 times the old size), and the text line (on a white pill) and Next on the lawn's lower border, each in
    a plain gap of the lawn picture. The round circles are 1.3 times larger and keep one place for the whole sitting.
  - *The voice.* "How many bugs?" is spoken one time. It is not said again at 10 s, at 24 s (the right card glows,
    silent) or after the recount. The number words while he counts and in the recount stay: that is the counting.
  - *The party dance* (`js/dance.js`), after every problem counted right and answered right on the first pick; not in
    "Do it together" and not after a recount. Each bug bounces like a rubber ball on a hard floor, on a clock of 24
    pictures a second: every landing is 3 pictures on the floor with a squash you can see (up to 1.38 wide and 0.72
    tall; the bug changes shape, never size, and its feet stay on the floor of the box), a stretch as it leaves and as
    it comes down, round at a slow top. Three bounces (18, 9 and 5 units high) in an uneven order, a harder fall
    squashes more, neighbours are out of step, and each bug starts 4 pictures after the one before. Nothing new starts
    once the glows begin to fade at 2.5 s; a bounce under way finishes and settles.
  - *The wings* (bee, butterfly; ladybug and beetle have none drawn). The wing keeps its drawn shape and turns as one
    flat piece about the point where it joins the body: one picture up, the next down (bee 52 up and 26 down,
    butterfly 38 up and 34 down, in degrees). Only in the dance. Only the wings move: no colour, brightness or
    opacity changes with it.
  - *The glow.* Strong bright gold, one and a half times the old one, in a layer under the bugs and the numbers; it
    comes on bug by bug (0.15 s apart, each with a soft bell one step higher), swells slowly (1.5 s, between full and
    about 70 percent, never dark), follows its bug, and fades with a short rising shimmer.
  - *Bugs over the frame.* A bug that is not counted yet must never look counted: it never sits in the middle of a box
    (over the frame it rides a dividing line; the bug that starts "almost dead centre" starts on the dividing line next
    to the centre), it is eased away from the counted bugs toward 2 bug lengths and off the next box to fill, at its
    own calm speed.
  - *Reduce Motion:* no dance, no wing swing, no pulse and no swell; the glows come on and stay, the right card's
    green glow is steady, the tune plays.
- **Buttons.** Pills and teacher buttons sit in the corners, 1.5 percent of the width from the edges. A hold button
  acts after 0.5 s while a fill rises; let go early and the fill sinks back.
- **Reduce Motion:** the bugs stand still, the dart is instant, the glows come on and stay, no dance, the tune plays.
- **Records:** `motion` (moving or still) on every problem, on the Scores page and in the CSV.

## 3. Match (reuse first)
- **N2Y Bug Catcher** (what he loved): studied on the teacher's computer 12/01/2026; notes in section 8.
- **Our own games:** the Fun Friday engine (sounds, tactile buttons, confetti, flying star, round stamps, the game-show
  win) is copied byte for byte (`tools/ff_engine.py check`). The interactive worksheets' scoring rules are reused:
  only a first pick scores a star, the party is only for the goal, a "Slow down. Look first." pause after three fast
  wrong picks, the right answer is never in the same place more than twice in a row, a card that just appeared under a
  finger does not count. The recorded voice is the worksheets' voice (Kokoro af_bella, checked by two speech recognizers).
- No existing counting game or sheet in the library fits Level 1 counting, so this one is new.

## 4. Design

### One round (Levels 1 and 2)
1. **Count.** The bugs sit in a plain frame, rows of 5 (a five-frame in Level 1, a ten-frame in Level 2). He touches each
   bug. Each touch says the next number, puts the number over that bug and rings one note higher. A bug he already
   counted only wiggles ("You counted that one."): one touch, one number.
2. **How many?** Three numbers appear, far apart. Only his first pick can earn a star.
   - Right: "Yes! Four bugs!", a star flies to the strip, the bugs hop in a wave, one rising note each.
   - Wrong: "Let's count again." The game counts the bugs with him, number by number; then the last number stays big,
     the right card glows, the others fade, and he picks it. He always ends on the right answer (errorless correction).
     The round is logged "with help", no star.

### Level 3: Catch the bugs (making a set)
"Catch 7 bugs." He touches bugs in the grass; each flies into the box (a ten-frame) and the box count is said. A bug in
the box can be touched to let it go. He touches Done. Exactly right: a star. Too many or too few: the game counts the
box with him ("You have 8. We need 7."), the extra bugs wiggle, and he fixes it ("fixed"). Targets go up to 9, never 10,
so touching every bug never wins.

### Levels fade the supports, never change the activity
| | Level 1 | Level 2 | Level 3 |
|---|---|---|---|
| Numbers | 1-5 | 6-10 | 3-9 |
| Frame | five-frame | ten-frame | grass + ten-frame box |
| Answer cards | numeral + dots | numeral only | (makes the set, then Done) |
| Last number said | glows big | stays small | box slots numbered only with Easier |

**Round 1 is always "Do it together"** (not scored): the next bug glows, the right card glows. It is never pre-solved;
he still does every touch. **Easier** (teacher button) adds the glow on the next bug, dots on the cards and the big last
number; a round won with it is logged "with help".

### Prompts (time delay)
No answer for 7 s while counting: the next bug wiggles and glows, "Touch a bug." No pick for 10 s: the question again;
after 20 s the answer glows (logged "with help"). Level 1 (round 3): the question is spoken once only; the right card
glows at 24 s without a word.

### Reinforcement that cannot be won by mashing
A star only for a right first pick with no help. The level ends with the bug party ("You did it! Bug party!", the
game-show win, confetti, the bugs dance) **only for 4 of 5 first-try** (80%). Otherwise a calm ending: the stars he got,
"Good counting! Let's play again." Robot tests (tests/robot.js) mash 450-500 taps per level and never reach the party.

### Motion rule
Nothing flashes or blinks (WCAG 2.3.1: no more than three flashes in any second; we use none). Glows breathe slowly
(1.4-1.6 s), confetti falls, bugs bob and hop; nothing alternates light and dark. The game-show win is Astra's
non-flashing version ("One low-opacity, 650 ms warm bloom. No repeated flashes"). A device set to reduce motion turns
every animation off.

### Screens and sizes
One page that fits iPad (both ways), phone (both ways), laptop and classroom TV without scrolling (tests/shots.js checks
six sizes). Portrait screens size by width; short landscape phones put the numbers beside the frame.

## 5. Research behind each choice (sources checked 12/01/2026)

| Choice | Source | Strength |
|---|---|---|
| Systematic instruction: time delay, least-to-most prompts, prompt fading | Hudson, Rivera & Grady (2018), *Research and Practice for Persons with Severe Disabilities* 43(1), 38-53, review summarized by Texas Education Agency, "Complex Access Needs research summaries: Mathematics" | Review of studies; named evidence-based practices for students with severe disabilities |
| Counting, matching and early number skills taught with concrete/visual representations and technology | Bowman, McDonnell, Ryan & Fudge-Coleman (2019), *Focus on Autism and Other Developmental Disabilities* 34(4), 195-204 (24 single-case studies; least-to-most prompting in 13, time delay in 8, concrete representations in 11, technology in 8) | Systematic review, students with moderate and severe disabilities |
| Virtual (on-screen) manipulatives in a story context for set making; more engaging than physical ones; skills kept and generalized | Jimenez & Besaw, "Building early numeracy through virtual manipulatives for students with intellectual disability and autism", *Education and Training in Autism and Developmental Disabilities* (DOI 10.1177/215416472005500104) | Single-case, 2 students with autism and moderate ID, large effect |
| Early numeracy with prompting, reinforcement and time delay | Jimenez & Kemmery (2013), *Education and Training in Autism and Developmental Disabilities* 48(4), 479-490 (NCAEP listing) | Single-case; listed by NCAEP |
| Technology-aided instruction is an evidence-based practice for autism; check the learner can use a touchscreen | NCAEP 2020 report (Steinbrenner et al.); AFIRM Technology-Aided Instruction brief (Hedges & AFIRM Team, updated 2025) | Evidence-based practice list |
| One touch, one number; the last number tells how many | The counting principles (one-to-one, stable order, cardinality), Gelman & Gallistel (1978) | Foundational |
| Frames in rows of 5 | Ten-frames; the teacher's own rule for groups (rows of 5 in a plain rectangle) | Common practice + teacher rule |
| No flashing | W3C WCAG 2.1, Success Criterion 2.3.1 Three Flashes or Below Threshold | Standard |

## 6. Design check, build, review, gate
- **Design check:** every element above has a reason from section 1 or a source in section 5.
- **Build:** `index.html`, `js/game.js` (rounds), `js/lines.js` (voice lines), `js/bugs.js` (bug pictures),
  `js/store.js` (scores), `js/title.js` (opening page); the engine files are copies.
- **Review passes:** see section 7.
- **Gate (before every publish):** `node tests/robot.js` ALL PASSED, `node tests/level1.js` ALL PASSED (Level 1 counting core), `node tests/shots.js` no errors and no scrolling,
  `python3 tools/ff_engine.py check ../fun-friday-game/index.html` PASS,
  `python3 ../classroom-assets/tools/assets.py check --site .` PASS.

## 7. Review passes
**Pass 1 (12/01/2026, independent reviewer, played at iPad, phone and desktop sizes; 12 findings, all fixed):**
- The big "last number" showed the right-most bug, not the last one touched (wrong when he counts right to left). Now it is the bug he touched last; the recount ends left to right.
- He could match digits instead of counting: Level 2 now fades the numbers over the bugs when "How many?" comes, so he answers from the last number he heard. Level 1 keeps its supports on purpose (errorless start); the Scores page says Level 1 scores are "with visual supports".
- No confetti and no game-show win any more: the win layer dims the screen fast and fires glowing bursts, and confetti pieces flip about 4 times a second. The party is now the bug dance, stars and a short bug song (our own tune).
- Level 3: a slow start no longer costs the star (the first long wait only repeats the goal); Done shows only once a bug is in the box and ignores a touch within 0.35 s of the last catch; "Touch Done" is said only when the box is right.
- "Slow down. Look first." was cut off by the next line; the lines now play one after another. Wrong picks are said ("You picked seven. Let's count again.").
- The three answer numbers are NOT read aloud (teacher's rule: hearing them confuses the student, and an impulsive student picks the first number he hears); only "How many?" is spoken; end screens and the level pick are spoken; the screen and voice say the same words.
- Easier, Skip, Sound and Back need a 0.8 s press-and-hold (a filling bar shows it), so a stray touch does nothing.
- Scores keep his picks and why a round was "with help" (wrong pick, long wait, Easier); a skipped round is left out of the 80% goal.
- Counting notes follow a major scale (8 lands on "do"), not a shrill whole-tone climb.
- One number at a time: a palm or double touch within 0.45 s counts once; "Touch a bug." is said at most 3 times a round.
- Phone on its side: answer cards at least 22 px apart.
- The student's name was in two code comments; removed (this repository is public).

**Pass 2:** after Astra's bug pictures are in (planned).

## 8. What we learned from N2Y's Bug Catcher (played as a teacher preview, 12/01/2026)
Short study, as the teacher asked ("get the gist"). One mode, 10 rounds, a fixed order (4, 7, 2, 9, 6, 1, 8, 3, 5, 10).
"Place 7 ladybugs into the bug catcher": he drags a bug from a corner into a big clear box; each drop says the number and
the lid shows the running count; the round ends by itself at the target; "GREAT JOB!" every round; "YOU DID IT!" and
the bugs are let go at the end.

**What we kept:** bugs and catching them into a box, a spoken number on every bug, the running count, a celebration
every round and at the end, no timer, a big forgiving target.

**What we changed, and why:**
| N2Y Bug Catcher | Count the Bugs! |
|---|---|
| Drag and drop only (up to 55 drags a game) | One tap per bug (motor planning) |
| The game counts and stops for him; dragging the right bug always wins | He says how many (Levels 1-2) or stops at the number and touches Done (Level 3); over-counting can happen and is corrected |
| Target number shown only while the prompt plays | Target stays on screen all round |
| Bugs in the corners and edges, 3-4 look-alike types | Bugs in the middle, one kind per round, frames in rows of 5 |
| Bugs pile up loosely in the box | The box is a ten-frame, numbered in order |
| Wrong choices bounce back with no cost, no score | First-try stars, the party only at 80%, scores kept for the teacher |
| Same order every time | Numbers shuffled each game |
| Glowing, pulsing, fluttering motion | Slow, soft motion only; nothing flashes |
