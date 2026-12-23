# Product

<!-- impeccable:product-schema 1 -->

> Facts marked (inferred) were taken from the repository and the owner's requests, not from an interview. The owner asked to skip the interview and start the redesign directly.

## Platform

web

## Users

Traditional Chinese speakers who are starting Japanese and cannot yet read kana, plus learners who know hiragana but are weak at katakana (inferred). They practise in short sessions, mostly on a phone held in one hand, sometimes on a computer (inferred). All interface copy is in Traditional Chinese.

## Product Purpose

かな練習帳 teaches the kana syllabary: a reference chart with pronunciation, and quizzes on kana and on simple words. Success is a learner recognising kana quickly and accurately, and coming back for another short session.

## Positioning

Practice adapts to the learner. The quiz records right answers, wrong answers and answer time per kana, brings back the ones the learner keeps missing, and offers look-alike kana as wrong options. Word practice only uses words spelled with the kana the learner has selected.

## Operating Context

- Three tabs ordered as learning steps: 假名, 單字, 句子. Each tab first shows familiarity (the kana chart, the word book, or the situational scene cards and the list of example sentences, all with mastery marks) and keeps a practice bar at the bottom that leads to that tab's quiz: setup, play, result.
- The range of kana rows to practise is shared by all tabs; the word book and word quiz only use words spelled with those kana, and the sentence tab only uses those words' example sentences.
- Sentence questions come in three kinds: put the shuffled chunks in order (two extra chunks mixed in; other natural word orders also count, and the example's own order is then shown), read a sentence and pick its meaning, or hear it and pick its meaning.
- Situational questions cover eight scenes (greetings, self-introduction, restaurant, convenience store, asking the way at a station, shopping, hotel, feeling ill). Each asks what to say in a situation, or how to reply to what someone says; wrong options are mostly phrases that mean something reasonable but suit a different situation, and every option's meaning and an explanation appear after answering. The situational tab bar offers both practices, 情境題 and 例句, as equal buttons.
- Tapping a kana plays its sound through the browser's Japanese voice.
- From a kana's slip on the chart, 練習寫 opens a writing page: the learner writes it stroke by stroke in a practice cell with a finger, pen or mouse. 描著寫 shows a pale model with the current stroke's start and direction; 自己寫 shows only the romaji and brings the model back when the kana is finished. Each stroke is judged as it is written (order, direction, shape, place), and a miss says what was wrong and is written again. All 104 kana can be written in both scripts. Writing does not count towards mastery, which is about recognising kana; the tolerances were tuned on simulated handwriting and need checking with real learners.
- From the chart, 列印習字帖 makes A4 practice sheets: for each kana the romaji, the strokes one by one, a numbered model, pale kana to trace and empty cells. It opens with the often-missed kana already picked; rows, single kana, everything due today, and both scripts together can be picked too. Cell size, rows per kana and how many pale kana are adjustable, with the pages shown below. It prints directly or saves a PDF made in the page, since many learners on a phone print at a convenience store. Sheets are black and grey only and carry the KanjiVG credit.
- Items already practised come back on a schedule: after 1, 3, 7, 14, 30 and 60 days while they are answered right each time, and the same day after a miss. Each tab shows how many are due today (a count beside the tab name and a slip at the top of the page) and starts a review of up to 20 of them without the setup screen. Reviews ignore the selected range.
- After a word answer, a dictionary-style entry explains the word with an example sentence.
- Small っ and the long mark ー are taught as beats, not as sounds: a section at the end of the chart explains them with pairs to listen to, entries of words that have them write the word out beat by beat, and questions that ask for the reading or the spelling include the word with that beat missing as a wrong option. They are not quizzed on their own.
- The kana and word quizzes can also ask the learner to say the answer aloud (念出來): speech recognition must hear it right to pass. Recognisers often write a word in kanji or as a homophone, so the dictionary's kanji forms and the homophones named in its notes count too. A lone kana is short and often comes back as a same-sound kanji, a lengthened sound or a digit, so those count as well, from a hand-made table that keeps kanji with several readings only under their most common kana (so か said as が does not pass through 下). Kana speaking is the least reliable of the two and needs checking with real learners. Sentences are not offered this way, since recognised sentences come back in kanji that the kana-only data cannot check.
- Published two ways: GitHub Pages, and a single-file page on claude.ai where practice records sync to the viewer's account.
- On GitHub Pages the records live only in the browser. The 練習紀錄 button in the header, present in both versions, saves them to a file and restores from one. Restoring merges: nothing already there is lost, and restoring the same file twice changes nothing. For an item practised in both places the higher counts are kept rather than added, since a backup usually holds the same answers.

## Capabilities and Constraints

- Vanilla JavaScript with Vite; no framework. The claude.ai build inlines all CSS and JS into one HTML file.
- External resources are limited to Google Fonts stylesheets; everything else must be inline.
- Mastery levels: 已熟練, 練習中, 常答錯 (two or more misses), and not yet practised. They follow the last five answers, not lifetime totals, so an item can recover from early mistakes and can also slip back.
- Light and dark themes follow the system setting.

## Brand Commitments

- Name: かな練習帳 (a practice notebook).
- The owner asked for a 習字帖 (calligraphy practice book) look: ink as the main colour, red reserved for correction marks (wrong answers, often-missed kana).
- The owner asked for a red 朱印 stamped on a right answer, and for the wrong-answer red to become a different red that does not look like the seal: crimson for wrong, vermilion for the seal.
- The owner chose a white paper page with an ink header band, and asked for the logo and product name to be removed from the header.
- The owner finds the previous look generic and does not want it kept.

## Evidence on Hand

- Stroke order and shapes in `src/strokes.js` come from KanjiVG (CC BY-SA 3.0, credited on the writing page).
- 104 kana with romaji in `src/kana.js`; about 300 words with meanings, notes and example sentences in `src/words.js` and `src/dict.js`. The 293 example sentences are written in kana with a space between chunks, which the sentence quiz relies on. The 56 situational questions in `src/scenes.js` and the alternative word orders in `src/orders.js` were written for this app and have not yet been checked by a native speaker.
- No user research with real learners yet. A usability test outline exists but has not been run.

## Product Principles

1. The kana is the subject; the interface stays out of its way.
2. A beginner who cannot read kana must still be able to operate every control.
3. Marks on the page mean something: crimson is the teacher's pen and the vermilion seal is the teacher's stamp, never decoration.
4. One hand, one thumb, short sessions.

## Accessibility & Inclusion

Text contrast of at least 4.5:1, touch targets of at least 44px on touch devices, mastery shown by shape as well as colour, and reduced-motion respected.
