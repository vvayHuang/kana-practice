---
name: かな練習帳
description: A kana practice sheet, ink on white paper under an ink header band, with crimson kept for correction and a vermilion seal for a right answer.
colors:
  band: "#15171c"
  band-raised: "#2e313a"
  on-band: "#fbfaf6"
  on-band-muted: "#adb1bc"
  paper: "#fbfaf6"
  paper-pressed: "#efeee8"
  ink: "#15171c"
  ink-secondary: "#3f4450"
  ink-tertiary: "#5d6370"
  rule: "#c9cace"
  guide: "#dddcd6"
  crimson: "#9c1747"
  crimson-soft: "#f6e2ea"
  seal-vermilion: "#cc3a1e"
  wash: "#15171c"
  correct-green: "#1d6b3e"
  correct-green-soft: "#e3f2e7"
typography:
  kana-display:
    fontFamily: "'Klee One', 'LXGW WenKai TC', 'Hiragino Mincho ProN', 'Yu Mincho', serif"
    fontSize: "calc(var(--box) * 0.72)"
    fontWeight: 600
    lineHeight: 1
  headline:
    fontFamily: "'LXGW WenKai TC', 'Klee One', 'BiauKai', 'DFKai-SB', 'Kaiti TC', serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.3
  title:
    fontFamily: "'LXGW WenKai TC', 'Klee One', 'BiauKai', 'DFKai-SB', 'Kaiti TC', serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "system-ui, -apple-system, 'PingFang TC', 'Noto Sans TC', 'Microsoft JhengHei', sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: "'LXGW WenKai TC', 'Klee One', 'BiauKai', 'DFKai-SB', 'Kaiti TC', serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.3
  label:
    fontFamily: "system-ui, -apple-system, 'PingFang TC', 'Noto Sans TC', 'Microsoft JhengHei', sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.35
rounded:
  sheet: "2px"
spacing:
  hairline: "1px"
  tight: "8px"
  gutter: "12px"
  sheet: "16px"
  section: "28px"
components:
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "18px 4px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.title}"
    rounded: "{rounded.sheet}"
    padding: "0 20px"
    height: "48px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.sheet}"
    padding: "0 20px"
    height: "48px"
  button-outline-hover:
    backgroundColor: "{colors.paper-pressed}"
  segment-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.control}"
    height: "44px"
  segment:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    height: "44px"
  tab-current:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    height: "44px"
  tab:
    backgroundColor: "transparent"
    textColor: "{colors.on-band}"
    height: "44px"
  option:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    height: "76px"
  option-wrong:
    backgroundColor: "{colors.crimson-soft}"
    textColor: "{colors.crimson}"
---

# Design System: かな練習帳

## Overview

**Creative North Star: "The Practice Sheet"**

The whole page is one sheet of white practice paper. Everything the learner reads is written in ink. Colour is kept for answer status: crimson where something was wrong, green on the right option and a vermilion 正解 seal stamped on the question. A single ink band across the top carries the two tabs and the sound button; there is no logo or product name in it.

The kana is the subject. It sits in a ruled practice cell with dashed centre guides, the same cell whether it is one of 46 in the chart, a missed kana in the results, or the single large character of a quiz question. Controls stay plain: a selected thing is filled with ink, an unselected thing is an outline.

Two earlier looks were rejected by the owner and are not to be reintroduced: rounded shadowed cards on a cream ground with a terracotta accent, and white sheets on a navy felt ground.

**Key Characteristics:**
- White paper page, ink marks, status colour only on answers, one ink band at the top
- Square corners (2px) and ruled tables instead of cards and shadows
- Kana always in a guided cell
- Selection shown by ink fill, never by colour
- One-thumb reach: the primary action sits at the bottom of the screen

## Colors

Paper and ink carry the whole interface. Three status colours appear only when an answer is judged.

