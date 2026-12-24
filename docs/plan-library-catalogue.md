# The Library's catalogue: what to add, in order

The owner, 2026-12-24: "Take all of the suggestions listed above. Put them on a list and set them by an order of
priority. Make office-related and creator-focused (CreatePro) tools the highest priority, and ensure they are similar to
those that Adobe offers and are compatible with Rudolf's existing suite of OfficePro tools."

This is the list. Nothing in it is built yet, and no part is started until the owner says so. A part is a product (or a
pack of small ones); its numbered items are what it must do.

## Where the Library stands (2026-12-24)

26 entries: 8 games (Rifthelm with Flashpoint, Quake, Night Flight, Holiday Holdout, Block Drop, Fault Lines, Logic
Pack, Emu), 16 spelling dictionaries, and 2 system add-ons (Wine, DVD playback). Everything outside games and spelling
is empty.

Rudolf OS itself already has **OfficePro** (WordPro, SpreadsheetPro, PresentPro, with Notey) and, built in: Image
Viewer, PDF Viewer, Camera, Voice Recorder, Screenshot, Scan, Code Editor, Calendar, Contacts, Mail, Messages, Weather,
Clock, Archive Manager. So the Library needs tools that *make* things, not more viewers.

## Rules for CreatePro

1. **The same jobs as Adobe's tools, not their looks.** Each CreatePro tool does the work people know from one Adobe
   product. Its name, icon, layout and artwork are our own: no Adobe name in a title, no Adobe logo or icon, no copied
   screens. An Adobe name may appear only as a search word, the way PresentPro answers to "powerpoint".
2. **One family with OfficePro.** The same window (menu bar, toolbar, status bar), dialogs, colour picker, fonts,
   autosave with recovery, and help as office45.js gives WordPro, SpreadsheetPro and PresentPro. A person who knows one
   knows the next.
3. **Work passes between them.** Copy and paste both ways with the three office apps; "Insert › From CreatePro" in the
   office apps and "Send to WordPro / PresentPro" in the CreatePro tools; a picture or drawing placed in a document can
   be opened again in the tool that made it.
4. **Files.** Each tool has its own format and reads and writes the open ones (PNG, JPEG, WebP, SVG, PDF, WAV, FLAC,
   Ogg, WebM). Adobe's own formats only as far as can be done honestly: Photoshop's .psd read (layers as pictures, no
   promise of effects), Illustrator's .ai read where it holds a PDF, InDesign's .idml perhaps later. InDesign's .indd,
   Premiere's and After Effects' projects cannot be read, and the listing says so.
5. Fonts, brushes, sounds and templates only of known, free licence. Everything from a file is treated as data, as
   OfficePro does.
6. **To find out first (Part 1):** what a Library app may reach today (the file dialogs, the clipboard between apps,
   Open with), and what Rudolf OS must offer so a Library app can be part of the office family without weakening how
   apps are kept apart.

## Priority 1: CreatePro and office tools

### Part 1. CreatePro's shared groundwork
1. The office window, dialogs, colour picker, fonts and autosave as a kit a Library app can load.
2. File open and save, Open with for each tool's file types, and the clipboard shared with OfficePro.
3. A written answer to rule 6, and any change to Rudolf OS in a pull request of its own.

### Part 2. Photo editor (the job of Photoshop)
1. Layers, masks, blend modes, selections (box, lasso, by colour), crop, resize, rotate.
2. Adjustments (levels, curves, colour balance, sharpen, blur), healing and clone, brushes, text.
3. Its own format; PNG, JPEG, WebP; .psd read as rule 4 says. Opens from Image Viewer, Camera, Scan and Screenshot.

### Part 3. Vector drawing (the job of Illustrator)
1. Pen and curve tools, shapes, joining and cutting shapes, gradients, text and text on a path, layers, artboards.
2. SVG as its own format; PDF and PNG out; .ai read where possible.
3. Icons, logos and diagrams drop into WordPro and PresentPro and stay sharp.

### Part 4. PDF editor (the job of Acrobat)
1. Notes, highlights and drawing on a page; forms filled in; a drawn signature placed.
2. Pages merged, split, turned, reordered and deleted; text and pictures corrected in place where the PDF allows.
3. Builds on the built-in PDF Viewer; "Edit in" from it, and from each office app's PDF export.

### Part 5. Page layout (the job of InDesign)
1. Pages with master pages, linked text frames, columns, styles, pictures with text wrapped round them.
2. Brings in WordPro's text, SpreadsheetPro's tables and charts, and the photo and drawing tools' work.
3. PDF out for printing (with bleed and crop marks) and for the screen.

### Part 6. Office packs
1. Templates for the three office apps: letters, a résumé, invoices, budgets, a journal, meeting notes, slide themes.
2. Budgeting as a SpreadsheetPro template set first; an app of its own only if that falls short.
3. An offline dictionary and thesaurus that WordPro can ask.
4. More fonts of free licence, checked against what Rudolf OS already ships.

### Part 7. Sound editor (the job of Audition)
1. Record, cut, fade, several tracks, noise cleaned, loudness evened; opens Voice Recorder's files.
2. WAV, FLAC, Ogg and MP3 out. A simple music maker (loops, a piano roll) comes after it.

### Part 8. Video editor (the job of Premiere)
1. A timeline with cuts, several tracks, titles, fades, sound from Part 7, pictures from Parts 2 and 3.
2. To be measured before it is promised: how long a video the owner's computers can edit and export smoothly.

### Part 9. Photo library and developing (the job of Lightroom), then motion (the job of After Effects)
Last of the family, each planned in its own right once Parts 2 to 8 show what the kit can carry.

## Priority 2: what people expect on any desktop

### Part 10. Cards and boards pack
Solitaire (several kinds), chess, checkers, mahjong tiles; against the computer and two at one keyboard.

### Part 11. An all-ages action game
One game without horror or guns, playable in five minutes: a platformer or a racer.

### Part 12. Learning and children
Typing practice first, then maths and reading games made for young players.

## Priority 3: variety

### Part 13. Languages
1. Spelling in Danish, Finnish, Ukrainian, Hungarian, Arabic and Hebrew; East Asian languages need another method
   and a plan of their own.
2. Voices for reading aloud, and translation that works on the computer itself.

### Part 14. Looks
Wallpaper packs, themes, icon sets and sound sets, all our own or of free licence.

### Part 15. Reference
An offline encyclopedia reader and offline maps.

### Part 16. Everyday extras
Recipes, a journal, habit and fitness trackers.

### Part 17. More kinds of game
Turn-based strategy, word games, a second quick game, more for two at one keyboard.

## Priority 4: the Library itself

### Part 18. Other makers
A written way for someone outside the project to offer an app: what is checked, who signs, what is refused.

## For the owner to decide

1. The tools' names. Suggested, in OfficePro's manner: PhotoPro, DrawPro, PDFPro, LayoutPro, SoundPro, VideoPro.
2. Whether CreatePro is one Library entry or one per tool (suggested: one per tool, and a "CreatePro" entry that
   installs them all).
3. Who builds: Part 1 touches how apps are kept apart, so Claude; the tools themselves are long, well-defined building
   with OfficePro as the model, which the rules give to a free agent.
4. Whether Parts 7 to 9 come before Priority 2, as written, or after the cards pack.