### Primary
- **Sumi Ink** (#15171c): all text, primary buttons, selected segments and rows, table frames, and the header band.

### Secondary
- **Correction Crimson** (#9c1747): the cross on a wrong option, the wrong-answer message, the often-missed mark on a kana, and the note that says how many selected kana are often missed. A deep red leaning to purple, so it never reads as the seal.
- **Crimson Wash** (#f6e2ea): fill of the option the learner got wrong.
- **Seal Vermilion** (#cc3a1e): the seals that reward right answers (正解, the streak seals, and 満点 / よくできました on the result sheet), nothing else. The owner asked for a traditional red 朱印, and for the wrong-answer red to change to one that does not look like it; the two reds differ in hue (vermilion leans orange) and in lightness.
- **Correct Green** (#1d6b3e) and **Green Wash** (#e3f2e7): the right option, and only the option. The owner asked for status colour on the options and not on the feedback line, which stays paper with an ink border. Mastery marks stay ink.
- At night: crimson #f58bb4 on #43202f, seal vermilion #ff7f50, green #7fd9a2 on #1d3527.

### Neutral
- **Paper** (#fbfaf6): the page and every cell.
- **Paper Pressed** (#efeee8): hover on paper, the active script in the kana detail slip.
- **Ink Secondary** (#3f4450) and **Ink Tertiary** (#5d6370): supporting text, both above 4.5:1 on paper.
- **Band Raised** (#2e313a): hover on the inactive tab and the buttons in the band. **On Band** (#fbfaf6) and **On Band Muted** (#adb1bc): text, icons and outlines in the band.
- **Rule** (#c9cace): hairlines between cells. **Guide** (#dddcd6): dashed centre guides inside cells.
- **Wash** (#15171c, at night #05070c, a little deeper than the night desk so it still shows): only the ink that spreads across the screen when a round starts.

At night the page becomes a dark desk (#0f131d) with slightly lighter sheets (#232836) lying on it, ink turns light (#eef0f4), crimson becomes #f58bb4 and the seal #ff7f50. Only at night do sheets differ from the ground.

### Named Rules
**The Status Only Rule.** Crimson means "this was wrong"; green and the vermilion seal mean "this was right". None of them is used for brand, emphasis, links, primary buttons or selection.

**The Ink Fill Rule.** Selected, current and primary are shown by filling with ink and reversing the text to paper. Colour does not carry selection.

## Typography

**Display Font:** Klee One (with LXGW WenKai TC, Hiragino Mincho ProN)
**Body Font:** system sans (PingFang TC, Noto Sans TC, Microsoft JhengHei)
**Lettering Font:** LXGW WenKai TC (with Klee One, BiauKai)

**Character:** Klee One is a textbook hand, so each kana shows the stroke shapes a learner should copy. LXGW WenKai TC is drawn from the same model, which lets Chinese headings and buttons sit beside the kana as one hand. Small captions use the system sans for legibility.

### Hierarchy
- **Kana display** (600, 72% of its cell, line-height 1): the question character and chart cells.
- **Headline** (WenKai 700, 20px, 1.3): section titles.
- **Title** (WenKai 700, 17px): buttons, feedback line, result sub-headings.
- **Body** (system 400, 16px, 1.5): dictionary notes, capped at 34em.
- **Control** (WenKai 700, 15px): segments. **Label** (system 600, 14px): hints, counts. Nothing smaller than 12px, and 12px only for romaji inside chart cells and column heads.

### Named Rules
**The Model Hand Rule.** Kana is always set in Klee One at weight 600. Never substitute a Mincho or Gothic face for kana a learner is meant to copy. The writing cell is the one place that uses no font: its model is drawn from the stroke data the learner is judged against, which has the same textbook shapes.

## Layout

Below 1000px: one column, at most 640px wide, with 16px side margins. Sections follow each other down the page, separated by space and by the ink frames of their tables, not by boxes. From 1000px the page is 1064px wide with two columns 40px apart: on the chart 清音 is on the left with 濁音 and 拗音 on the right; on the word book 平假名 words are on the left and 片假名 words on the right; the sentence list runs in two columns; on the quiz setup the range picker is on the left with the other settings and the start bar on the right. Play and result stay a single 640px column in the middle.

Tables are CSS grids with a 1px gap over the rule colour, so the lines are the gaps, inside a 1.5px ink frame. The kana chart has a 28px first column holding the row name written vertically.

The header is one 60px ink band at every width holding the tabs (假名, 單字, 句子) and the action buttons. The product name is present only as a visually hidden heading. While a quiz is being answered the band is hidden so only the question shows; the close button at the top left of the play screen leaves the quiz.

The play screen is exactly one viewport tall. The four options and the feedback line form a fixed-height block at the bottom that never moves; the question takes the remaining height and keeps that height before and after answering, with the dictionary entry scrolling inside it. Every tab page (chart, word book) keeps a practice bar stuck to the bottom of the viewport at every width, centred at 640px on wide screens; below 1000px the quiz setup does the same with its start bar. The quiz setup opens with a back link to its tab's page.

Touch targets are at least 44px.

## Elevation & Depth

Flat. In the light theme a section is the same colour as the page.

### Shadow Vocabulary
- **Lift** (`box-shadow: 0 8px 24px rgb(21 23 28 / 0.22)`): only for things that float over other content: the kana detail slip, the sticky start bar, the sticky feedback bar, the toast. Each of these also takes a 1.5px ink border.

### Named Rules
**The Lying Flat Rule.** If it scrolls with the page it has no shadow.

## Shapes

Corners are 2px everywhere. The only round shapes are the two mastery marks (a solid ink dot and an ink ring) and the ring drawn on a correct answer. Frames are 1.5px ink; internal lines are 1px rule; guides are dashed.

## Components

### Buttons
- **Shape:** 2px corners, 48px tall.
- **Primary:** ink fill, paper text, WenKai 700 at 17px.
- **Outline:** 1px ink border on paper; hover fills with Paper Pressed.
- **Ghost:** no border, Ink Secondary text.
- **Disabled:** dashed Ink Tertiary border, no fill.

### Segments
- A row of equal cells inside a 1px ink frame, 44px tall, lettered in WenKai 700 at 15px. The selected cell is ink-filled.

### Row picker
- Quiz range. A two-column ruled table of toggles; each shows the kana in the row with their romaji underneath. Selected rows are ink-filled.

### Slips
- Things that sit on the page as a separate piece of paper (the first-visit note, the feedback line, the floating bars) take a 1.5px ink border in the light theme, since paper on paper would otherwise vanish.

### Navigation
- Equal-width tabs in a 1px On Band Muted frame in the ink band, one per learning step (假名, 單字, 句子). The current tab is a paper block with ink text; the others are On Band text and take Band Raised on hover. The tab stays current on its quiz screens too. When something is due for review, the tab name is followed by the number in a 1px outline in the tab's own text colour (99+ at most); it is never crimson, since being due is not a mistake.

### Records panel
- A button in the band, left of the sound button: an archive box when records live only in the browser, a cloud showing the sync state on claude.ai. It opens a floating slip headed 練習紀錄 that says where the records are kept, lists the devices, and ends with a 備份 section: 下載備份 as the primary button and 還原 as an outline button, side by side.
- Choosing a file replaces that section with when the backup was made and how many answers it holds, over 合併進來 and 取消. The result, or what is wrong with the file, appears under the buttons in ink, never crimson.
- Below 420px the tabs lose their side padding so a name with 99+ still fits beside the two buttons.

### Review slip
- A slip at the top of a tab page, shown only when something is due today: 今天該複習 N 個 in WenKai 700 at 17px over a 14px note, with a primary 複習 button at the right. The sentence tab gives each kind of question its own row. The button starts the round with the ink entrance and skips the setup.

### Word book row
- A ruled list inside a 1.5px ink frame, one 52px row per word: mastery mark in a 14px column at the left (nothing for not yet practised), the word in Klee One at 22px with its romaji, and the meaning right-aligned. Tapping a row plays the word and opens its dictionary entry under it; the open row takes a 2.5px ink frame, like the selected cell on the chart. The sentence list uses the same row with the sentence in Klee One at 17px over its meaning.

### Sentence chips
- Ordering questions use chips: paper with a 1.5px ink border, 48px tall, the chunk in Klee One at 20px and, with the romaji hint on, its romaji under it. Placed chips sit in an answer line framed in ink, with dashed empty slots for the chunks still to place; a placed chip leaves a dashed outline in the bank so nothing below moves. After checking, the answer line takes the option states: Green Wash with the ring when right, Crimson Wash with the cross when wrong.
- Listening questions show one square 132 by 112 replay button with an ink border; the meaning options are one per row, left-aligned, at 17px.

### Scene cards and situational questions
- The sentence tab opens with the scenes as a ruled table of cards, two across (four from 1000px): the scene name in WenKai, a sample phrase in Klee One, a row of small mastery marks with one per question (a dashed ring for not yet practised, the only place that mark appears), and the mastered count.
- A situational question writes the situation in WenKai at 19px. What the other person says sits in a slip with a 1.5px ink border and a replay button; its meaning appears only after answering. Options are one per row: the Japanese in Klee One at 18px with the romaji hint and the meaning in small sans under it. The meaning line is reserved before answering so the options never grow, and the explanation appears under an ink rule headed 為什麼.

### Practice cell
- A square with dashed horizontal and vertical centre guides. In the chart it holds a kana, its romaji at the bottom edge, and a mastery mark in the bottom left corner, never the top right where ゛ and ゜ are written: solid dot for mastered, ring for practising, crimson cross for often missed.

### Writing page
- One phone screen, no scrolling: back link and the 描著寫／自己寫 segment, the romaji at 30px, the writing cell, a status line, 看筆順 and 重寫 as outline buttons, and a floating bar with 上一個 and 下一個. The cell takes the height that is left, 220 to 480px, in a 1.5px ink frame with dashed guides; 拗音 get two cells with the small kana at the lower left.
- The model is an 8-unit line in Rule (a cell is 109 units), the learner's own ink a 5.5-unit line on top, so the two can be compared. The stroke to write next has an ink dot where it starts, a dashed centre line and an arrowhead. In 自己寫 this guide appears only after two misses on the same stroke.
- A wrong stroke turns Correction Crimson and fades in 0.7s, and the status line says in crimson what was wrong. A kana finished without a miss gets the よくできました stamp beside the romaji.
- 看筆順 hides the learner's ink and draws the strokes one after another with their numbers in small sans; touching the cell stops it. Under reduced motion all strokes and numbers appear at once.
- The kana slip on the chart leads here with a full-width outline button, 練習寫, under its other contents.

### Print page and practice sheets
- Reached from a link with a printer icon under the chart's legend. The picker is the chart's ruled table with 50px cells and a 44px first column whose row names are buttons; picked cells and rows are ink-filled and their mastery mark turns to paper. 濁音 and 拗音 are folded until something in them is picked. Settings are three segments (格子, 行數, 淺色字), then the pages. From 1000px the picker is on the left, settings and pages on the right.
- The floating bar shows how many kana and A4 pages, with 存 PDF as an outline button and 列印 as the primary one.
- The sheet itself is real paper: always white with black and grey, also at night, so it matches a mono printer. Kana on it are drawn from the stroke data like the writing cell's model, romaji and numbers in Helvetica. Each kana gets a strip (romaji, then the strokes one by one with the newest in ink), then its rows: a model with stroke numbers, pale kana, empty cells. Space left at the bottom is filled with empty cells.

### Beats (促音・長音)
- The last section of the chart, full width; from 1000px its two lessons sit side by side. Each lesson has the mark in 52px practice cells (small kana sit at the lower left, as on manuscript paper) beside a WenKai 700 title at 17px, then the explanation at 15px, then a ruled two-column table in a 1.5px ink frame: the word without the beat on the left, with it on the right, in Klee One at 22px over its romaji and meaning. Tapping a word plays it.
- In a dictionary entry the beats are written in Klee One at 20px with ・ between them, over a 14px line that counts them. Words without っ or ー do not show it.

### Answer option
- Paper tile with a 1.5px ink border, 76px tall. After answering: the right option turns Green Wash with a 4px green frame and a green ring drawn at its right edge; a wrong pick turns Crimson Wash with a crimson cross drawn in two strokes; the rest drop to dashed Ink Tertiary outlines.

### Correct stamp
- A right answer, in every quiz type, stamps a 44px square seal into the top left corner of the question sheet: solid Seal Vermilion with 正 over 解 in paper-coloured WenKai, its edge roughened by an SVG displacement filter (the characters stay sharp), tilted -8°. It sits in the gutter beside the question label, so it never covers text or moves anything.
- Motion: in 0.4s it drops from 1.7× size, fading in, presses down to 0.92× and settles. Under reduced motion it simply appears. A wrong answer gets no stamp.
- **Streak seals.** At 3 and 5 right answers in a row, and then every 10 up to 100, the seal reads 三連, 五連, 十連, 二十連 … instead of 正解 (three characters drop to 12.5px). As it lands, ink drops splash out from under it and stay on the paper: 3 drops at 三連, 5 at 五連, 8 from 十連 on. From 十連 a thin vermilion frame also spreads from the seal to 1.45× and fades. The drops only fly right and down, so the paper edge never cuts them and they stay clear of the question label. The "連續答對 N 題" line under the question stays as the text equivalent.

### Result seal
- When a round ends, the result sheet gets a seal in its top right corner after a 0.25s pause, so the score is read first: a full score gets a 76px 満点 seal (tilted -10°, all 8 ink drops, splashing left this time, and the spreading frame); 80% or more gets よくできました as a teacher's rubber stamp, vermilion outline and Klee One lettering on paper, 140 by 38px, tilted -6°; below 80% gets no seal.

### Speaking question
- Offered in the kana and word quizzes. A kana question is labelled 念出這個假名 and auto-advances after a right answer like the other kana questions; a word question waits for 下一題 under its dictionary entry. When 念出來 is picked for kana, the setup adds a hint to say the sound slowly or lengthen it.
- In 念出來 the four options give way to one mic pad exactly as tall as them (160px), so the dock never jumps: ink-filled with a 36px mic and 按一下，念出來 in WenKai at 19px. While listening it turns to paper with a 2.5px ink frame, the mic pulses, and the words heard so far appear under it in Klee One. Under it the feedback line says what to do or what was heard, with a ghost 不會念 button.
- Hearing the word right turns the pad into the right-option state (Green Wash, green frame, ring) showing what was heard, and stamps the seal. A phrase that does not match puts 聽到「…」 in crimson on the feedback line and the pad offers 再念一次; retries are unlimited. 不會念 counts as wrong and leaves the pad as a dashed outline with the word and its romaji.
- The speaker button stays hidden until the question is answered, so the learner cannot listen and copy. Speaking questions record no answer time.

### Ink entrance
- Starting a round (開始測驗, 再來一輪, 再練一次答錯的, 複習, 繼續複習) spreads ink out of the pressed button until it covers the screen, swaps to the first question underneath, then lets the ink fade away while the question soaks in from a 6px blur.
- The ink is three soft-edged drops (solid to 70% of the radius, feathered beyond), the second and third a little off centre and 40ms and 70ms late, so the edge is never a perfect circle. Each drop is a 200px circle scaled up with a transform rather than a screen-sized circle, which keeps it smooth on phones.
- Timing: the drops seep slowly out of the button, then spread (460ms, ease-in-out); the ink fades over 380ms; the question soaks in over 0.5s. The question is readable after about 0.65s, and answer time is measured from when the ink starts to fade.
- Taps are blocked while the ink covers the screen. Under reduced motion there is no ink; the question just appears.

## Do's and Don'ts

### Do:
- **Do** keep the page white paper and let ruled tables and space separate sections.
- **Do** show kana in a guided practice cell.
- **Do** show selection with ink fill.
- **Do** keep the main action within thumb reach at the bottom of the screen.
- **Do** keep text on paper at Ink Tertiary (#5d6370) or darker.

### Don't:
- **Don't** use crimson for anything except marking something wrong, or green or the vermilion seal for anything except marking an answer right. Don't bring the two reds closer together.
- **Don't** add rounded cards, soft shadows on resting surfaces, a cream ground, or a coloured ground behind the paper in the light theme.
- **Don't** put a logo or the product name back in the header band.
- **Don't** set kana in any face other than Klee One.
