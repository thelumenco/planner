# Maple's Village — handoff for Claude Code

This file hands a work-in-progress project from a claude.ai chat to Claude Code. It explains what the project is, how it got here, how the current build works, and what Mel wants next. It's a summary of the chat (4 Oct 2026), not a word-for-word transcript; every design decision Mel made is captured below.

## 1. What this is

**Maple's Village** is a cosy, Stardew-Valley-style web game that turns Mel's day into play. Her Sunsama tasks become quests. She walks her character around a small sketch-style village, into buildings, and up to a specific piece of furniture to do each quest. A tiny fox called **Maple** is her companion and coach. Finishing real tasks earns coins, which buy seeds, treats and toys; seeds grow in a garden in real time.

It is the game layer of Mel's **boss mode**: a coaching routine where Claude hands her one task at a time with a tiny physical first step, a time box and a short pep talk, reacts to "done" and "I'm procrastinating", and enforces breaks. The coaching rules live in `skills/playable-boss/SKILL.md`. The game must keep honouring them.

**Who it's for:** Mel (Melody Bay), founder of Ambidextrous (parent company of Fresh Pages Co., Chord and Chico), based in Singapore. She plays on phone and desktop equally. ADHD-friendly coaching style is a style she asked for, not a label to mention.

**Live link:** https://claude.ai/artifact/REdXbAyK7ybkGJbmohoCM4 (a published claude.ai artifact, private to Mel).

## 2. Files in this folder

| Path | What it is |
|---|---|
| `maple-village.html` | The current build. One self-contained HTML file (CSS + SVG + JS inline). This is exactly what's live. |
| `skills/playable-boss/SKILL.md` | New skill: boss mode played through the village. Triggers only on explicit "playable boss" / "play my day" / "village mode" cues. Contains the chat ↔ page data contract (section 1b). |
| `skills/boss-mode/SKILL.md` | Mel's original boss-mode skill, unchanged. She keeps this for days she wants plain boss mode. If she swapped in an earlier Maple version, restore this one. |
| `references/fox-style-reference.jpg` | Art direction reference Mel shared: ink outlines, marker colouring, sketchy fur. Style reference only — Maple is an original drawing and must not copy this artwork. |
| `references/ohayo-app-ui.jpg` | Mel's own Ohayo app UI: tape-style buttons, washi tape colours and patterns, premium whitespace. |
| `references/ohayo-brand-type.webp` | Mel's type exploration: Klee One vs Zen Maru Gothic. She chose Klee One for headings. |

## 3. How we got here (chat timeline)

1. **Avatar idea.** Mel asked if her boss skill could be an avatar like Clippy but cuter. We agreed on an original tiny fox, living on its own pinned page, with chat doing the admin (Sunsama, timers, filing).
2. **Maple's den v1.** Cosy fox on a page: one task at a time, speech bubble, timers, berries earned from tasks, spent on feeding, grooming and playing. Friendship level carries across days; everything else resets at 2am Singapore time.
3. **Art + aesthetic.** Mel wanted a sketched ink-and-marker look (see fox reference), bullet-journal vibes and washi tape. Then she refined it: **Klee One** headings, **Mulish** body, highlighter/tape-style buttons and washi colours from her Ohayo app, generous whitespace, "premium app made by a designer". Fixed Maple looking translucent (marker filter now keeps fills solid).
4. **Chat integration.** Boss mode kick-off writes the day's tasks to the page's database and auto-opens the page.
5. **Village (stage 1).** Maple's den grew into a top-down village: Town hall (Ambidextrous), Chord workshop, Fresh Pages library, Chico cottage, post office, home, quest board, well, market stall, pond. Mel's character (fair skin, messy dark high ponytail, tank top, shorts) walks there; **Evan** (her son, 2.5, black hair, blue tee, yellow pants) toddles around as an NPC.
6. **Interiors + farming (stage 2).** Each building opens to its own interior screen with furniture "spots" where quests happen and a mini quest board on the wall. Market became its own shop screen. Garden with 12 plots: buy seeds, plant, water, grow in real time, finished quests speed growth, harvest to feed Maple or sell. Coins now carry over between days.
7. **This handoff.** Mel asked for NPCs, agent NPCs, user-count gardens, a "do task" notebook overlay, treadmill and email handling, a separate playable-boss skill, and to move development to Claude Code. Those are specced in section 7.

## 4. Current build: how it works

### 4.1 Runtime + constraints (important)

The page is published as a **claude.ai artifact**. That runtime has rules the code already follows:

- **Self-contained file.** External scripts only from cdnjs.cloudflare.com, cdn.jsdelivr.net/npm, cdn.tailwindcss.com, code.jquery.com; stylesheets only from fonts.googleapis.com. No remote images, no other network requests. Everything else is blocked silently. Max 16 MB.
- **Capabilities** are reached with `await claude.use(name)` and may resolve `null`; the page must work without them. This build declares `db` and `user`.
  - `db`: per-person documents under `data/users/<uid>/` (private to Mel). The page uses three docs: `today`, `fox`, `plan`.
  - Other capabilities exist and are relevant to the roadmap: `sample` (ask Claude from the page; costs the viewer's usage, asks consent), `mcp` (call Mel's connected apps from the page), `assets`, `downloads`.
- **localStorage** works as a per-browser cache; the page mirrors state there and reconciles with `db` by `updatedAt`.
- **Publishing:** as far as I know, the live link is updated with the Artifact tool in claude.ai chat (`publish` with the link as `url`). So the likely loop is: build in Claude Code → bring the finished HTML back to a claude.ai chat → publish to the same link. Verify this before relying on it. If Mel prefers to host elsewhere, the `db`/`user`/`sample`/`mcp` capabilities and the chat → page task loading won't exist there and would need a replacement backend.

### 4.2 Structure of `maple-village.html`

One file, top to bottom:

1. **CSS** — design tokens on `:root` (light + dark), paper cards with a fibre texture, washi tape variants (`.tape.dots/.stripe/.gingham/.sky`), tape-shaped buttons (`.btn.primary/.yes/.alt/.warn`), journal quest card, trackers, character walk animations, portrait animations.
2. **Hidden SVG filter defs** — `#wob` (wobbly ink lines), `#marker` (marker-fill texture with displaced edges and darker streaks; fills stay opaque), `#wash` (watercolour blobs). All art uses these to look hand-drawn.
3. **Markup** — left column: header (coins), map card (`#world` SVG 520×640 viewBox with `#sceneArt`, quest marker, actors), context panel `#ctx` (moves to the right column on desktop), trackers. Right column: quest card `#journal`, backpack card with Maple's big portrait `#scene`, all-quests list, friendship.
4. **JS** (one IIFE), in order:
   - **World data** — `VILLAGE` (building doors, marker positions, village spots), `ROOMS` (each interior's stations: id, name, slot, furniture kind, keyword regex, line), `POS` slot coordinates, `placeOf(task)` and `spotOf(task)` (use `task.place`/`task.spot` if given, else keyword match, else default/hash).
   - **Items + crops** — `ITEMS` (seeds, treats, tools, consumables, produce; prices, sell values), `CROPS` (durations: flowers 1h, veg 4h, berries 24h), `PLOTS` (12), `QUEST_BOOST` (30 min growth per finished quest), friendship `LEVELS`.
   - **Art** — `villageArt()`, `roomArt(id)` with `furn(kind,x,y)` furniture primitives, `farmArt()`. Generated SVG strings; scene redraws via `drawScene()`.
   - **State + persistence** — `S` (today, resets 2am SGT), `F` (persistent: name, xp, streak, coins, inventory, plots, cooldowns), `P` (plan from chat). `persist()` / `push()` debounce writes to `db`.
   - **Quest flow** — phases `clean → task ↔ break/decompress → recap`, `S.arrived[taskId]` once she reaches the quest's spot, timers (`clean` 5 min, `task` time box, `deal` 5 min, `break` 10 min) with chime + vibrate.
   - **Actions** — `A.*` (walk, gotWipe, cleanDone, firstStep, done, proc, back, flow, decompressed, water), shop `buy/sell`, farm `plant/waterPlot/harvest`, backpack `useItem`, free play.
   - **UI renderers** — `journal()`, `ctx()` (shop / plot panel / quest board), `bag()`, `trackers()`, `questMark()`, `render(redraw)`.
   - **World sim** — `mel`, `maple`, `evan` entities, `go(scene,x,y,fn)` builds a multi-leg route (exit room → walk village → enter building → walk to spot), `setScene()` with fade, tap and arrow/WASD input, Evan's wander AI, depth sorting, speech bubble positioning (`bubbleAt`), `requestAnimationFrame` loop.

### 4.3 Game rules already in place

- **Day start:** the five-minute clean at home's cleaning cupboard, every day, before any work quest (boss-mode rule).
- **Quest card:** label shows building + spot; "Walk to the …" auto-walks the whole route; on arrival: tiny first step → "First step done" starts the time box → "Quest done". "I'm procrastinating" offers a 5-minute deal, a wet-wipe reset or a basics check; a second stall asks unclear / too big / don't want to.
- **Breaks:** 10 minutes after every quest except straight after the clean. Maple naps. "I'm in flow" skips once.
- **Meetings** (`meeting: true`) send her to chat for the decompress routine.
- **Trackers:** water (8 boxes; first 4 earn a coin; the well also adds water), steps (5 boxes, one per 1,000; 2 coins per 1,000).
- **Lunch nudge** ~10:45–11:30 and **water nudge** ~1–2:30pm, once each.
- **Coins:** clean +3, quest +5, proper break +2, water +1 (max 4/day), steps +2 per 1,000. Coins persist.
- **Market:** only usable inside the market. Tabs: Seeds, Treats, Care (tools are bought once), Sell (produce).
- **Garden:** plant → water → grows in real time → harvest. Finished quests take 30 minutes off every growing crop. Welcome gift: 2 tulip seeds + 1 carrot seed.
- **Friendship:** never goes down. +5 per active day, +1 per care action (tools, free play and hide-and-seek have cooldowns so it can't be farmed). Levels unlock den décor in Maple's portrait: scarf, plant, fairy lights, bunting.
- **No guilt mechanics.** Maple never gets sad, hungry or sick. Slow days just mean fewer treats.

### 4.4 Chat ↔ page data contract

Chat (the playable-boss skill) writes `data/users/me/plan` with the Artifact tool's `write_db` at kick-off and whenever the plan changes:

```json
{
  "day": "2026-10-05",
  "tasks": [
    {
      "id": "sunsama-task-id",
      "title": "Fix Chord onboarding flow",
      "firstStep": "Open the onboarding screen in the browser",
      "minutes": 25,
      "pep": "This is the bit new creatives see first. Make it lovely.",
      "treadmill": false,
      "meeting": false,
      "chat": false,
      "at": "3:00 pm",
      "place": "chord",
      "spot": "bench"
    }
  ]
}
```

- `day` is the Singapore date, but before 2am it's the previous date.
- `place`: `hall | chord | fresh | chico | post | home`. `spot`: see the station list in the skill (and `ROOMS` in the code).
- Chat reads `today` (`doneIds`, `steps`, `water`, `cleanDone`) so it never re-hands a finished task, and folds it into the end-of-day recap. Chat never writes `today` or `fox`.

### 4.5 Design system

- **Type:** Klee One (600) for headings, speech bubbles, timers, pep lines and map labels. Mulish (400/600/700) for everything else. Small uppercase tracked labels (`.eyebrow`, `.lbl`) are Mel's own style; keep them.
- **Palette (light):** background `#F2EEE7`, card `#F9F7F2`, ink `#2F2B28`, soft `#8A8279`, navy `#2F3B73`. Tape colours: periwinkle `#C3CDEE`, butter `#F6E3A1`, blush `#F4C7CF` (text `#C2505F`), oat `#EAE3D8`, peach `#F5C3A4`, sage `#B9D2A6`, sky `#BFD6E6`. Fox orange `#EE8B3A`. Dark mode tokens exist and must keep working.
- **Buttons:** torn tape strips via `clip-path`, slight rotation. Periwinkle with a navy dot = main action; butter = finishing; oat = soft options; blush = destructive.
- **Washi:** translucent strips with torn edges on every card: peach solid, periwinkle dots, sage stripes, pale blue.
- **Art:** everything original, drawn in SVG with ink outlines (`#wob`) and marker fills (`#marker`). Nothing copied from Stardew Valley, Potion Permit or the reference image.
- **Layout:** generous whitespace; phone-first with tap-to-walk; desktop two columns with arrow/WASD.

### 4.6 Known issues / rough edges

- Interiors feel sparse; furniture labels and the speech bubble crowd the map on small phones.
- The map is a fixed 520×640 scene scaled to width; characters are small on phones. A camera/zoom may help as the world grows.
- Walking is straight-line (no collision); characters can cross buildings.
- One large file is getting hard to maintain; see 8.1.

## 5. Mel's preferences worth knowing

- Warm, direct coaching. Short sentences. Never guilt. One clear action and one check-in per message.
- She prices on value delivered; any pricing-related task should get that reminder (already in the skill).
- She works roughly 8am–6pm Singapore time; Evan's care shapes some days.
- She likes cosy games (Stardew Valley, Potion Permit), Tokyu Hands stationery aesthetics, bullet journals.

## 6. Skills

- **boss-mode** stays as her plain daily boss.
- **playable-boss** is the same coaching plus the village. It loads the plan, opens the page, keeps ids stable, rewrites the plan after reshuffles and reads the page's progress. Install it as a separate skill.

## 7. What Mel asked for next (spec)

### 7.1 Village NPCs

Light-touch characters she says hi to and chats with occasionally. Each has a backstory, a job and a daily routine (positions by time of day, Singapore time). Tap → a short line; a rotating pool of lines, sometimes reacting to her day (e.g. after three quests, after a harvest). Suggested cast, all original:

| NPC | Job + where | Backstory | Routine |
|---|---|---|---|
| **Hana** | Runs the market | Moved from a seaside town; bakes the honey toast; remembers everyone's usual. | Opens the stall 8am, lunch rush 12–1, restocks 3pm, closes 7pm (the market could show a "back soon" sign outside hours — check with Mel first; she wants the shop to stay reachable). |
| **Mr Okada** | Retired postmaster, unofficial well-keeper | Delivered letters for 40 years; still can't stop sorting things. | Mornings at the post office steps, afternoons by the well, evenings feeding pond ducks. |
| **Juniper** | Librarian at the Fresh Pages library | Loves semicolons; secretly writes poetry; recommends one book a week. | Opens the library 8:30, reading hour in the nook after lunch, shelves books at 4. |
| **Bo** | Carpenter at the Chord workshop | Builds and fixes everything in town; hums while he works. | Workbench mornings, odd jobs around the village in the afternoon. |
| **Auntie Lin** | Gardener | Has opinions about soil; gives seed tips and the occasional free seed. | Garden at dawn and late afternoon, pond bench midday. |
| **Pip** | A kid on a bike | Evan's best friend; races him around the square. | Plays near the square and pond after 3pm. |
| **Theo** | Town hall clerk | Keeps the village records; very proud of his stamp collection. | At his desk in the town hall 9–5, lunch on the pond bench. |

### 7.2 Agent NPCs (her real automations as characters)

Mel's skills and agents run through her day (8am–6pm). Each becomes an NPC who appears at the right time, walks or runs to her character, and delivers a note. Tapping the note opens the notebook overlay (7.4) with the content.

| NPC idea | Represents | When | Delivers |
|---|---|---|---|
| Town crier | morning-briefing | ~8am | The day's briefing summary |
| Librarian's runner | book-digest | ~7:30am | Today's book digest link |
| Postie | inbox-triage, leads-inbox-scan | Morning + after lunch | Inbox summary, new leads, drafts waiting for approval |
| Chord agent | Chord product agent | During the day | Chord updates / what it did |
| Chico agent | Chico product agent | During the day | Chico updates |
| Content planner | Ambidextrous blog + IG planning | When run | Content plan or drafts to review |
| Tender scout | gebiz-opportunity-scout | Weekly | Matching tenders |
| Garden courier | sunsama-tidy, client-health-check | When run | Tidy summary / clients needing attention |
| Wind-down messenger | evening-wind-down | ~6pm | Runs to her with a note to close the day |

**How it would work:** the page can't run her agents. Each skill would gain a final step that posts a short note to the page's database (e.g. collection `data/users/me/mail`, docs like `{from, title, body, link, at, read}`); the page watches that collection and plays the delivery. Open questions: whether scheduled tasks in Cowork can reach the Artifact tool's `write_db` (verify), and which agents Mel actually runs outside chat.

### 7.3 User-count gardens

The gardens outside Chico cottage and the Chord workshop grow with real user numbers: e.g. one flower per N users, bigger blooms or new plant types at milestones, a little sign with the count. Needs a data source: Chord's and Chico's user counts are not in the current connectors as far as I know. Options: chat writes a `stats` doc when Mel shares numbers or when an admin endpoint/connector exists; or the page reads it via the `mcp` capability if a connector exposes it.

### 7.4 "Do task" notebook overlay

When her character is at a quest's spot, the quest pops up with a **Do task** button. Tapping it opens a large overlay that fills most of the screen and looks like a notebook page (or a page torn from one, washi-taped down). It shows the task's Sunsama notes/instructions (add `notes` to the plan schema; chat copies them from Sunsama).

The note is interactive, like Maple: progress buttons such as **Started**, **Halfway**, **Stuck**, **Need more time**, **Done**, which update the quest state and get a response. Option to "talk to the note" in free text using the `sample` capability (Claude answers inside the page; viewer's usage, consent prompt on first use). The timer stays visible on the page. Agent NPC notes reuse this overlay.

### 7.5 Treadmill quests

Quests with `treadmill: true` get a "Do it on the treadmill" option: a treadmill station at home (or a walking trail looping the village) where her character walks for the time box. Afterwards: "Steps showing?" → steps tracker. Keep the boss-mode rule that the treadmill is an offer, never an instruction.

### 7.6 Email quests

Email work happens at the post office counter. The notebook overlay shows the context (who, what, draft if chat prepared one) and a link out to Gmail (test whether external links open from the artifact viewer). The postie NPC delivers inbox-triage results. The page shouldn't send email itself; drafting and sending stay with chat/Gmail.

### 7.7 Speech bubble

Fixed in the latest build: when Maple is next to Mel, the bubble lifts above Mel's head instead of covering her face. Recheck on small phones.

## 8. Suggested next steps in Claude Code

1. **Split the single file into a small project** (e.g. Vite, plain modules): `data/` (places, rooms, items, NPCs), `art/` (SVG builders), `game/` (state, quests, farm, routes), `ui/` (cards, overlay), plus a build step that inlines everything back into **one self-contained HTML** for publishing as the artifact.
2. **Write a tiny local stub** of `window.claude.use()` (db in memory or localStorage, `sample` returning canned text) so it runs in a normal browser for development.
3. **Build 7.4 (notebook overlay) first.** It's the core of "doing" a task and it's reused by agent NPCs.
4. Then NPCs (7.1), treadmill/email (7.5–7.6), agent NPC mail (7.2), user-count gardens (7.3).
5. Stage 3 ideas still open from earlier: decorating her house, outfits for her character, building upgrades as the businesses grow, weekly story chapters from her Notion week theme, "grumpy critters" for procrastinated tasks, seasons and festivals.
6. Bring the built HTML back to claude.ai and publish to the same link so her progress (db) and the chat integration carry on.

## 9. Progress in Claude Code (4 Oct 2026)

Done, in `maple-village/` (see `README.md` for how to run and publish):

- **8.1 split + build:** ES modules under `src/`, `build.mjs` inlines everything into `dist/maple-village.html`. The original single file is kept in `legacy/`.
- **8.2 dev stub:** `dev/claude-stub.js` (db in localStorage, canned `sample`, `?seed`, `?time`, `?reset`).
- **7.4 notebook overlay:** the **Do task** chip on the map and button on the quest card open a washi-taped notebook page with the Sunsama `notes`, first step, pep line, live timer, Maple's latest line (and her procrastination options), plus Started / Halfway / Stuck / Need more time / Done and "talk to the note" (`sample`, quick tier, no memory beyond the page).
- **7.1 villagers:** Hana, Mr Okada, Juniper, Bo, Auntie Lin, Pip and Theo follow Singapore-time routines across the village and interiors. Tap for an intro on first meeting, then lines and once-a-day reactions (three quests done, a harvest, an email quest, lunch time…). Auntie Lin gives a free seed packet. Pip races Evan to the pond.
- **7.5 treadmill:** a treadmill station at home. Treadmill quests offer "Do it on the treadmill" in the notebook, Mel walks in place during the time box, then a "Log my steps" prompt.
- **7.6 email quests:** `email: {who, subject, draft, link}` on a task shows an email block with "Open in Gmail ↗" and "Copy draft". Nothing is sent from the page.
- **7.2 agent NPCs:** new `mail` doc. Unread notes (under 36h old) are carried by a messenger who runs to Mel's character. Tap them to open the note in the notebook. A Letters card keeps the last 20.
- **7.3 user-count gardens:** new `stats` doc. One flower per 10 users outside Chord and Chico, with blooms that step up at 100 and 250 users, a blossom tree at 500 and sparkles at 1,000.
- `test/smoke.mjs` plays the day loop headlessly on phone and desktop.

Round 2 (same day):
- Each work building has its own architecture: civic town hall with clock tower and columns, barn-style Chord workshop, Fresh Pages library with a round tower, rounded Chico cottage, flat-roofed post office. Home keeps the classic cottage.
- Each interior has its own floor, walls, decor and furniture layout (`art/interiors.js`, `ROOMS[id].pos`).
- Morning briefing notes from the crier render as *The Morning Crier* village paper (`sections` on mail items).
- Juniper's digest shelf in the library: book digests from a new `library` doc, one an hour or one per quest done, with a "Read before" list and a Claude-picked fallback when the shelf is empty.

Round 3: everything happens on the map, no scrolling (Mel's principle: if possible, things open inside the game).
- Trackers sit in a strip above the map. The page is sized so the whole game fits the screen.
- The quest card is now a washi-taped note pinned on the map. It folds to one line while walking or when tapped away, re-opens when the quest step changes, and docks on the opposite half from Mel.
- Quest board = a cork board with pinned notes; shop, garden plot, digest shelf, backpack (with Maple) and letters all open as panels over the map. HUD buttons: 📋 quests, 🎒 backpack, ✉️ letters (with counts).

Round 4:
- No emoji anywhere: a hand-drawn icon set (`art/icons.js`, ink + marker like the map) for the corner icons, trackers, coins, shop and backpack items, seed packets, place markers, stickers, floating hearts/coins and the garden. Game speech strips any stray emoji (`plain()`); Mel's own Sunsama text is left alone.
- Phone: the map fills the screen; scene name, coins and four corner icons (quest board, backpack, friendship, letters) float top-right, trackers in a strip under them. A camera pans left/right to follow Mel.
- The open quest note fills the map (Mel's choice). Timers show for the clean, the time box, the 5-minute deal, breaks, and a new 30-second clench in the decompress note.
- Any quest can be picked any time: tap its note on the cork board ("do this now"). Boss mode still hands out one at a time.
- The morning briefing prints as *The Morning Crier*: masthead, volume line, headline, lede, a front-page story and two columns.

Round 5:
- Treadmill tasks (title has 🚶 or "treadmill") are assigned straight to the treadmill at home; "walk" tasks keep the offer.
- Water and steps are thin drawn progress bars. Tapping one opens a small notebook page: water in ml (+glass / +bottle / +big bottle, or type the total; goal 2 L), steps typed from the watch (goal 5,000).

Round 6:
- Phone camera pans with a GPU transform (no more flicker), folded quest tab moved to the bottom-left corner.
- Published to the live link (https://claude.ai/artifact/REdXbAyK7ybkGJbmohoCM4) with capabilities db, user, sample, mcp (Sunsama read_resource). Mel's garden and friendship carried over.
- Routine "Village quest loader" (daily 7:24am SGT) loads the plan from Sunsama + Calendar.

Round 7:
- Phone: a zoom button toggles between following Mel and seeing the whole map at once (remembered per device).
- Water and steps are vertical drawn bars in a column on the right of the map.
- The quest note starts folded when the village opens.
- Sunsama completions count: tasks ticked off in Sunsama (by Mel or chat) are marked done in the village with coins, checked on open, on tab return and every 10 minutes.
- Village upgrades (`art/village-extras.js`): nine permanent decorations unlocked by lifetime quests (3, 8, 15, 25, 40, 60, 85, 120, 160). Listed in the friendship panel.
- Festivals and weather: New Year, Chinese New Year, National Day, Mid-Autumn, Deepavali, Christmas (lunar dates in a table to check yearly), wet-season rain Nov–Jan on roughly a third of days.
- Home decor: a Home tab at the market (wallpapers, rugs, lamp, plant, painting, Maple's bed) drawn inside the house.
- Friday weekend edition of The Morning Crier, built from a 21-day history the page keeps (quests, steps, water, harvests, coins, villagers chatted with, upgrades, festival coming up).
- 6pm wind-down: the evening messenger brings a note; "Walk to the pond" floats a lantern per win while Maple reads them out, then hands over to chat's wind-down.

Round 8:
- Calendar corner icon: today's events from Mel's three Google calendars (`game/calendar.js`, mcp `list_events`).
- Settings corner icon: rename Maple, music on/off + volume, sound effects on/off (per device).
- Sound (`game/audio.js`, all synthesised): an original calm piano loop in F major, paper rustle on notes, Maple purrs, villagers babble hello, cha-ching on a finished quest.

Round 9:
- Notebook action buttons are smaller (`.nbactions .btn`).
- Two outdoor screens joined by a river (`OUTDOOR`, `BRIDGES`, `ARRIVE` in `data/world.js`):
  - **Home base** (`base`, `baseArt()`): the house, the fenced garden (into the farm), the pond (wind-down lanterns, blossom upgrade), Darren's shed, Evan's tree swing, a firepit and a washing line. The day starts here.
  - **Town square** (`village`): the five work buildings, market, well, quest board and a riverside bench.
  - Walking anywhere routes out of the building, over the bridge if needed, and in at the door (`go()`). A third screen (e.g. Luna) is one more `OUTDOOR` entry plus a bridge pair.
- Darren, a new NPC who stays at home base: grey tee, jeans, black hair, a touch taller than Mel. Weekdays he waters the garden (7–8:30), types at his home office desk (8:30–12:30, 13:30–17:30), fixes the house at lunch, tends the farm after work; weekends are mostly outdoors. Slots take `{days, act, dir}`; `act` adds a prop (can, hammer, hoe) or the typing animation and its own lines.
- Town folk moved: Bo and Theo lunch on the riverside bench, Okada's evening spot is the bench, Auntie Lin feeds the ducks at the home pond at midday, Pip plays with Evan at home base after 3pm.
- User-count gardens use the stats doc's `label` ("9 studios", "47 families").

Round 10:
- Sound on iPhone: audio now starts on touchend/click (Safari ignores pointerdown), keeps retrying on each tap until running, plays a silent buffer inside the gesture and sets `navigator.audioSession.type = "playback"` so it isn't muted by the silent switch where supported. Settings has a "Play a test sound" button.
- Timers can be paused, resumed and restarted (round buttons next to the time, in the quest note and the notebook). `S.timer.pausedLeft` holds the remaining time while paused.
- Slimmer tracker column on the map.
- The Morning Crier is delivered to a letterbox at home base (a paper and a raised flag show while it's unread; tap to read). If Mel walks into town without reading it, Rosa the crier finds her there. Other messengers deliver wherever Mel is.

Round 11:
- Weekend mode and outdoor quests (`data/world.js`): personal outdoor tasks become quests at home base spots, any day: Evan outings and playdates at the swing, garden and repair jobs at the shed, walks and fresh air by the pond (`BASE_SPOTS`, place `"base"`, or set `place: "base", spot: "swing|shed|pond"` in the plan). On Saturdays and Sundays anything without a work hint goes home instead of the post office. Work tasks keep their town buildings on weekends; the town stays open.
- Darren's shed sells garden tools, bought once: big watering can (waters every thirsty plot at once), compost bin (crops grow 25% faster), sprinkler (new seeds water themselves). Stored in `F.tools`; owned tools appear at home base.
- Evening at home base, 7pm to 6am: the light drops (multiply tint), windows and the shed glow, the firepit is lit, stars over the river.
- Walking around things outdoors (`game/paths.js`): blocked rectangles per outdoor scene, A* over a 24px grid, route pulled tight. Arrow keys slide along walls.

Round 12:
- Family tab at the market. Little gifts (ice cream, red balloon, bubble wand, storybook for Evan; kopi, kaya toast, curry puff for Darren) go in the backpack and are handed over in person: Evan whenever he's around, Darren wherever his routine has him (the page says where). Every third gift they give something back (a tulip from Evan, strawberry seeds from Darren). Keepsakes, bought once: a sandpit at home base (Evan plays in it), a toy truck Evan carries, headphones Darren wears at his desk, a hammock by the pond where Darren rests 7:30-9:30pm. State in `F.fam = {owned, gifts}`; what Evan holds is drawn into his sprite (`#evanHold`).
- Fixes: the chimney sits on the roof; the washing line moved out from under the folded quest tab; market cards use a flex column (Safari overlapped grid buttons); the tab row wraps and the map can no longer be scrolled sideways by a tap.

Round 13 (routines → village):
- Cloud routines now post to the village as their last step: Daily evening wind down (from "winddown", 5:30pm; the page skips its own 6pm note that day and the note offers the pond walk), Daily Book Digest (Juniper's shelf, `library` doc), Daily Sunsama tidy (from "courier").
- Mac-bound tasks (Daily morning briefing, both inbox triages, GeBIZ scout) need the step pasted in the Claude desktop app: see ROUTINE-STEPS.md.

Round 14 (Hestia at home, `game/hestia.js`):
- Mel's household app (Hestia, codename mise) rebuilt in the house, same data shape so a Hestia export imports straight in (Settings > Import from Hestia). Stored in the per-user `hestia` doc; chat and routines don't write it.
- The cleaning cupboard opens the chores: Daily (with morning/evening tags), Weekly (weekday badges, Sunday-start week), This week's zone (5 default zones, "Move on to …" rotates and clears ticks), add/remove chores, a tidy timer (10/20/30 min, singing-bowl chime every 5 minutes, minutes logged) and "One at a time" focus cards (Done/Skip). Each chore pays 1 coin once per period; a home streak counts active days.
- The fridge (new, by the kitchen) holds the pantry: what we have by category, untick when it runs out to put it on the shopping list, shopping list filtered by where to buy, copy list, add items.
- Not quests. A hearth badge sits on the house at home base (chores due today + shopping), and on the cupboard and fridge inside. During the morning clean the first cupboard visit is still the wet wipe.
- Furniture: tall pieces stand against the back wall in every building.
- Other: drop a quest "not today" (and bring it back), newspaper name in Settings, forgiving taps on villagers, lanterns per routine win.

Round 15 (talk to Maple):
- A round chat button on the map opens a chat with Maple (the `sample` capability, quick tier, JSON reply). She answers in a line or two and returns actions the page runs straight away: shopping_add, restocked, chore_add, chore_done, tidy_timer, break/back, quest_add/drop/next, water, steps, go (walk somewhere), open (panel or fridge/cupboard), pet. Each action that ran shows as a green chip under her reply. Context sent: time, scene, phase, quests left, timer, water, steps, coins, and a Hestia summary. Chat history (last 30) is kept per device. A break she starts now takes priority over the morning clean.
- Polish: home furniture along the walls, names on speech bubbles, gift thank-yous with hearts, broom badge for chores, unticking a chore takes the coin back, a soft single chime, smaller town labels, swaying washing, messengers wait outside the house.

Round 16 (post box):
- A post box (pigeonholes, against the back wall) in the post office lists unread Primary mail from the Gmail connector (`game/postbox.js`, `search_threads`, `is:unread in:inbox category:primary`, read-only). The connector is Mel's work inbox. Each row opens the thread in Gmail; "Check again" refreshes. Filled pigeonholes show how many are waiting. Manifest now: Sunsama MCP read_resource, Google Calendar list_events, Gmail search_threads, plus sample, db, user.

Round 17 (reports from other routines, `game/feeds.js`):
- `health-chord` / `health-chico` docs (written by the nightly bug checks): a standing health sign in the Chord workshop and Chico cottage (three lights, status word; tap for each check and a link to the founder room) and a light on each building in the town square. Older than 36 h is flagged as stale.
- `content-chord` / `content-ambidextrous` docs (written by the content calendars): the calendar panel has Today and Content tabs; Content lists the next 14 days, both brands or one, view-only.
- Paste-in steps for those four routines: ROUTINE-STEPS.md sections 6-9. Those routines aren't reachable from Claude Code (likely local desktop tasks), so a cloud routine "Village feeds" (trig_01FNvkV73ExnoXTpVsTYT6Bv, 7:05am SGT daily) reads the Chord Founder Room / Chico Founder Desk (embedded `health-data` JSON) and the content planner artifacts, and writes the four docs (plus stats user counts).

Round 18 (good news):
- A Good News board in the town square (sparkles when there's a fresh pin-up). Tap for "Your wins" (the page's own: quests today and yesterday, streak, harvests, green health checks, user counts, plus the routine's) and "In the world" (3-5 real uplifting stories with links). Routine "Village good news (daily)" (trig_01LPCGof2eTZu2Q6NwbooC3s, 7:12am SGT) searches the web and reads the founder pages, then writes the `goodnews` doc.

Round 19 (Makers' Lane, a third screen):
- `lane` joins OUTDOOR: Chord workshop and Chico cottage moved off the town square to Makers' Lane (through a gate on the town's east edge), with their flower gardens, health lights, the Chord flag and Chico arch upgrades, and two fenced "coming soon" plots for the next apps (Luna, Ohayo). Screens chain base - village - lane; `nextHop()` routes through as many bridges/gates as needed, and `ARRIVE` is keyed "from>to". The town square keeps the hall, library, post office, market, well, boards and the bridge home.

Not done yet: stage 3 ideas (8.5); villagers and Evan still walk in straight lines; Hestia's custom lists, rhythm notes, equipment/energy filters and reminders weren't carried over.

## Round 20: town square rebalance
- With Chord and Chico gone to Makers' Lane, the square leaned right. Fresh Pages library moved to the west (door [85,272]), the good news board to the south-west (door [90,488]), and the bench upgrade follows the library.
- The Makers' Lane gate moved up to the north-east (door [444,218]; arrival from the lane at [426,238]). It stays clear of the phone's right-edge trackers.
- Note: `node build.mjs --dev` starts a server and never exits; use `--dev --once` for a one-off build.

## Round 21: animals and Pancake
- **Animal run** at home base, bottom left by the garden (`src/game/pets.js`, place `run`, door [198,566]). State lives in `F.pets = {run, animals:[{id, kind, name, feeds, fedDay, col}], next}` inside the fox doc.
  - Market tab "Animals": chick 12, bunny 18 (straight to the run, random cute name), chick feed 2, rabbit pellets 2 (one meal each). Bunnies also eat garden carrots.
  - Each animal eats once a day. 3 meals: chick to hen, bunny to rabbit. A fed hen lays an egg into the backpack (sells for 5, or feed it to Maple). Nobody gets ill or leaves.
  - Run upgrades from the run panel: Little run (2) → Bigger run 35 (4) → Coop and hutch 70 (6) → Clover meadow 120 (8; a meal lasts two days).
  - Maple nudges once a day on reaching home base if anyone is hungry; Evan sometimes visits the run. Chat can `go` to the "animal run" and `feed_animals`.
- **Pancake**, the village dog, at the good news board: sits up and wags when fresh news is pinned, naps otherwise.
- Good news routine (cloud, trig_01LPCGof2eTZu2Q6NwbooC3s) now asks for 5 stories, at least 2 small human-interest ones (animals, kindness, quirky local stories).

## Round 22: saving fix, tomorrow's quests, wardrobe
- **Saving (bug: a harvest vanished after a refresh).** Two causes fixed in `core.js` (fox/today docs) and `hestia.js`:
  - Nothing is pushed to the cloud until a definitive (not `fromCache`) snapshot has loaded; on that first load the cloud wins unless this browser's copy, as loaded at open (`loadedAt`), is newer.
  - Before each push the page `get()`s the doc: if its `updatedAt` is newer than the newest copy this page has seen (`seen`), another device saved since, so the page adopts that instead of overwriting (a stale background tab used to clobber the phone's progress). The 10-minute Sunsama check no longer saves when nothing changed. Pending saves flush on pagehide / hidden.
  - Tests: "saving" section (fresh browser + slow db via `?dblag=`; stale page vs another device's save). The stale test fails on the old code.
- **Tomorrow's quests:** "Peek at tomorrow's quests" on the quest list pulls `sunsama://tasks/<tomorrow>`; "do today" adds one to today (`early` = its day). Finishing it records `F.early[id] = day`, so on that day it's already ticked (no second coins). Sunsama itself isn't changed; Maple reminds Mel to tick it there.
- **Wardrobe** at home (left of the sofa, which moved right to C:[168,420]; wardrobe W:[52,352]). Reads doc `outfit` {day, weather, on, options[3], wardrobe{lists}}. "New outfit" uses `sample` with the style rules and the wardrobe list; extras live in `F.outfits` for the day.
  - The wardrobe list was seeded once from the Notion Wardrobe doc. Daily outfits come from the Mac morning briefing (ROUTINE-STEPS step 10): cloud routines can't attach connectors for this org, so a cloud stylist routine couldn't read Notion or Calendar.
- Tap a speech bubble to close it; "coming soon" signs fit their text; market cards are a wrapping flex row (Safari stacked grid cards); animals roam their run.

## Round 23: Mel's room, scratchpad, plans, walking round buildings
- **Mel's room** (`ROOMS.room`, scene "room"): through the west door of the house (`mydoor` station, R:[40,330]). `INNER` in world.js makes it an inner room: `outdoorOf("room") = "base"`, `go()` routes out through its east door (x 486) and in through the house's west door. No quest board, no NPCs, no couriers; Evan stays out.
  - Furniture against the walls: bed (nap 20 min or lie down; Mel shows in the bed, room dims, any tap wakes her), window with curtains (auto shut at dusk or while asleep, or toggled), wardrobe (moved here from the house), record player (toggles music), calm corner (guided breathing 1/3/5 min with a 4-2-6 s breathing ring, or decompress any time: `S.decompFree` returns to the previous mode and points to the journal), writing desk (journal).
  - Maple's bed is always here; she walks to it and sleeps while Mel's in the room.
  - Market tab "Me & my room" (DECOR with `tab:"me"`): room decor (`r_*`) and things Mel wears (`me_bow`, `me_scarf`, `me_hat` outdoors, `me_pj` in her room), drawn on her sprite (#melBow etc. in index.html).
- **Journal** and **scratchpad** (`myroom.js`): their own private docs "journal" (entries merged by id; deletes kept as markers) and "scratch" (saves ~1 s after typing). The town hall whiteboard opens the scratchpad unless Mel is arriving there for a quest.
- **Wardrobe drawings** (`art/garments.js`): a shape per slot and keyword, tinted by colour words. "New outfit" now sends the fuller style profile, today's calendar (page's Google Calendar) and the morning weather when there is one.
- **Plans** (`plans.js`): Maple's chat reads the Notion "Plans" database (data source `collection://ccad9e3d-…`) through the page's mcp: this week's page every chat, plus this month's and quarter's when the message is about plans. Titles: "Week of 5 Oct 2026", "October 2026", "Q4 2026". Capability adds `Notion: notion-search, notion-fetch`.
- **Walking**: villagers, messengers and Evan follow route-finder waypoints outdoors (`route()`/`walk()` in npcs.js, `evanWalk()` in core). Wander points inside obstacles are skipped; messengers stand on a clear side of Mel. Test samples NPC positions in the square.
- Recap: ticked checkboxes instead of ×, "The day is done". The bujo lists no longer use a 2-column grid (highlighted words were landing in the bullet column).

## Round 24: records, undo, frozen snapshots, ducks
- **Record player** opens a crate of records (`TRACKS` in audio.js): Morning piano, Rainy window, Music box (waltz), Sunday stroll, Night lights, and Rain on the roof (filtered noise + drips). All composed live with Web Audio; the choice is per device (`settings.track`). Volume slider and "Lift the needle".
- **Chores not ticking (bug)**: the real db hands out frozen snapshot data; Hestia adopted it with a shallow copy, so the next tick threw. Every snapshot is now deep-copied before use, and the dev stub freezes snapshots like the real db so tests catch this. Test: reload with a cloud copy, tick, still ticked.
- **Undo for every delete** (`undoable(msg, restore)` in core, a bar at the bottom for 7 s): Hestia chores and pantry items, dropping a quest, tearing out a journal page, wiping the scratchpad. Journal entries: the newest change wins on merge, so an undo beats the tear-out marker.
- Wardrobe keeps only the latest two extra picks; all picks clear each day.
- Curtains sway from the rod; a duck family swims along the river on home base and the town square every ~2 minutes, under the bridges.

## Round 25: client table in the town hall
- The client table moved from the Fresh Pages library to the town hall (`clients` station, E:[118,474]); the playable-boss skill's spot list is updated.
- `clients.js`: a live snapshot from Mel's Chord connector through the page's mcp (studio_overview, list_projects active, needs_attention; 5-minute connector cache, Refresh forces fresh): counts, active projects with progress, attention items, next booking. Nothing from Chord is stored in the db.
- Chat about clients: `sample` with the snapshot in the prompt and page tools (when the view supports them) that call Chord get_project, list_upcoming and list_clients. The chat log lives in the page view only.
- Capability adds `Chord: studio_overview, list_projects, needs_attention, get_project, list_upcoming, list_clients` (all read-only). The dev stub fakes Chord with `?chord=1`.

## Round 26: planning table, revenue chart
- **Planning table** moved to the right wall of the town hall (C:[420,474]). `planning.js`: three cards from the Notion Plans pages (this week, month, quarter, via plans.js, now also returning theme/period/url). The week card shows its objectives open, today's slice of "Day by day" pulled out, and the rest folded. A planning chat sees all three plans plus today's quests and calendar. Fridays show a CEO-debrief nudge.
- **Revenue chart** replaces the phone booth (`revenue` station, chart on an easel). `revenue.js`: Chord `list_invoices` (paid, grouped by paid month, last six months; "Internal" excluded; unpaid list), `list_retainers` (monthly_total). Hero number for this month against `F.revTarget` (Mel sets it), a single-series bar chart (validated #4E9A4A, rounded data ends, target as a dashed line, hover titles, a "See the numbers" table), what's still owed.
- Calls and meetings no longer have a booth; they fall back to another spot in the hall. Skill spot list updated (`revenue`).
- Capability adds Chord `list_invoices`, `list_retainers`.

## Round 27: emotion jars, planning fixes
- **Emotion jars** (`jars.js`): an emotion shelf at the bottom centre of Mel's room (J:[260,594]), drawn with tiny jars showing their colours. "Make a jar": up to 10 blobs from up to 4 feelings (10 built in, plus custom feelings with a curated colour), "undo last blob", an optional note (280 chars). Shelf view: two rows of five; a jar opens its note, "Send to my journal" (journal page with a polaroid of the jar redrawn from its blobs; the jar empties) or "Empty this jar" (both with Undo). Full shelf: Make a jar asks to empty or send one first. Private doc "jars" (merged by id, newest change wins). No coins; Maple reacts to the mix but never reads notes.
  - Colours validated with the dataviz script: every pair distinct for normal vision (all-pairs). Blobs are soft (halo, body, faint shade, highlight): no outline and no symbols, per Mel. Names always show on the picker buttons.
- **Planning table**: Notion tables render as tables (`tableHTML` in planning.js; other tags are dropped), cards can't widen the panel, and the table is now a long desk with a planner and a vase of flowers (`plantable`).
- Safari/WebKit fixes (the Mac app): finished cork-board notes fade by colour instead of `opacity` (an opacity layer over a rotated note with filtered SVG icons painted over the text), cork-note icons drop their SVG filters, and Pancake plus the bed's "z z" no longer put text inside a filtered group (WebKit painted a copy of the board there). WebKit isn't installed in this container, so these were fixed from the screenshots, not reproduced.

### Round 28: dark mode and quiet evenings
- Custom feelings wait for a name and a colour (no default colour) and never drop a blob in by themselves. The jar maker says why feelings are greyed out (4 feelings max, or the jar is full).
- Dark mode: speech bubbles stay cream with dark ink (`.speech` redefines the colour tokens locally). Place-name labels are dark ink on cream or pastel tape. The filing cabinet, cupboard and shop counter use fixed light fills. The `.next` pill buttons (e.g. "reread") use fixed navy text.
- Street lamps (`streetLamp` in village-extras.js) around the town square, Makers' Lane and home. Their warm glow (`.lglow`, `#lampg` gradient) shows only in dark mode, with a gentle flicker (off under reduced motion).
- Quiet evenings (Settings, on by default, `F.quietEvening`): once the lantern wind-down has finished and no quests remain, Maple, neighbours, couriers and Evan only speak in answer to a tap (input within 1.5 s).

### Round 29: reminders, quieter village
- **Reminders** (`reminders.js`): the chat action `{"type":"remind","text","minutes"|"at","date"?}` creates a 10-minute event, "Reminder: …", on Mel's Personal Google Calendar. It has a popup alert at 0 minutes and is marked free, so her phone's Calendar app pings her even when the village is closed. Times are worked out on the page, never trusted from the model. Reminders are kept in `F.reminders`, listed in the calendar panel, and can be cancelled there (`delete_event`, with Undo creating the event again). If the page is open when one comes due, Maple chimes and says it, even in quiet mode. Manifest adds Google Calendar `create_event` and `delete_event`. The create_event result shape is unverified: the event id is read from `payload.id` / `eventId` / `event.id`, and without an id Cancel only marks the reminder locally.
- **Quiet mode is wider:** whenever no quests are active (not only after wind-down), nobody speaks unprompted and Maple's bubble tucks away after 6 s. The exceptions are the lantern show, a running timer and decompress. The Settings label is "Peace and quiet".
- Panels redefine the light-theme colour tokens and `color-scheme: light`, so typed text and inputs stay dark ink in dark mode.
- Pond lanterns glow in dark mode. The street lamps by the quest board were removed (too many there).

### Round 30: Evan's room, bedtime, hugs
- **Evan's room** (`kidroom`, an `INNER` room of home whose door is on the east wall; `INNER` entries now carry `exit` for their own door). Its door is the `kiddoor` station at home slot K [480,330]. To make room, Darren's desk moved to G [436,448] and the laundry to D [350,556].
- Inside, Evan is the one who moves: `kidTap` in core.js; Mel waits by the door; Maple stays outside (hidden; `speak()` is silent in there). The camera follows Evan. `body.kidmode` hides the HUD, chat, notebook, trackers, zoom and undo bar.
- Leaving takes a press-and-hold of 1.3 s on the west door (`.kidexit` with a ring). A plain tap only shows a hint.
- Stations: car bed (sleep; a tap wakes him), snack cupboard (milk, juice, apple chips, watermelon, goldfish crackers, all free; Evan munches with a snack bubble), and four toddler games in `kid.js`: dino eggs, train, cars and balloons, each with big targets and no reading or losing.
- Nothing in there saves or earns: kid state is memory-only. `ctx()` skips re-rendering a game in progress so background refreshes don't restart it.
- New sound effects in audio.js: pop, crack, roar, whistle, choo, vroom, honk, crunch, slurp, yay.
- **Bedtime:** 8pm to 7am (`evanNight()`), Evan isn't at home base or in the house; in his room he's asleep in the car bed and a tap gets "shh… sleeping".
- **Hugs:** every 4–8 minutes (the first after 1–2.5) Evan runs to Mel with his arms up ("hug?"). Tapping him means `hugBack()` (Mel's arms, hearts, a `#melSay` bubble); after 6 s without a tap Mel gives a little "aww". `?hugsoon` makes the first hug come in 3 s, for tests.

### Round 31: home desk, reward placement, Evan's door
- **Home desk** (`desk.js`): tapping the home desk (when it isn't a quest arrival) opens a panel with three tabs. Today is Google Calendar. Work inbox is the Gmail connector (the post box cache, `postThreads()`). Personal inbox is baymelody@gmail.com through the **Zapier** connector: `execute_zapier_read_action` with Gmail "Find Email" (`gmail_find_email`), the personal connection id, and the query `in:inbox category:primary is:unread newer_than:3d`. It's Primary only because Zapier returns full bodies: an unfiltered unread search returned 85 mails and about 12 MB. Results are `{results:[{from:{name,email}, subject, raw:{snippet}, date, message_url}]}` (shape seen from one real read call). Nothing is stored. The manifest adds Zapier `execute_zapier_read_action`.
- **Rewards:** Maple's bed no longer shows in the living room. "Maple's cosy bed" (Me & my room tab) upgrades her basket in Mel's room. The big plant moved by the treadmill (172,606), clear of both bedroom doors. The toy truck still goes everywhere with Evan, his room included.
- **Evan's room:** tapping the door leaves, like every other door; the press-and-hold is gone. Its sign moved below the door, so it no longer sits over Mel. The grown-up buttons are still hidden while inside.
- Dark mode: the round HUD buttons and the zoom button are cream; `svg.ico` uses the light palette; the quest note and notebook pages redefine the light tokens, so highlighted words stay dark. The collapsed quest tab shows just the task name (no "Walking…").

### Round 32: Kind words
- **Kind words** (`kudos.js`): a corkboard on the town hall's back wall (station `kudos`, slot F [362,132]; it replaces the right-hand pennant). It's never a quest spot. Mel pins up compliments (text plus an optional "who said it"), reads them as a wall of sticky notes, or taps "Read me one" for a big random one. Notes can be taken down, with Undo.
- Storage is a private per-user doc "kudos", merged by id like the journal, with a localStorage copy. The board on the wall shows up to eight little notes.
- Chat action `kudos_add` lets Mel tell Maple a compliment and have it pinned. Places "kind words" and "compliments" walk there.
- Weekly nudge: walking into the town hall when the board has 3+ notes and hasn't been opened for 7 days, Maple suggests a read (once a day; silenced by quiet mode). `F.kudosSeen` tracks the last visit.

### Round 33: My routines, small fixes
- **My routines** (`routines.js`): a noticeboard on the back wall of Mel's room (station `routines`, slot N [388,132]). Two kinds of routine:
  - **Checklist:** ticked daily and fresh every morning. Seeded with a starter "Morning routine" Mel can edit.
  - **Weekly:** one step per weekday, with today's step as a big tick button and the week listed below. Seeded as an empty "Beauty routine"; Mel's real one isn't in Notion or this repo, so she pastes it in.
- Editing: rename, switch kind, edit or add steps, remove a step or a whole routine (with Undo). "Paste your whole week" parses lines like "Mon: …" or "Tuesday - …".
- Storage is a private doc "routines": lists merge by id, newest wins; ticks are kept per day and per item with timestamps.
- Chat action `routine_set` (name plus days or items). In the morning, Maple mentions today's weekly step or the morning checklist count when Mel walks into her room (once a day; respects quiet mode).
- The bought "Little bookshelf" in Mel's room moved to the left of the flower print so it doesn't overlap the board.
- **Home desk:** today's calendar, the work inbox and the personal inbox now sit on one page (no tabs), each filling in as soon as its source answers.
- The writing desk's legs now meet the desktop. Round-button icons draw their outlines without the wobble filter and slightly bolder (some Android phones dropped them). The heart bullet in the quest note has room before the text.

### Round 34: the courtyard, trophies, the fountain's visualisation
- **The courtyard** (scene `trophy`, an `INNER` room of the hall, reached through the archway station `trophydoor` on the town hall's west wall): flagstones, a whitewashed arcade with terracotta tiles and bougainvillea, planters and lemon trees.
  - **Bench:** Mel sits (`.sit`) until she walks.
  - **Fountain:** a coin wish, or the weekly visualisation.
  - **Pigeons:** pecking (CSS); a tap makes one flap off.
  - **Neighbours:** Theo eats lunch on the bench (12–1), Okada strolls 2–3, Juniper reads 3:30–4.
  - **Wall:** Kind words board (moved from the hall; the pennant is back) and the Affirmations board.
- **Trophies** (`trophies.js`): milestone families, each with its own look (shape, colour, emblem), the number on the plinth:
  - Quests: 10, 25, 50 … 2500.
  - App users for Chord, Chico (and Ohayo, Luna once their stats exist): 20, 50, 100 … 10,000.
  - The month's revenue goal (needs `F.revTarget`; checked when the revenue chart has loaded).
  - Sunsama weekly objectives: a rosette per week with all done, plus medals for 5, 10, 25, 50 and 100 done (`F.objDone` / `F.objWeeks`, read from `sunsama://objectives/<day>` for this week and last).
  - 7- and 14-day water and steps streaks (from `F.history`), Maple friendship levels, kind words, harvests (`F.harvestTotal`), journal pages.
  - Stored in `F.trophies`. The newest six stand on pedestals; older ones go into the **trophy book** automatically (or by choice): a page each with a Polaroid, the note and the date, with "Back on a pedestal" when there's room.
  - The first run backfills quietly and Maple mentions the count on entering the hall. New trophies after that get a chime, a flash and Maple.
  - An empty pedestal shows "coming up" progress.
- **Affirmations:** five a day. Claude writes them from this week's Notion plan (`sample`); a built-in kind list is the fallback. Favourites can be kept (`F.affirm`).
- **Fountain visualisation** (`vision.js`), following the weekly-visualisation skill:
  - Reads only the month's theme and the latest Weekly Visualisations entry (for the one-question look-back, only if under 3 weeks old).
  - Six questions, one at a time, with a one-line Claude reflection after each.
  - Then a 150–250 word summary, theme, word and her own actions.
  - On approval: a page in the Weekly Visualisations data source (`ba8f40af…`) with Week, Date, Theme, Feeling Word, Cycle Phase (from "Period day 1" on The Tans calendar) and Actions Pushed. Ticked actions become Sunsama tasks for the coming Monday; a retried save never duplicates them.
  - The manifest adds Notion `notion-create-pages` and Sunsama `create_task`.
- **Home desk:** the personal inbox only. **Routines:** one box per step that starts empty (no doubled tick), and more space above the buttons.
- **Emotion jars:** blobs are flat, slightly lumpy shapes in one colour (no shine, shade or outline), and the jar and lid are hand-drawn with wobbly lines.

### Round 35: beauty week, bedtime, letters, backups
- **Beauty routine:** Mel's week (Mon pore extraction … Sun air shot micro-needling + face mask) is the seed, plus a one-time `fillBeauty()` that fills the existing empty "beauty" list (never over edits; flag `beautyFilled`).
- **Bedtime** (`bedtimeTick` in the 1 s loop):
  - Maple chivvies at 11:00 and 11:30pm (`F.bedSaid`).
  - From 11:45pm to 6am a full-screen night overlay (`#bedLock`) blocks every tap and key.
  - "I really need to get up" skips just that night (`F.bedSkip` = night key).
  - Settings "Stay in bed" (`F.bedLock`, on by default) switches it off for good.
- **Letters** (`letters.js`; private doc "letters"), from the writing desk ("Write a letter" in the journal):
  - **Dear Universe:** Claude writes a warm reply (anything is possible; right place, right time; obstacles removed; things always work out). It arrives 15–45 minutes later as post. Pen-pal context comes from the last three exchanges; replies pending without Claude are written later.
  - **Dear future me:** sealed until the chosen date.
  - Arrivals are announced by Maple and read from the home letterbox (letters before the paper) or the desk. Any letter can be saved to the journal.
- **Backup:** Settings "Download a backup" saves every `fox.*` local copy as one JSON file (the `downloads` capability). The game's real home is the per-user db on claude.ai; this is a spare copy.

### Round 36: quests tick off in Sunsama
- Finishing a quest that came from Sunsama (`t.source === "sunsama"`, not already completed there) calls Sunsama `mark_task_as_completed` with `{taskId, finishedDay: today}`. Early quests pulled from tomorrow are marked done on the day Mel did them.
- Anything that fails waits in `F.sunsamaTodo` and is retried every 3 minutes (a quiet flash at most every 30 minutes). Quests Mel adds in the game ("x…" ids) stay game-only.
- The manifest adds Sunsama `mark_task_as_completed`.

### Round 37: routine bonuses
- Every routine on the board earns coins (`routineCoins` in core.js): +1 per checklist step and +5 for finishing a routine for the day (a weekly routine's one step counts as finishing it). Each pays once a day (`S.rCoins`), so untick and re-tick earns nothing extra. A workout routine on the board earns the same way.

### Round 38: Hestia "Last done"
- A fourth tab in the cleaning cupboard. Each item: `H.lastDone [{id, name, last, every}]`, seeded with aircon servicing (90 days), our sheets (7) and Evan's sheets (7). "Done today", a date picker for any past date, and how often (none, weekly … yearly) with due and overdue badges. Add and remove items (Undo).
- Saved in the hestia doc. Chat action `last_done` {what, date?} logs a job (and adds it if it's new).

### Round 39: the bank, and a re-laid town square
- **Square:** the town hall moved to about 11 o'clock (`translate(-90 0)`, door [170,180]); the **bank** is at about 1 o'clock (door [380,178]). The library moved down to 9 o'clock (`translate(-350 96)`, door [85,368]) and the well to [196,414]. Paths, obstacles (paths.js) and NPC wander points were updated to match.
- **The bank** (scene `bank`; `bank.js`, private doc "vaults", merged by jar id, local copy):
  - Five tall glass vault jars along the back wall in arched niches, each a savings goal with a label, goal, markers every N, jewel colour (8 jewels) and amount.
  - Tap a jar: set it up or change it, add savings (jewels pour in, the level rises, the brass cap drops: sounds `jewels` and `cap`), take some out, empty it (Undo) or remove the vault (Undo). History is listed.
  - A full jar sparkles; Maple announces it, and a trophy is earned each time a jar fills.
  - Opal the banker (9–5:30, lunch 12:30–1:30) stands at the counter, which shows every vault at a glance with a total.
  - Chat action `save` {vault, amount}. Places "bank", "vaults" and "savings" walk there.
- A foreground layer (`#fore`, after `#actors` in the world SVG; `foreArt(scene)` in scenes.js) draws things characters stand behind. The bank counter's front panel and brass arch live there, so Opal (now at [260,500]) stands behind the counter instead of on top of it.

### Round 40: the vineyard, the wine shop, workers, level buttons
- **Level UI:** buttons, notes and panel headings no longer tilt (`transform:none` overrides at the end of game-ui.css); the torn-tape button edge is now symmetric. The `#earn` flash is a pill toast above everything (z-index 40). While a panel is open it drops to the bottom of the screen, so it never covers a panel title.
- **The vineyard** (outdoor scene `vineyard`, east of home base over a footbridge; art in `src/art/vineyard.js`, logic in `src/game/vineyard.js`, state in the game save `F.vine`):
  - Three trellis rows of three vines (row 1 starts trellised). Tap a vine (`data-vine="r-i"`) to plant a red or white cutting, water it, and pick it when ripe: 6 hours, 3 bunches, and the vine fruits again after another watering.
  - The stall sells cuttings (10), trellises (25) and barrels (40, up to 3).
  - The barrel shed: 3 bunches make a barrel. Red takes 4h, rosé 2h, white 3h; sparkling takes 3h plus a 2h second fermentation. Name the wine when you bottle it (6 bottles into the cellar).
  - A playground (swings, slide, seesaw): tapping one sends Evan to play there (he comes along in the daytime). Pip plays there from 4:30 to 5:30pm.
- **The wine shop** (room `wineshop`): stock the shelves from the cellar and set prices. The honesty box collects customers' coins. Standing at the counter means Mel is serving: footfall ×3 and coins go straight to her (counter front drawn in `foreArt`). The tasting room pours glasses at a quarter of the bottle price; the chalkboard says nibbles are coming soon, since the food menu is still to be decided with Mel.
- **Customers:** `sellTick` runs every minute and on load, catching up to 12 hours. The shop is open 10am–10pm; evenings count ×2, lunch ×1.3 and weekends ×1.5. Each villager whose routine puts them in the shop or vineyard adds 40%. Busyness is read from the routines minute by minute (`whoAt`), on the game clock.
- **Workers:** Marco (8–6, lunch in the tasting room) and Ines (9–1, 2–5:30) work the vines. While either is on shift, thirsty vines get watered (picking stays Mel's). Celeste minds the shop counter (11–3, 3:30–9:30); while she's on, footfall doubles and her takings go in the honesty box.
- **Evening tastings:** Theo, Opal, Bo, Juniper, Okada (weekdays) and Hana (weekends) sit in the tasting room in the evenings.
- Places "vineyard", "vines", "barrels", "wine shop", "honesty box", "tasting room" and "playground" walk there.

### Round 41: label spacing, the pond moves down, playground swings
- `test/labels.mjs` (dev build) visits every scene through the dev-only `window.__mapleScene` hook. The stub sets `window.__mapleDevStub`; the real game has no hook. It reports washi labels closer than 14 to another label, closer than 8 to another drawing, or off the map edge. `tapeLabel` now clamps itself inside the map, and door labels sit 34 below the door's foot.
- Spacing moves: hall revenue chart D→[316,266]; Chord press B→[370,446]; home fridge H→[318,250]; Mel's wardrobe B→[350,306]; Evan's balloons E→[292,250], cars C→[110,592]; courtyard pedestals are shorter (trophies 56), labels shortened to 14 characters at size 9, and placed at P/S/U x 124, Q/T/V x 396 (rows 296/448/600). Its exit label "Town hall" sits below the archway.
- Home base: the pond moved down 62 (centre [408,566], obstacle [336,534,480,598], lanterns follow), the stream now feeds it lower, and the vineyard footbridge/gate moved to [490,470], well clear of the washing line.
- The playground swings each swing from their own hook (`.pswing`, per-seat transform-origin) instead of the tree swing's pivot.

### Round 42: subtasks as a checklist
- `splitNotes(html, subtasks)` (sunsama.js) turns a Sunsama task's notes into structured subtasks: Sunsama subtasks, plus any checklist (`data-type="taskList"`) in the notes. A bold-led paragraph whose text matches a subtask's title (ignoring "[Inbox]"-style prefixes) starts that subtask's details, and the bullets under it go with it. Headings sitting over subtask sections only are dropped; everything else stays as plain notes. Quests now carry `subtasks: [{id?, title, done, est, info[]}]`; the old "Subtasks:" text list in notes is still read for plans saved earlier.
- Ticks: `F.subDone[taskId] = {at, s: {key: done}}` (forgotten after 21 days) wins over Sunsama's last word. Ticks on real Sunsama subtasks are queued in `F.subTodo` and sent with `mark_subtask_as_completed` / `mark_subtask_as_incomplete` (added to the manifest), retried every 3 minutes like quest completions.
- The notebook shows a progress bar and a checklist. The next one is marked "up next" and opened to its details; the others open on tap, and done ones fold under "Done". Links render as named chips ("Doc ↗", "Gmail ↗", "Open ↗"), and "Label: url" lines become a chip named after the label. The quest note shows "Up next: …" with the count.

### Round 43: Mel's room rearranged
- Bed A→[262,300], centred under the window. Wardrobe B→[72,262], in the top-left corner against the wall. Routines board N→[406,132].
- Maple's basket follows the bed: `MAPLE_BED` (world.js) = bed + [110, 6], used by both the room art and core's sleep spot.
- The window's label sits on the wall to its left (the headboard is below it), and "To the house" is at y 296.

### Round 44: vineyard pictures
- `src/art/wine.js` holds hand-drawn panel pictures:
  - `vineCloseup(vn, growth, trellis)`: no trellis, an empty spot, a thirsty vine (drooping leaves and water drops), flowers, then green bunches that swell and ripen to purple or gold with a sparkle.
  - `barrelPic(phase, col, label)`: empty, fermenting (an airlock with rising bubbles), ready for bubbles, bubbles (bottles resting), ready (sparkle), with a chalk plaque naming the style. `stageStrip` shows the steps with the current one marked.
  - `bottleArt(type, h)`: a shouldered red, a pink rosé, a slim white flute, and sparkling with gold foil.
  - `glassArt` and `stallIcon`.
- Barrels sit in cards (picture on the left, stacking on narrow phones). Wines on the shelves, in the cellar and in the tasting room are spaced cards with their bottle or glass. Stall items have icons.

### Round 45: weekly review, tasting room menu
- **Weekly review** (`src/game/review.js`): a scrapbook desk in the town hall (station `review`, W [268,420], furniture `scrapbook`). The page covers the week Monday to Sunday:
  - quests per day as bars, with the best day and coins
  - routines kept as day dots (`weekRoutines` in routines.js)
  - trophies earned this week
  - savings added per vault, and any vaults filled
  - journal pages (`journalSince`) and letters (`writtenSince`)
  - steps, water and harvests from `F.history`
  - this week's Sunsama objectives with ticks (`read_resource sunsama://objectives/{day}`)
  - next week's three priorities, sent to Sunsama with `create_weekly_objective` {title, weekStartDay: next Monday} (added to the manifest)
- The review is kept in `F.reviews[weekStart] = {at, priorities, sent[]}` and pays 15 coins the first time each week. Past weeks fold out. From Friday 2pm and over the weekend, Maple mentions it once a day until it's done. Places "weekly review", "review" and "scrapbook" walk there.
- **Tasting room menu** (`DISHES` in vineyard.js, `dishArt` in wine.js): ten small plates, stocked in batches.
  - From the kitchen, for coins: cheese board, bread, olives.
  - From the garden, out of `F.inv` crops: carrot cake, grilled corn, berry tart.
  - From Hana's market, out of `F.inv` treats: dumplings, honey toast, fish, apple slices.
- `v.menu[id]` counts the plates. Food on the menu adds 25% footfall, 60% of glasses sell with a plate, and now and then someone comes in just for a bite. `v.plates` and `today.plates` count them. The chalkboard reads "and small plates".

### Round 46: the kitchen, tapas of the day, where ingredients come from
- **Kitchen** (INNER room `kitchen`, parent `wineshop`; door station `kdoor` on the shop's east wall K [480,390]; its way out is the bottom mat). Logic is in `src/game/kitchen.js`; state is `F.kitchen = {larder, oven, press}`.
  - **Larder:** shows its stock, and can bring kitchen goods in from the backpack (one at a time or everything).
  - **Oven:** 1 flour makes 2 loaves in 1 hour.
  - **Cheese press:** 2 milk make 1 cheese in 3 hours.
  - **Stove:** small plates (`DISHES`: bread, olives, cheese board, dumplings, honey toast, fish, apples, each from larder ingredients) go to `v.menu`. The **tapas of the day** (`TAPAS`, nine garden dishes, 6 plates a batch) is chosen once a day; it can be changed until the first batch is cooked. It's stored as `v.tapas = {day, id, plates, cooked}`.
  - The wine shop's chalkboard names today's tapas (drawn in `roomArt`).
- **Sales:** tapas sell first (65% of plates), only on their own game day, and bring 1.4× footfall. At closing (10pm), or on the next tick after the day turns over, `staffDinner` gives leftovers to Marco, Ines and Celeste. They leave olives, eggs and flour in the larder, and Maple says so (`v.staffNote`).
- **Backpack:** kitchen goods show a "to the kitchen" chip. Items of the new kind `ingredient` (flour, cheese, olives, milk) go to the kitchen when tapped; food can still be fed to Maple. `toKitchen` sends all of one item.
- **Ingredients:**
  - New crops tomato (6h), potato (8h) and pepper (6h), with seeds at the market.
  - Hana's new **Deli** tab: flour 3, cheese 9, olives 5.
  - A **goat** (Animals tab, 30; eats goat feed or a carrot) gives a bottle of milk when fed once grown.
  - The **olive tree** (vineyard stall, 30; planted by the path at [250,262]) gives 2 jars of olives every 8 hours.
  - Eggs come from hens, as before.
- Kitchen dish buttons use `data-dish`, not `data-id`: core's market handler claims every `.item[data-id]` in the panel.

### Round 47: gentler economy, storybook seasons
- **Target:** about 80 coins a day from real life (quests ~33, breaks, steps, routines, chores; plus 15 for the Friday review). Once set up, the vineyard and kitchen earn about as much again. With 6–7 tasks a day, buying everything takes about 5–6 weeks; the full price list adds up to about 4,700–5,000.
- **Vineyard** (`vineyard.js`):
  - `GROW` is 8h.
  - `STYLES`: red 10h/18, rosé 6h/15, white 8h/16, sparkling 8h+5h/26.
  - `SHOP`: cuttings 20, olive tree 150, trellis 80, barrel 150 × barrels owned (`shopPrice`), terrace 600 (`v.terrace`, ×1.3 footfall, pergola art).
  - Sale rates per minute × footfall: bottle .0012, glass .001, plate alone .0006.
- **Quest boost:** `questBoost(F, QUEST_BOOST)` runs when a quest is done. It moves the clock forward on growing vines, fermenting barrels, the oven and the cheese press, so finishing tasks makes the vineyard faster.
- **Price ladder:**
  - Tools: can 60, compost 150, sprinkler 300.
  - Runs: 80, 180, 350.
  - Animals: chick 25, rabbit 35, goat 150.
  - Keepsakes: sandpit 150, truck 80, headphones 120, hammock 250, Evan's treehouse 800 (drawn at home base).
  - Decor: ×1.5.
- **Seasons** (`SEASONS`, `seasonOf(day)` in items.js): spring Mar–May, summer Jun–Aug, autumn Sep–Nov, winter Dec–Feb.
  - Seeds carry `seasons`, and the market only sells what's in season. New crops: pea (4h, spring), pumpkin (24h, autumn), leek (8h, winter).
  - Every `TAPAS` dish has seasons. The stove lists in-season dishes only (`inSeason`); there are 13 tapas in all.
  - `body.season-*` changes the tree colours (and the grass in light mode).
- **Grape harvest festival** (`FESTIVALS` id `harvest`, early October, `vineyard: true`): bunting in the vineyard, a Maple line, and +1 bunch on every harvest.

### Round 48: staff take over the chores, renaming, tableware
- **Staff** (`v.help`; each can be switched off in the staff card at the shop counter, "Your staff" in `counterPanel`). Defaults are all on except `fetch`.
  - `pick`: Marco and Ines pick ripe vines while on shift (inside `sellTick`; the harvest-festival bonus comes through as `opts.harvest`). They still water.
  - `barrels`: Marco fills empty barrels. Red grapes make red wine, white grapes make white. Rosé and sparkling are only made when Mel fills a barrel herself. Mel still names and bottles every wine.
  - `stock`: Celeste moves the cellar onto the shelves while she's in the shop.
  - `cook`: **Pilar** (new NPC; in the kitchen 10am–2:30pm and 4–9:30pm, on a break in the tasting room between). `cookTick` in kitchen.js runs from `vineTick` while she's in the kitchen. She:
    - takes out loaves and cheese, and restarts the press and oven (bread while there are fewer than 3 loaves),
    - picks the dearest in-season tapas the larder can make (if Mel hasn't picked one),
    - cooks another batch when fewer than 2 plates are left,
    - tops small plates up to 2+, keeping back enough for one more batch of tapas.

    Her last 4 notes (`k.log`) show in the stove card. Maple reads her line out only when Mel is in the kitchen.
  - `fetch`: Pilar moves kitchen goods from the backpack into the larder.
  - The day's tallies are in `v.today.picked`, `filled` and `stocked`.
- **Names:** `v.names = {vineyard, shop}`, set in the same card (`rename`). `vineyardName(F)` and `shopName(F)` feed the scene names and the map tape labels. The labels drop "The" and are cut at 16 characters (`tag` in art/vineyard.js).
- **Tableware:** `drawTableware()` runs in the frame loop, in the wine shop only. Each seated villager (`act: "sit"`) gets a glass of the open wine and a plate (tapas first, otherwise a small plate from the menu) on the nearest table. They're drawn in `#tableware` inside `#sceneArt`, and redrawn only when the key changes.

### Round 49: path from Makers' Lane to the vineyard
- The lane's centre path now runs down to the bottom edge. It ends at a vine arch, `toVineL` (door [262,622]). The lamp that stood on the path moved to [222,572].
- The vineyard has a path down from the top edge at x 290 to the main path, starting at a matching arch, `toLaneV` (door [290,16], label "Makers' Lane").
- New `BRIDGES` entries `lane.vineyard` and `vineyard.lane`, and new arrival points `lane>vineyard` [290,72] and `vineyard>lane` [262,586]. `nextHop` routes through them automatically.

### Round 50: subtasks pay
- `subTick` pays the first time a subtask is ticked in the village. `F.subDone[taskId].paid[key]` records it, so unticking and re-ticking doesn't pay again.
  - Inside a treadmill batch (`isTreadTask`), each subtask used to be a task of its own, so it pays like a quest: 5 coins, 1 xp and the growing boost. It doesn't count towards the quest totals.
  - Any other subtask pays 1 coin.
  - The parent quest still pays its usual 5 when it's marked Done.
- Subtasks ticked directly in Sunsama don't pay. Only ticks made in the village do.

### Round 51: hens eat three meals
- A grown hen (`kind: "chick"`, grown) eats breakfast (before noon), lunch (till 5pm) and dinner (after 5pm). `a.fedMeal` records which meal she last had, and she lays an egg after each one, so up to 3 a day at 3 bags of chick feed.
- The clover meadow's "a meal lasts two days" rule doesn't apply to hens: they still come to every meal.
- Chicks, bunnies and goats still eat once a day (otherwise a chick would grow up in a day).

### Round 52: Ma Ma's orchard and flower farm
- **Screens.** Two new outdoor screens, `orchard` and `flowers` (in `OUTDOOR`), plus an interior `cottage` (in `ROOMS`).
  - Home's top-left arch `toOrchard` leads to the orchard. The orchard has a gate home (`toBaseO`, east) and an arch to the flower farm (`toFlowers`, west). The flower farm's way back is `toOrchardF`.
  - The new `ARRIVE` entries are `base>orchard`, `orchard>base`, `orchard>flowers` and `flowers>orchard`.
  - Obstacles are in `paths.js`.
  - Art is in `src/art/orchard.js`: `orchardArt`, `flowerFarmArt`, `orchardGate` for home, `potsIn(scene)`, and `treePic`/`flowerPic` for the cards. The cottage shell is in interiors.js, and its furniture (`grannybed`, `tv`, `kitchenette`, `teatable`) is in `furn`.
- **Catalogue** (`src/data/orchard.js`):
  - 9 fruit trees, 8 bed flowers and 5 bushes, each with its seasons.
  - Trees take 24h to grow, then their first fruit 12h later, then fruit daily.
  - Beds take 12h to grow and rebloom after 16h; bushes take 24h and rebloom after 24h.
  - Spots: 12 trees in 3 rows of 4, 12 beds and 4 bushes.
- **Logic** (`src/game/orchard.js`). State is `F.orch = {trees, beds, bushes, stock, tin, lastTick, today, tea}`, and placed pots are in `F.pots`.
  - `stateOf` gives a spot's stage: empty, growing, budding, ripe, or faded once out of season.
  - `plant` buys and plants in one go, on an empty or faded spot.
  - `orchTick` runs every second from core's `orchardTick`. Ma Ma picks anything ripe from 7am to 7pm into `stock` (fruit ids, and `stem:<flower>`).
  - Villagers buy from the stock from 9am to 6pm at about 0.0016 a minute (×1.5 at weekends), and the coins go in `tin`.
  - `orchardArrive` hands over the tin and has Ma Ma say hello. Between 3 and 4pm she invites Mel in for tea.
  - The farm shop card has Fruit and Flowers tabs. Fruit can be taken one or all at a time. A bouquet takes 3 stems and a pot 2. When the shop's out, a fruit costs its sell price + 1, a bouquet 8 and a pot 10.
  - Items are generated in items.js:
    - fruit is `kind: "food"` with `fruit: true` (the apple is the market's apple),
    - bouquets are `bq_<flower>` (`kind: "bouquet"`),
    - pots are `pot_<flower>` (`kind: "pot"`).

    Their icons are made from the catalogue colours in icons.js.
  - Bouquets: `giveBouquet` gives to the nearest villager within 170px (or Evan), and Ma Ma has her own lines. Counts are kept in `F.bouquets`.
  - Pots: the `potPanel` card places one in the window box or hanging basket at home, the pot outside the wine shop, or the vase in Mel's room (`POT_SPOTS`).
  - Tea: `haveTea` works once a day while Ma Ma's in the cottage, for 3 coins and 1 xp.
- **Wine shop fruit crate:** `v.fruit`. `stockFruit` moves all of one fruit from the backpack into it, the crate shows in `shelfPanel`, and `sellTick` sells fruit at its `sell` price.
- **Ma Ma** (NPC `mama`):
  - Looks: curly black hair (`hairStyle: "curly"`), a batik top and trousers (`look.batik` is the motif colour), and a sun hat (`look.hat`, drawn over any prop).
  - Weekday routine: the orchard 7–11am (watering), the flower farm 11am–1pm, her cottage 1–4pm (tea at 3), the flower farm 4–6pm, then the cottage with the TV.
  - She's also in town 9:30–11:30 on Saturdays, at the vineyard 4–5:30pm on Tuesdays and Thursdays, and at Mel's home 3–5pm on Sundays.
  - Routine slots now take `dow: [0-6]` (`slotNow` in npcs.js and `whoAt` in vineyard.js).
- **Gong Gong** (NPC `gonggong`, Mel's grandpa):
  - Looks: `tall`, fair, short grey hair, round gold glasses (`look.specs` is the frame colour, drawn on top of any prop).
  - At home he wears a white singlet and berms (`look.shorts` draws short trousers over bare legs). Going out, the slot `look: OUT` swaps in a pale shirt and long trousers. Any routine slot can now override clothes with `look`.
  - Routine: TV on the cottage sofa, the orchard 9–11:30am and 5–6pm, the flower farm 1–2pm, and tea at 3 on the other side of the table.
  - He goes to town on Mondays and Saturdays, the vineyard on Wednesdays, and Mel's home at the weekend.
- Villagers' hats come off indoors (`makeNode` drops `look.hat` when the scene isn't outdoors). The cottage has a two-seat sofa in front of the TV, where the grandparents sit in the evening.
- **Farm shop rework (Mel's call).** Fruit and flowers come only from Mel's own trees and beds, and they're free: nothing is bought there. The shop has three tabs:
  - **Plant**: `plantAny` buys and plants in the first empty or faded spot of that kind, and shows how many free spots there are.
  - **Fruit** and **Flowers**: only what Ma Ma has picked.

  The shop opens on Plant until something's planted. Tapping a spot still plants directly.

### Round 53: guests order when they sit down
- Mel noticed that someone "in for a tasting" didn't open a bottle: sales were only the per-minute chance in `sellTick`. Now `serveGuest` (vineyard.js) runs from core's `drawTableware` as soon as a villager sits in the tasting room while Mel's there:
  - They get one glass from the open bottle, or a fresh bottle is opened (5 glasses).
  - 6 times in 10 they also get a plate (`servePlate`, shared with `sellTick`).
  - The money goes to the honesty box, or straight to Mel when she's serving.
- `S.served["<npc>:<slot key>"]` records the order, so each sitting orders once. The tableware shows exactly what each guest ordered. Pilar's break doesn't count as a customer.
- Away from the shop, sales are still the background chance in `sellTick`.

### Round 54: orchard workers, visitors and tours; Penny; writing tasks
- **Tours** (`src/game/tours.js`, worked out from the date so every screen agrees):
  - Weekends: four tours at 10:00, 11:30, 2pm and 4pm, 45 minutes each. The guide rotates through Ma Ma, Gong Gong, Farid and Mei, and the group is 3–4 villagers picked from `VISITORS`.
  - Darren leads one at 5:45pm on Tuesdays and Thursdays.
  - The group spends the first half among the trees and the second half at the flower beds.
  - `tourSlot` and `visitSlot` override `slotNow` in npcs.js. The guide's act is `guide`, with `actLines.guide` for each guide.
  - Drop-ins (`visitsOn`): on weekdays one villager visits the orchard at lunch and one the flower farm after work; at weekends one visits the flower farm at lunch.
- **Fees:** `TOUR_FEE` is 4 a person. `orchTick` pays each finished tour into `o.tin` once at least 3 things are planted, records it in `o.toursPaid` and counts it in `o.today.tours`. The farm shop shows today's tours (`tourLine`). Arriving mid-tour gets a line from Maple, and a tour finishing while Mel's there is announced.
- **Workers:** `farid` works the orchard and `mei` the flower farm, 8am–5:30pm daily with lunch on site.
- **Penny fix:** a tap on a speech bubble also reaches the person under it (`elementFromPoint` after hiding the bubble), so a bubble no longer blocks a messenger.
- **Writing tasks:** `isWriting(t)` in world.js. Any writing (write, draft, blog, newsletter, copy, caption, script, outline, journal…) goes to Fresh Pages → writing desk, ahead of business keywords and planned places. Only treadmill batches and home-base outings come first.

### Round 55: gifts for the grandparents, the field and lake, the river
- **Gifts** (`tab: "family"`, `to: "grands"`):
  - kueh lapis 5, ondeh-ondeh 4, ang ku kueh 4, mooncake 12 (autumn only, through the market's existing season filter), bird's nest 18, chicken essence 10.
  - `giveGift` gives to whichever of Ma Ma and Gong Gong is nearest in the scene. If neither is there, it says where they are. Counts go in `F.fam.gifts.mama` and `F.fam.gifts.gonggong`.
  - Icons are in icons.js.
- **The field** (OUTDOOR `field`, art in `src/art/field.js`):
  - A lake with two swans gliding (SMIL `animateTransform`), reeds, a bench, a picnic blanket and basket, and a football pitch.
  - Gates: the orchard's top arch `toFieldO` ↔ the field's `toOrchardN` (bottom), and the town's west arch `toField` ↔ the field's `toTownF` (east).
  - Spots, handled by `fieldSpot` in core:
    - `lake`: feed the swans once a day (`S.swans`), 1 xp.
    - `picnic`: Mel sits. A picnic from the backpack is eaten here for 4 xp, with Evan.
    - `pitch`: a kickabout with Evan (`S.kickabout`, 1 xp a day); Pip asks for a pass.
  - Evan comes along in the daytime (`evanHere`, `EVAN_SPOTS.field`), and Mel can sit there (`mel.sitting` kept in the field).
- **Field visits** (`fieldVisits` and `fieldSlot` in tours.js, after tours and visits in `slotNow`):
  - two picnickers 12–1:30pm,
  - one villager feeding the swans 5:30–6:30pm,
  - Pip playing football after school, and on weekend mornings and afternoons,
  - Ma Ma and Gong Gong strolling round the lake on Friday afternoons and Sunday mornings.
- **River:** the field's river leaves the lake's east side and runs south-east off the bottom edge at x≈380. In the orchard, `orchardRiver` enters at the top (x 380) and flows east off the right edge at y≈70, into the home screen's river along the top.
- **Garden yields:** each crop now gives several per harvest (`CROPS[*].yield`: tulip 2, sunflower 2, carrot 3, corn 3, tomato 3, pepper 3, leek 3, pea 4, potato 4, strawberry 5, blueberry 5, pumpkin 2), and seed cards show it.
  - Per-piece sale prices dropped (corn 4, carrot 3, potato 2, strawberry 4, pumpkin 10…), so a whole harvest sells for only about 1.3–1.5× what one piece used to. The real gain is ingredients for the kitchen.
  - `CROPS[*].ns` is the plural, for Maple's harvest line.
- More seasonal gifts for the grandparents: bak kwa 10 and pineapple tarts 8 (spring), rice dumplings (`bakchang`) 6 (summer), Christmas log cake 14 (winter). The market's dumpling stays a treat for Maple.
- Pip's weekday football in the field is 3:30–4:30pm, so his playground slot at the vineyard (4:30) still happens.
- **Chalkboard menu:** the wine shop's chalkboard is a station (`menu`, kind `chalkmenu`: a transparent hit area over the board painted in interiors.js). It opens `menuPanel` (vineyard.js), which lists only what's available now, with prices: today's tapas, small plates, wines by the glass and by the bottle, and the orchard fruit crate.
- **More tasting-room regulars** (`TASTINGS` and `tastingSlot` in tours.js, last in `slotNow`'s overlay chain):
  - Afternoons: Auntie Lin daily, Okada (weekdays), Juniper and Bo (weekends), Hana (Mon/Wed/Fri), and Ma Ma and Gong Gong at 4:30pm on Saturdays.
  - After work: Ines 5:30, Marco 6:00, Farid 6:45, Mei 7:00.
  - Darren on Friday nights at 8pm.
  - The tasting room now has a third table (`cafetables` draws three; `drawTableware` knows them). Seats never double up in time.
  - The honesty box moved up (H [96,420]) to clear the new table's label.
- **More tasting-room regulars** (`TASTINGS` and `tastingSlot` in tours.js, last in `slotNow`'s overlay chain):
  - Afternoons: Auntie Lin daily, Okada (weekdays), Juniper and Bo (weekends), Hana (Mon/Wed/Fri), and Ma Ma and Gong Gong at 4:30pm on Saturdays.
  - After work: Ines 5:30, Marco 6:00, and the orchard's farmhands Farid 6:45 and Mei 7:00.
  - Darren on Friday nights at 8pm.
  - The tasting room now has a third table (`cafetables` draws three; `drawTableware` knows them). Seats never double up in time.
- **Out-of-towners** (NPCs with `tourist: true` and an empty routine: Aiko, Ben, Clara, Dev, Elena, Felix, Grace, Hiro; `TOURISTS` in tours.js). They only ever appear at the wine shop and the orchards:
  - Tour groups are now a couple of villagers plus 1–2 tourists. Each tourist on a finished tour buys one thing from the farm shop stock (a bouquet's worth for stems), paid into the tin.
  - They browse by the farm shop 10:30–11:45am and visit the flower beds 2:30–3:30pm.
  - They take tasting seats in the regulars' gaps: a pair at 1pm, 4pm and 8:30pm, and 11am at weekends (`touristTastings`). Half the time they also buy a bottle to take home (`serveGuest` with `tourist`).
- **Wine shop layout:** the wine shelves stand against the back wall (S [92,238]) and the honesty box is beside the counter (H [206,318]).

### Round 56: tasting regulars and out-of-towners; Sunsama early ticks
- **More tasting-room regulars** (`TASTINGS` and `tastingSlot` in tours.js, last in `slotNow`'s overlay chain):
  - Afternoons: Auntie Lin daily, Okada (weekdays), Juniper and Bo (weekends), Hana (Mon/Wed/Fri), and Ma Ma and Gong Gong at 4:30pm on Saturdays.
  - After work: Ines 5:30, Marco 6:00, and the orchard's farmhands Farid 6:45 and Mei 7:00.
  - Darren on Friday nights at 8pm.
  - The tasting room has a third table (`cafetables` draws three; `drawTableware` knows them). Seats never double up in time.
- **Out-of-towners** (NPCs with `tourist: true` and an empty routine: Aiko, Ben, Clara, Dev, Elena, Felix, Grace, Hiro; `TOURISTS` in tours.js). They only ever appear at the wine shop and the orchards:
  - Tour groups are now a couple of villagers plus 1–2 tourists. Each tourist on a finished tour buys one thing from the farm shop stock (a bouquet's worth for stems), paid into the tin.
  - They browse by the farm shop 10:30–11:45am and visit the flower beds 2:30–3:30pm.
  - They take tasting seats in the regulars' gaps: a pair at 1pm, 4pm and 8:30pm, and 11am at weekends (`touristTastings`). Half the time they also buy a bottle to take home (`serveGuest` with `tourist`).
- **Wine shop layout:** the wine shelves stand against the back wall (S [92,238]), the honesty box is beside the counter (H [206,318]), and the chalkboard is the `menu` station.
- **Orchard hedge:** `hedgeRow(gap)` leaves the path to the field open behind the arch (x 200–300).
- **Sunsama early ticks.** Sunsama lists a task on any day it's worked on, so a later day's task Mel started early came back in today's pull and opened as a quest.
  - Each quest now keeps `day` (Sunsama's `scheduledDate`). `pullSunsama` returns `{tasks}` for that day and earlier, and `{ahead}` for tasks scheduled later. Only `tasks` reach the boards.
  - `creditAhead`: an ahead task that's completed pays 5 coins, 1 xp and a quest count once, and records `F.early[id] = its day`. On that day `creditDone` marks it done without paying again.
  - `paySunsamaSubs`: subtasks ticked in Sunsama, on today's tasks and ahead tasks, pay like village ticks via the shared `paySub` (5 in a treadmill batch, else 1). They're recorded in `F.subDone[task].paid`.
  - The first run only records what's already ticked (`F.subBaseline`), so nothing pays retroactively.
  - The stub's `?ahead=1` adds such a task, for the test.

### Round 57: busy weekends: families, roundabout, Sunday market, field fair
- **Busier wine shop.**
  - Background rates are up about 1.6×: bottle .002, glass .0016, plate alone .001, fruit .0018 per minute × footfall.
  - Out-of-towners take more tasting seats: weekdays at 12, 1, 2:30, 4, 5 and 8:30pm; weekends also at 11 and 4:30.
- **Tourist families** (`FAMILIES` and `familyVisits`/`familySlot` in tours.js; NPCs with `tourist: true`, and the kids also `kid: true`): parents Sam, Priya, Jonah and Mia, kids Lily, Max, Noah, Zara, Ollie and Ava.
  - The kids run round the vineyard playground while a parent watches.
  - One family on weekday afternoons (3:30–5pm). At weekends it's busy 10am–12:30 and 12:45–5:30pm.
  - On market and fair days two families go to the field first.
- **Roundabout** at the vineyard playground (`pround`, turning slowly), a nod to Swings & Roundabouts; `playground()` handles Evan on it.
- **Field events** (`eventOn` and `eventNow` in tours.js; `eventSlot` comes first in `slotNow`):
  - Stalls stand in a row along the top of the field (`STALL_SPOTS`, six places; each stall's `at` says which). Spots are `mstall0`–`mstall5`; `stallAt(day, hm, i)` says which stall stands there now, and `core.js` routes the tap by its `kind`.
  - The **Sunday farmers market** runs 8am–1pm every week. Stalls: Elena (cheese and olives, 0), Felix (honey, 1), **our wine stall** (2, `kind: "wine"`, minded by Ines), **Ma Ma's fruit and flowers** (3, `kind: "orchard"`), Grace (flower crowns, 4) and Dev (bakery, 5). Ordinary stalls sell with `buy()`.
  - The **field fair** runs on the last Saturday of the month, 10am–4pm. Hiro's kites and Aiko's face painting are activities for Evan (3 coins: `fairActivity`); Ben has lemonade and apples, and Clara has snacks.
  - The art draws bunting and the event's name along the top, the stalls, a second picnic blanket, and kites at the fair. The pitch stays.
  - Shoppers come in two waves of 4 (villagers, spare out-of-towners, Sam and Priya; never anyone on a tour). They browse along the stalls, then in the second half of each wave two of them sit on the picnic blankets (`PICNICKERS`). Pip runs about.
  - Stall keepers are never picked for tours or tasting seats that day; Ma Ma doesn't guide Sunday tours.
- **Wine stall:** it sells from the shop's own `v.shelf` (stock is shared). In `sellTick` the market adds bottle .012 and glass .008 per minute while it's open. Standing at the stall (`serving()` covers the field stall on market days) triples that and pays Mel directly (`opts.stall`). `stallMarketPanel` lists the shelf.
- **Ma Ma's market stall** shares the farm shop's `o.stock`: `shopPanel(F, today, tab, true)` is the market mode (Fruit and Flowers tabs only, no Plant tab), still free for Mel. While the market's on, `orchTick` sells from the stock at .02 a minute (about six things a morning) into Ma Ma's tin (the farm shop's own 9–6 rate is replaced during those hours).

### Round 58: the market moves up top, Ma Ma's market stall, the tour sign
- See Round 57 for the stall row along the top of the field (`STALL_SPOTS`, `stallAt`), picnickers and Ma Ma's market stall.
- **Tour sign** in the orchard (`toursign`, by the path up to the field): `tourBoard(F, today, hm)` in orchard.js lists today's tours (time, guide, who's signed up with visitors marked, the fee, "on now"/"done"), or the next day with tours if today has none left. Chat can go there ("tour sign", "tours").
- The field arch label moved to (318, 178) and the right-hand lamp to x 334 to make room.

### Round 59: market specials, eight stalls, undo for every purchase
- **Eight market stalls** along the top (`STALL_SPOTS`, 60 apart, narrower stalls, labels staggered high/low; keepers stand in front of their table):
  - 0 Cheese (Elena)
  - 1 Honey (Felix): honey, honeycomb, beeswax candle, honey toast
  - 2 Produce (Clara): `produce: true`, the vegetables and berries whose seeds are in season, priced at sell + 2 (`stallItems`, `stallPrice` in core.js; `buy(id, price)` takes a price)
  - 3 Our wines (Ines)
  - 4 Ma Ma's
  - 5 Soap (Grace): lavender soap, rose and oat soap, little duck soap, sugar scrub, flower crowns
  - 6 Craft beer (Ben): pale ale, stout
  - 7 Bakery (Dev)
  - The fair's four stalls moved to places 2–5.
- **Market specials** are `tab: "market"` items, so they're never on Hana's shelves. They're gifts:
  - `to` can be `"family"` (Evan, Darren, Ma Ma or Gong Gong), `"grands"`, one person, or a list. `giveGift` hands the gift to whichever suitable person is nearest.
  - `says: {evan, darren, mama, gonggong}` gives each person their own line.
  - `giftNames(to)` writes "for Darren or Gong Gong" and so on in the shop, the stall and the backpack.
- **Undo for purchases, game-wide:**
  - A capture-phase click listener snapshots `F` (as JSON) before every tap. If the tap spent coins, `undoable` offers to restore the snapshot in place, so module references to `F` stay valid.
  - The bar shows the last `flash` text and the coins spent.
  - Skipped when the tap already offered its own undo (`undoMark`) or the coins went out as a chore refund (flash starting "-").
- **Roundabout moved** into the playground between the swings and the slide (`pround` door [188,598]; the art is the old drawing inside `translate(-282 82)`, label above it). It used to sit where the harvest bunting crosses.
- **The "mosquito" fix:** the roundabout's spokes used `animateTransform type="scale"` around the SVG origin, so the mirroring swept them across the whole vineyard. They now scale inside a `translate(470 498)` group, so they turn in place.

### Round 60: market keepers move about
- `keeperPose(st, day, hm)` in tours.js: every 30 minutes each keeper picks behind / behind / front / sit / chat / wander (seeded by day, keeper and half-hour). The first half hour everyone is behind their stall setting up.
  - `keeperSlot` turns the pose into a slot (`glide: true`). The places are: behind at [x+3, y-9]; in front at [x+9, y+9]; sitting on the crate at [x-17, y+7]; chatting on the path beside the next stall at [x±30, y+48]; wandering `FIELD_WALK`.
  - `keeperAway` is true for chat and wander. The stall panel and the tap line then say it's on the honesty tin.
- `glide` slots (npcs.js): when a new slot in the same scene starts, the NPC walks there in a straight line instead of popping into place.
- **Stall tables as depth-sorted props:** `stallFront` (art/field.js) draws the table and goods. core.js `stallFronts()` adds them to the `#actors` ordering at y = table bottom − 1 (with `pointer-events: none`), so anyone standing behind a table shows from the waist up. The `.sfront` nodes are removed when leaving the field or when the event ends.
- `.npc.act-sit` styling now only applies when the NPC isn't walking (`:not(.walk)`).

### Round 61: the foreshore, Mel's family, Mum's exercise class, family paddling
- **The foreshore** (`shore`, art/shore.js), modelled on the Mandurah foreshore. It sits west of the field and north of the flower farm.
  - The sea takes the west third, with three dolphins surfacing on SMIL loops and a far-off paddleboarder.
  - Then a strip of sand with the **Dolphin bench** (`dolphins`: Mel sits; mornings, once a day, dolphins and a little xp) and the jetty with the **paddleboard rack** (`suprack`).
  - The boardwalk, Norfolk pines, two lamps, and two houses: **Mum and Dad's** (`mumdad`) and **Marcus and Angellina's** (`marcus`).
  - Gates: `toFieldS` (east) ↔ the field's `toShoreF` (west), and `toFlowersS` (south) ↔ the flower farm's `toShoreFl` (top left; the hedge has a gap there).
  - Bounds keep Mel off the water (x ≥ 186). OBST covers the houses and the rack.
- **Interiors:** `ROOMS.mumdad` has the piano, double bass, easel, Mum's mat and the kitchen table. `ROOMS.marcus` has the games corner, the psychology bookshelf, Angellina's desk, the sofa and a table. New furniture kinds are in scenes.js; the shells are in interiors.js.
- **New NPCs** (data/npcs.js):
  - **Mum** (bob with a fringe: hairStyle `bobfringe`): morning walk on the foreshore, then she leads the class at 8. After that she volunteers (the library Mon/Wed, the town hall Fri) or waters at the orchard (Tue/Thu). Flower farm in the early afternoon, town in the late afternoon, her mat at home.
  - **Dad** (black specs, T-shirt and berms): sketching on the sand at 7, piano, town, the orchard (Mon/Wed/Fri) or bass, the easel, a walk on the foreshore, and music in the evening.
  - **Marcus** (tall, silver specs): banker at the village bank Mon/Wed/Fri (`BANKER` look, covering Opal's lunch at the main counter). "At work in the city" Tue/Thu. Gaming on the sofa (act `game`) in the evenings. On weekends: the orchard, town, then paddleboarding 4–5pm.
  - **Angellina** (`dress` look): studies at the library on weekday mornings and at her desk in the afternoons. Waters with Mei, walks the foreshore, paddleboards with Marcus at weekends.
  - `SHORE_WALK`/`SEA` are point lists. Slots with `free: true` move straight with no clamping (paddleboarders on the water, at speed 22).
- **Mum's exercise class** (`classOn`/`classSlot` in tours.js): 8–9am Monday to Saturday on the field's **exercise lawn** (`exlawn`, east of the river). Pilates Mon/Wed, Zumba Tue/Thu, Piloxing Fri/Sat.
  - Mum leads (act `lead`) with 3 villagers from `CLASS_POOL` (act `exercise`).
  - Tapping the lawn during class puts Mel on the spare mat with the `#mel.exercise` animation; once a day it gives +2 coins and 2 xp. Outside class times it tells you the timetable.
- **Out-of-towners paddleboard** (`shoreSlot`): two on weekend mornings (9 to 12), one on weekday mornings (7 to 8:30).
- **Family paddle** (`familyPaddle`/`endPaddle` in core.js, module state `sup`):
  - Mel (and Evan, if he's here) take boards out for 60 seconds. A `.supboard` is injected under their `.bob` and shown by the `.sup` class.
  - Any of Mum, Dad, Marcus or Angellina whose routine has them on the foreshore paddle out too (`supSlot` in npcs.js, via `api.sup()`).
  - Maple waits by the rack and couriers wait at the water's edge. A dolphin moment comes at 20 seconds.
  - Tapping the shore ends it early. A finished paddle gives 2 xp once a day. Not at night or in the rain.
- **Darren** paddleboards off the foreshore on Sunday afternoons (3 to 4:30).
- **Gifts:** `"family"` now also covers Mum, Dad, Marcus and Angellina (`FOLKS`). Soaps, scrub and candles suit Mum and Angellina too; beers suit Dad and Marcus too; honey has a line for each of them.
- people.js: `look.board` draws a board and paddle; `look.dress` draws a dress (the legs show below it); hairStyle `bobfringe` adds a straight-cut fringe.
- CSS (npcs.css): paddleboarders bob and hide their shadow; `exercise`/`lead` raise and lower their arms; `game` sits with busy thumbs.

### Round 62: gift chooser and thank-you notes, who's where, family dinners, more people out and about
- **Gift chooser:** tapping a gift in the backpack opens `giftPickHTML`, listing everyone the gift suits (`giftWho`), each marked "here" or "send it".
  - Someone here gets it in person (`giveGift(id, chosen)`).
  - Anyone else gets it sent round (`giveTo`): an entry goes in `F.thanks` ({who, item, at: now + 10 min}).
  - Once due, `thanksMail()` adds "Thank you from X" notes to `localMail`. Penny delivers them; `thankNote` builds the text from the gift's `says` line and the person's sign-off.
- **Who's where today** (friendship view, `whosWhereHTML`): family first, then the village. Each person's day comes from `daySchedule(id, day)` in npcs.js (quarter-hour sampling of `slotAt`, cached per day).
  - npcs.js now has `slotAt(def, day, t, live)`. `slotNow` is the live case and adds the family paddle.
- **Family dinners** (tours.js `dinnerOn`/`dinnerNow`/`dinnerSlot`/`dinnerSeat`): Wednesdays and Sundays, 6:30 to 8pm. The host goes round home → Mum and Dad's → the cottage → Marcus and Angellina's (`DINNER_HOSTS`, by week).
  - Seats: Ma Ma, Gong Gong, Mum, Dad and Angellina along the back; Darren, Marcus, Evan and Mel along the front.
  - Every house has a `dining` station (`DINING` positions). The table is also a depth-sorted prop (`diningTable` in scenes.js, via `stallFronts`), so those along the back show from the waist up.
  - Furniture moved to make room:
    - Mel's home: the dining table replaced the sofa (it takes the sofa's reading/rest quests; Evan's storybook spot moved to it).
    - The cottage: the kitchenette now stands against the back wall and the tea table is bottom left.
    - Mum and Dad's: the kitchen table became the dining table and Mum's mat moved up.
    - Marcus and Angellina's: re-laid out as a games-and-sofa corner on the left, Angellina's desk and bookshelf as a study nook at the back right, and the dining table in the middle right.
    - The rugs moved to match.
  - Evan sits at his seat on dinner nights (`evanAtDinner`, `#evan.sit`). Tapping the table sits Mel down (2.5 seconds; 3 xp once a night). A reminder plays from 5:30pm, and chat "family dinner" walks there.
- **Out and about:**
  - Mum: Thursday afternoon at the vineyard.
  - Dad: Sunday morning at the market, Tuesday late morning in the lane, Saturday afternoon at the vineyard, Wednesday sketching by the lake.
  - Marcus and Angellina: the Sunday market, Friday evening at the vineyard, the lane (Saturday / Wednesday).
  - Villagers in Makers' Lane (`LANE`): Mr Okada (Mon/Wed/Fri 2pm), Bo (Tue/Thu lunch), Juniper (weekdays 3:30pm).

### Round 63: dark sea, date nights, family voices, Ah Gong and Ah Ma, Evan at Marcus's, desk and table swapped
- **Dark sea:** the foreshore's sea and sand use `--sea`, `--sea2` and `--sand` (base.css), which have dark-theme values like the rest of the palette.
- **Date night** (`dateSlot`, tours.js): Marcus and Angellina sit at the middle tasting table (seats c and d) on Tuesdays and Saturdays, 7:30 to 9pm. Mr Okada, Hana and Bo take those nights off. A one-line notice plays when Mel walks in.
- **Voices:** NPC defs can carry `hellos` (used for the "hello near Mel" bubbles).
  - Dad: "Hi darling! Love you, have a good day." (also in his intro and lines) and "Ah Gong loves who the most?"
  - Marcus calls Mel "Zeh" (intro, hellos, lines, his thank-you sign-off, his honey line).
  - Mum: "Hello darling! Have you eaten?"
- **Ah Gong and Ah Ma** (`grandBanter`, every 5 seconds): when Evan and Dad or Mum share a screen, a little exchange every minute or two.
  - Ah Gong asks "Ah Gong loves who the most?"; Evan answers cheekily and Ah Gong laughs.
  - Ah Ma asks for a hug; Evan runs off with "Catch me first!".
  - Once a day there's a surprise toy: a dinosaur, aeroplane or robot, drawn in Evan's hand via `S.evanHold`.
- **Evan visits the family houses** by day: `evanHere` includes mumdad and marcus (with `EVAN_SPOTS`).
  - At Marcus and Angellina's he asks for Mario or Spiderman as he arrives. Tapping the games corner (`marcusGames`) has him play a level, with Marcus chiming in; 1 xp once a day.
- **Mel's home, tidied into zones:**
  - The dining table along the back wall at left; the fridge (344) and kitchen (440) at the back right.
  - Her home desk at middle left (130,452) with the treadmill below it; Darren's desk at middle right.
  - The laundry basket (350,516) beside the cleaning cupboard at bottom right.
  - The middle stays open on the way to the door.

### Round 64: big goals: garage, scooter, car, dolphin cruise boat, cellar door
- **Why:** the economy check found about 1,300–1,500 coins a week once the vineyard is going, against about 5,000 coins of one-off buys, so Mel would run out of things to save for within a month.
- **game/goals.js:** `GOALS` (garage 1,200; scooter 800 and car 3,500, both needing the garage; boat 2,000; cellar 2,500).
  - `buyGoal` stores `F.goals[k]` (a timestamp). `goalPanel` is the "save up for it" card with a progress bar. `garagePanel` chooses how to get about (`F.ride`: walk, scooter or car).
  - The generic purchase undo covers all of these.
- **Garage:** the `gdoor` station on the back wall of the house, between the fridge (318) and the kitchen (452). It's boarded up with a sign until built.
  - `INNER.garage` is entered through that door and left by the mat at the bottom. `ROOMS.garage` has the workbench, storage, and the scooter and car bays (dashed outlines until bought).
- **Riding:** outdoors `stepTo(mel, ...)` is scaled by `rideSpeed(F)` (scooter 1.6×, car 2.5×).
  - While she moves, `#mel.scoot` shows the scooter under her feet and `#mel.drive` shows the car around her (both injected in core.js). Neither shows during a paddle.
- **Dolphin cruise boat:** the `boat` spot on the foreshore (a mooring post with a sign until bought, then the boat at the end of the jetty).
  - `startCruise`: `S.cruise.until` lasts 45 seconds. The boat gets `.cruising` (CSS keyframes up the coast and back), with heads aboard and extra dolphins alongside.
  - Mel, Evan and Maple are hidden (`cruisingNow` in the per-frame visibility lines). `endCruise` puts them back on the sand; 3 xp once a day. Not at night.
- **Cellar door:** the `cdoor` station on the wine shop's west wall (dashed with a sign until built). `INNER.cellar` has its way back on the east wall.
  - `ROOMS.cellar` has the wine wall, the tasting bar (`flight`: 2 xp once a day), barrel racks and a high table.
  - It adds ×1.15 to the wine shop's footfall in `sellTick`.

### Round 65: the home office and garage off the living room, a cream convertible
- **Living room** (`ROOMS.home`): the family dining table in the middle (`DINING.home` 260,452), the sofa (back in, with the reading and rest quests), and the fridge and kitchen along the back.
  - Four doors: Mel's room and the **home office** (`officedoor`, left wall, lower) on the left; Evan's room and the **garage** (`gdoor`, right wall, lower) on the right.
- **Home office** (`ROOMS.office`, `INNER.office`): Mel's desk (`desk`, the `/./` home-quest default and the calendar and inbox desk), Darren's desk (Darren types there on weekdays at 430,258), a bookshelf, and the treadmill.
- **Garage** (`ROOMS.garage`, `INNER.garage`): now part of the house from the start (the garage goal was dropped, since the cleaning cupboard lives there).
  - It holds the workbench, the cleaning cupboard (the daily clean and Hestia's chores), storage, the laundry corner, and the car and scooter bays.
- **Quests:** home quests can land in the office or garage. `basePlace` is the old placeOf; `spotOf` picks from all three rooms' stations; `placeOf` returns the room the chosen station is in. `questsIn("home")` counts all three.
  - `placeInfo(pl)` labels rooms that aren't village buildings.
  - `questMark` points at the door of a room off the current room.
  - `PLACES` sends cupboard and laundry to the garage, and desk and treadmill to the office.
  - Couriers don't come into the office or garage either.
- Rooms off another room can also be left by the Exit mat at the bottom (as well as their side door).
- **The car** is a cream convertible (`GOALS.car`, 3,500, no garage needed; the scooter is 800). While driving, Maple rides in the back, and Evan does too when he's with Mel and awake (`#mel.withEvan`).
  - Their own sprites are hidden while the car moves (`mel.wasDriving`, `mel.carEvan`), and they hop out beside her when she stops.

### Round 66: the monthly wine club at the cellar door
- `wineClubOn` / `wineClubNow` / `clubMembers` / `clubSlot` in tours.js: the first Friday of every month, 6 to 9pm, once the cellar door is built. Eight members are picked each month from `CLUB_POOL` (regulars, the orchard and vineyard hands, Mum, Dad, Marcus and Angellina) and wander the cellar (`CLUB_WALK`).
  - npcs.js gates the overlay on `cellarBuilt()`. It comes after dinner and date night in `slotAt`.
- **Sales** (`sellTick`): club minutes sell bottles at .04 and glasses at .03 off the shop's shelves.
  - With Mel in the cellar (`opts.club`), that's ×1.5 on the live minute, and the coins go to her; otherwise they go to the honesty box.
  - Roughly 7 bottles and 5 glasses a club, if the shelves are stocked.
- **Hosting:** tapping the tasting bar during the club (3 xp once a club) has a couple of members chime in.
- Notices: a reminder from noon on club day, and a welcome line when walking into the cellar during it.
- Who's where shows "the wine club at the cellar door" and a notice line.

### Round 67: wear today's outfit, door exits for the office and garage, a roomier undo toast
- **Wearing an outfit:** each wardrobe card has "Wear this", which opens a checklist of its pieces, all ticked. "Put it on" stores `F.wear` ({day, label, and the ticked fields}, kept for the day).
  - `applyWear` (core.js, called from `dressMel`) uses `colourOf` (garments.js, now exported).
  - The top and bottom recolour `--tank` and `--denim` on `#mel`.
  - A dress (`#oDress`), layer (`#oLayer` plus `.osleeve`), shoes (`.oshoe`), bag (`#oBag`), earrings (`#oEar`, gold, silver or pearl) and sunglasses (`#oShades`, outdoors only) are overlays added to Mel's sprite in index.html.
  - Hair "down" shows `#oHairDown` and hides the ponytail (`#mel.hairdown`). Pyjamas in her room hide the outfit.
  - "Back to my usual clothes" clears it. `outfitsToday(F)` lists the stylist's three plus any extras.
- **Office and garage:** no Exit mat; their doors (office: east wall, garage: west wall, labelled "Living room") are the `data-exit` way back, like Mel's room.
- **Undo toast:** rounded rectangle (22px corners), more padding, `width: max-content` up to 460px, the message wraps inside, and it sits 96px up so it clears the quest note.

### Round 68: bedroom doors in the family houses, the usual-look hair tie, button-row spacing
- **Bedroom doors:** a `bedroom` station (furniture kind `bedroomdoor`, scenes.js) in the cottage (west wall, R:[40,330]; it replaces Ma Ma's bed `mbed`), Mum and Dad's (east, R:[480,330]) and Marcus's (east, R:[480,370]).
  - The door is pink with a heart sign, which turns into a "shh" sign from 11pm to 6am.
  - Evening routines (data/npcs.js) now run to 22:50. From 22:50 to 23:00 the couple stand at their bedroom door. From 23:00 they have no slot, so they're absent until their morning routine.
  - Tapping the door (core.js) says they're fast asleep at night (11pm to 6:30am), otherwise that it's private.
- **Hair tie:** the blue hair tie and the two sprigs on Mel's sprite carry `class="usual"`. `applyWear` sets `#mel.restyled` whenever a worn outfit has a hair, dress or top piece, and `#mel.restyled .usual` hides them.
- **Buttons:** `.panel .actions{margin-top:12px}` (0 when first child), so focus and highlight rings no longer touch the line above.
- **Darren asleep (round 68b):** from 22:00 to 23:00 he sits on the home sofa (slot in data/npcs.js). `darrenAsleep()` (scenes.js) is true from 23:00 until 7:00 on weekdays and 7:30 at weekends. The room's `bed` art then draws him on the right pillow (`.darrenBed`) with the covers pulled up, and the bed panel mentions him.

### Round 69: the stream from the sea, and paddling between home and the foreshore
- **Water:** an inlet off the sea (`MOUTH`, filled with the same `--sea` and edged with the shoreline's white foam dashes) narrows through the sand into a stream (`STREAM`, shore.js). The stream runs east at y≈55–70 and its blue eases from `--sea` to the river's `--water` (`#streamBlue` gradient). It enters the field at the top left (`INLET`, field.js), goes under a small footbridge on the lake path and feeds the lake. The lake's river already runs on through the orchard to home.
- **Home jetty:** `homejetty` (VILLAGE, base at [150,132]). `homeJetty()` in scenes.js draws a short boardwalk out over the river and three boards on a rack.
- **Choices:** tapping the home jetty or the foreshore's `suprack` sets `goalView = "jetty"`, which shows `jettyPanel(scene, evanHere())` (goals.js).
  - Foreshore: "Paddle about" (`data-sup="play"`, the old `familyPaddle`) or "Paddle home" (`data-sup="base"`).
  - Home: "Paddle to the foreshore" (`data-sup="shore"`).
- **The trip:** `paddleTo(dest)` (core.js) puts Mel, Maple and Evan (when he's around) on boards on the water, then about 1.3s later calls `setScene(dest, JETTY[dest])`; the scene fade is the blink. Mel steps off by the other rack. Paddling isn't allowed from 10pm to 6am.
- **Room for a future top row:** Mel plans four more screens above the foreshore, the field, the town square and Makers' Lane (ideas: a holiday house or ice cream shop above the foreshore; a forest or mountainside above Makers' Lane; an airport somewhere), each reached by a gate. Keep the top edge (y < 40) of those four screens free, especially the top middle. On the foreshore the stream stays below y≈50, so a north path there would cross it on a footbridge.

### Round 70: market gifts for Mum, Dad, Marcus and Angellina
- The kuehs and festive treats (kueh lapis, ondeh-ondeh, ang ku kueh, mooncake, bak kwa, pineapple tarts, bak chang, log cake) now go `to:["mama","gonggong","mum","dad"]`, with `says` lines for Mum and Dad. Bird's nest and chicken essence stay with the grandparents.
- New Family-tab gifts at Hana's market:
  - Marcus (lactose intolerant, loves protein): plant protein bar, beef jerky, grilled chicken bento.
  - Angellina: brown sugar bubble tea, pastel highlighters.
  - Both of them: oat milk latte, box of mochi.
  - Nothing dairy goes to Marcus.

### Round 71: Evan's room and garage doors swapped
- The garage door is now the living room's upper east door (Q:[480,330], INNER.garage.door [456,340]); Evan's room is the lower one (K:[480,512], INNER.kidroom.door [456,512]).

### Round 72: accessories in the wardrobe, the night market, one evening light everywhere
- **Wardrobe accessories:** `ACCESSORIES` and `wearing(F, k)` (wardrobe.js). The wardrobe lists the owned `me_*` decor (bow, scarf, hat, pyjamas) with a Wearing/Put on toggle (`data-acc`). The toggle is the same `F.decor[slot]` switch as tapping the item at Hana's. `dressMel` uses `wearing`.
- **Night market** (tours.js): `NIGHT` stalls, Tuesday and Thursday 18:00–22:00 at the field's stall spots.
  - `eventOn` returns `{kind: "night"}`.
  - Traders are new out-of-town NPCs (yun, jae, mina, tomas, sora, lior, wen, kai). Shoppers are `NIGHT_TOURISTS` (noa, jun, bea, omar, lucy, tae, ivy, rafe; all `tourist: true`, so they're hidden from who's-where) plus two villagers a wave (`nightShopper`).
  - Shopper slots are marked `night`. npcs.js `nightOk` drops one for anyone due at a tasting or at the wine shop by routine, so the evening regulars still come.
- **Goods:** 17 gift items with `tab:"night"` (street food, sweets, hair things, charms, socks and tees, drinks), each with `says` lines. Nothing dairy goes to Marcus. Lior's stall sells two decor items: `n_lanterns` (paper lanterns across the living room) and `r_moon` (a moon lamp by Mel's bed); `marketStallPanel` renders `st.decor`. Icons were added for these, and for last round's Marcus and Angellina gifts.
- **Art** (field.js):
  - `fairyLights()` replace the bunting.
  - `stage()` stands on the exercise lawn (the mats are hidden on night market nights). It has keys (Ella) and double bass (Otis), drawn with `personArt` and swaying, a light frame, and the tip hat `jazzhat` (VILLAGE spot; `tipBand()` costs 2 coins). The second picnic blanket isn't drawn at night.
- **Music** (audio.js): `TRACKS.jazz` (`live: true`, so it isn't on the record player). It has a swung walking bass (`walk`) and keys comping. `setLive("jazz")` takes over from the record while Mel is on the field during the night market. It's driven from `render()` and the 1-second interval, which also redraws the field when an event starts or ends.
- **Evening light:** `duskWash` (scenes.js) is a gentle multiply wash (#CDD1EE) used on every outdoor screen after 7pm. Home draws it under its lamps and windows, the field under the market, and core.js appends it for the other outdoor screens. Before this, only home had a (much darker) wash.
- **Sunset (round 72b):** `duskWash` is replaced by `skyWash(m)` / `skyColour(m)` (scenes.js), a multiply wash keyed through the day. It's white (no wash) by day, a warm sunset from 18:00 (#F9D9C2 at 18:45), the original dusk #A3A9DC by 19:30, darker from 21:00 into deep night (#5C6496) by 22:30. It lifts from 4:45 into a pink sunrise that's gone by 6:45. The colour is quantised to 5 minutes, and the interval redraws outdoor screens when it changes. Home lamps still light at 19:00 (`duskArt`).
- **Night lamps and labels (round 72c):** the street lamps' `.lglow` used to switch on only in phone dark mode, which was removed. After 7pm, `nightLights()` (core.js, run from drawScene on outdoor screens) now appends a `.nightcopy` group above the dusk wash. It holds lit copies of every lamp glow and glass (home already has its own `litLamp`s), and copies of every `tapeLabel` on white tape. Each copy keeps its on-screen position via `getCTM`, and copies ignore taps, so the originals underneath still take them.

### Round 73: no browser pop-ups (blocked in the artifact frame)
- The artifact frame blocks `confirm()` and `prompt()`: confirm() returns false and prompt() returns null, so the buttons using them silently did nothing.
- The bedtime card's "I really need to get up" now asks inside the card (`#bedSure`: "Yes, just tonight" / "Back to sleep").
- The bank's "Take some out" now uses the amount box.
- The tests fail if a dialog ever opens. Don't use confirm, prompt or alert anywhere.

### Round 74: the cleaning cupboard tidied
- Effort shows as word chips (quick, medium, big job) instead of dots. The timer buttons sit in an even row of three. There is more room around "One at a time" and the tabs, taller rows, and a bigger tap area on the remove button.
- Ticking a chore (in the list or "One at a time") offers Undo (`offerUndo`, hestia.js). Unticking also refunds the coin, as before.

### Round 75: bouquets go to the gift chooser
- Tapping a bouquet in the backpack opens the same chooser as gifts: the whole family (`FAMILY_ALL`), plus "near" (the nearest villager within reach) when someone is about.
- Someone here gets it in person (`bouquetTo`, or `giveBouquet` for a villager). Anyone else gets it sent round, and a thank-you note (`BQ_NOTE`) arrives about 10 minutes later.
- In the farm shop's flower rows, the Bouquet and Pot buttons sit on their own line under the name.

### Round 76: quests before the five-minute clean
- "do this now" was hidden on every quest until the five-minute clean was done (`phase() === "clean"`).
- Now any quest can be picked. Picking one first sets `S.cleanLater`, so the clean stops gating the day and waits at the top of the board as "Five-minute clean · waiting for later". Its own "do this now" (`data-cleannow`) brings it back.

### Round 77: the bay and The Scoop Shack (Mel's ice cream shop)
- **Map:** a new outdoor screen, `bay`, north of the foreshore. The foreshore's boardwalk (x=250) now runs to the top over a small footbridge across the stream, to the `toBay` arch; the bay's `toShoreB` arch leads back down.
  - Art in `src/art/bay.js`: the sea and sand continue up the west side; The Scoop Shack (`scoopshop`, a `house()` with a striped awning, a cone on the roof and the shop's name on its sign); `deck` (three umbrella tables, `DECK_SEATS`); and `reno`, a boarded-up shopfront with scaffolding and a "Coming soon: brewery? chocolatier?" sign (`RENO_LINE`).
- **Shop** (`ROOMS.scoopshop`): mint and pink. It has `gcounter` (the display case, drawn in `foreArt` so Sofia stands behind it, tubs in each flavour's colour), `gmenu` (chalkboard prices painted in the shell), `gtables` (tap to sit, Evan beside) and `gkdoor` to the kitchen.
- **Kitchen** (`INNER.scoopkitchen`, a door on the east wall back to the shop): `gfridge`, `gfreezer`, `gboard` (today's batches) and `gbench` (mixing).
- **Logic** (`src/game/scoop.js`, state in `F.scoop`):
  - `INGR` is everything that can go in a flavour: fruit, berries and some garden crops, flower stems (`fl_<flower>`), milk, honey, egg and olives. The fridge is stocked from the backpack, or straight from Ma Ma's farm shop shelf.
  - `discover(F, ings)`: any 1 to 4 ingredients make a flavour, and every combination is new. The id is the sorted combination; `nameFor` gives one or two ingredient names plus a style, or a poetic name for three or four. With milk it's a gelato, without a dairy-free sorbet. The first tub (20 scoops) is made on the spot.
  - `scoopTick` catches up minute by minute (up to 2 days). Tomo (`cookOn`: Monday to Saturday 8:00–16:00, except his 12:00–12:45 lunch) makes up to 4 batches a day, 45 minutes each. He makes what's ticked on the board in order, or, if nothing is ticked, tops up the flavours running lowest, whenever the fridge has the ingredients.
  - Sales happen 10:00–20:00. They are busier at weekends, mid-afternoon, Tue/Thu night-market evenings and while Mel stands at the counter, and slower at higher prices (`priceOf` is the price per type plus a special surcharge). Takings go to `F.coins`.
- **For Mel:** at the counter, a free one now (Mel holds `#melCone`; Evan holds an ice cream), or one to take away. Take-aways are gift items registered per flavour and type (`registerItems`, ids `gel_<type>_<flavour>`, icons `ic_<type>`). They go through the normal gift chooser; gelato (dairy) isn't offered to Marcus.
- **NPCs:** Sofia (counter, every day, lunch on the deck) and Tomo (kitchen, as above; Sunday afternoons on the foreshore).
  - Customers come from `scoopVisits` / `scoopSlot` (tours.js): 2–4 an hour from villagers, tourists, night-market tourists, families and Mel's family. Each queues at the counter for 6 minutes, then eats inside, goes to the deck, or strolls the foreshore with a cone (`act: "cone"`, drawn by people.js).
  - npcs.js `iceOk` only lets someone come when their routine leaves them free.
- Milk is now sold in Hana's Deli tab (4 coins); goats still give it free.

### Round 78: ingredients
- **Hana's deli tab** now sells gelato staples (all `kind: "ingredient"`, with icons, and in `INGR`): dark chocolate, vanilla, coffee beans, pistachios, hazelnuts, coconut, matcha, pandan, gula melaka, black sesame, fresh mint and bananas. Chocolate is meant to come from the bay's future chocolatier as well.
- **Grape crates:** picked grapes still go to `v.grapes`, now shown as "The grape crates" at the top of the barrel shed panel.
  - Take 1 or All puts `grape_red` / `grape_white` items in the backpack (ingredients for gelato); Put back returns them.
  - When Marco's "fills empty barrels" help is on, he only uses bunches beyond `v.keep[colour]`, which Mel sets with a stepper.
- **Wine shop larder:** each good is a "Take one" button (`data-k="take"`) that moves it back to the backpack. `isGood` now allows loaves (new `ITEMS.loaf`) to go back in. Note: Pilar cooks from the larder on her shifts.

### Round 79: Scoop Shack upgrades
- **Catalogue:** `UPGRADES` in scoop.js, bought with `buyUpgrade` into `s.up`. Opened from the shop's catalogue stand (`gupgrades`) or the "Shop upgrades" button on the counter panel (`data-gview="upgrade"`, `data-gbuy`).
- **Honesty freezer** (400): bay spot `hfreezer`.
  - Sells cups only, 7–10am and 8–10pm, while the shop is shut (`honestyOpen`). It uses the same tubs as the counter.
  - Coins collect in `s.box`, not Mel's purse. 15% of sales add an extra coin and a note (`s.notes`).
  - Collect them in its panel (`collectBox`). The panel's `scView` is "honesty".
- **Awning and fairy lights** (250): drawn on the deck. 25% of sales tip +1 (`t.tips`).
- **Neon cone** (350): beside the shop door. Sales ×1.3 from 5pm, including the honesty freezer.
- **Lit at night:** the neon and the fairy lights carry class `nglow`, which `nightLights` copies above the dusk wash.
- **Delivery bike** (800): bay spot `dbike`.
  - Its "deliver" panel is also reachable from the backpack's "Send an ice cream" button. It works 10am to 8pm.
  - A delivery takes a scoop from a tub and sends it to one of the family as a gift with a thank-you note.
  - Without the bike, a `gel` gift can't be sent round (it would melt): give it in person.
- **Chocolate dip station** (500):
  - INNER room `scoopdip` through the shop's east door (`gddoor`). Before purchase the door is dashed and opens the catalogue.
  - Stations: `gpots` (dips in `DIPS`, bought with `buyDip`), `gtops` (`TOPPINGS`, bought with `buyTopping`) and `gdipbar` (`makeDipped`, to eat or to give).
  - Dipped gifts are `gel_dip_<fmt>_<dip>_<top|none>_<flavour>`, registered from `s.dipIds` and the inventory. Milk, white and matcha dips count as dairy.
  - Customers: cones and waffles get dipped 25–60% of the time (more dips and toppings, more takers), paying `prices.dip` plus maybe `prices.top`. Both prices have steppers on the menu.
- **Mixing bench preview:** while ingredients are picked, `benchPanel` shows a result card (`.gresult`): a scoop in the blended colour, the flavour's name, and gelato or sorbet. Once mixed, it shows the new flavour (`scSt.made`, `.gresult.made`).
- **Grape crates layout:** the crates list uses `orflowers grcrates`, so buttons sit on their own line, and the keep-back stepper has its own labelled row (`.grkeep`).

### Round 80: choosing the display
- **The display:** it holds `SLOTS` (8) flavours, kept in `s.display` in slot order.
  - Until Mel changes it, `s.display` is undefined and `displayIds` fills it with whatever's in stock.
  - `onDisplay(s)` lists displayed flavours that have scoops left. Customer sales, the honesty freezer and the counter's free and take-away list only use those. The dip bar and the delivery bike can still take from any tub.
- **Changing it:** in the freezer panel (also reachable from the counter's "Change what's in the display" button), Take off or Put out a flavour (`data-gdisp`).
  - When all 8 slots are full, Swap in opens a chooser (`scSt.swap`, `data-gswapout`), and `setDisplay(s, id, out)` puts the new flavour in the chosen slot.
  - A displayed flavour that sells out keeps its slot, drawn as an empty tub.
  - A newly discovered flavour goes straight into a free slot, if there is one.

### Round 81: the Scoop Shack's night market cart
- **The stall:** `NIGHT` has a ninth stall, `{id: "tomo", at: 8, kind: "scoop"}`.
  - Place 8 (`STALL_SPOTS[8] = [306, 520]`, VILLAGE `mstall8`) isn't on the top row. It's on the grass between the middle path and the river.
  - field.js draws it as a pink cart under a striped umbrella (`cart`, `cartBody`, also the depth-sorted front).
  - Tomo minds it after his kitchen shift, with the usual keeper poses; his sitting crate is on the right.
- **Sales:** `cartMinute` (scoop.js, `cartOn` = Tuesday and Thursday, 6–10pm) sells cups and cones from `onDisplay` at the shop's prices, sometimes dipped.
  - Base rate .03 a minute, ×1.6 while Mel stands at the cart (`atCart()` in core.js).
  - Takings go to Mel and are tracked as `t.cart` / `t.cartCoins`. The field flashes "+N coins: the … cart".
- **Tapping the cart:** opens `counterPanel` in cart mode (`{cart: true, keeper}`), with free or take-away scoops. It's wired via `wireScoop` when `fieldView === "mstall8"`.

### Round 82: the village calendar
- **Where:** the good news board in the town square, between "Your wins" and "In the world". `goodNewsHTML(wins, cal)`; `villageCalendar()` in core.js builds the data.
- **Festivals:** from the exported `FESTIVALS` (village-extras.js), any festival in the next 92 days, or one running now, with a countdown.
- **The next 14 days, by day:** the field events (`eventOn`), the wine club if the cellar door is owned, and family dinners. The wine stall is only at the Sunday farmers market; the Scoop Shack cart is only at the night market.
- The cart's panel now says it serves from tubs already made, with no batches at the market.

### Round 83: Tomo serves, Mel makes the tubs
- **Tomo's new role:** he no longer cooks. He serves on the shop floor and the deck every day, 10–6 with lunch 1–1:45 (npcs.js routine, act "cone"; scoop.js `waiterOn`).
  - Shop sales are ×1.2 while he's on.
  - He does the delivery-bike runs; deliveries now go out 10am–6pm, outside his lunch.
  - He still minds the night market cart.
- **Making tubs:** `kitchenMinute` / `todaysQueue` / `cookOn` are gone. Mel makes tubs herself with `makeTub(F, id)`: one of each ingredient from the fridge, +20 scoops, into a free display slot if the display is arranged.
  - From the recipe book (station `gboard`, now "Recipe book", `recipePanel`, `data-gmake`).
  - Or at the mixing bench: picking a known combination shows "Make another tub".
  - A batch left over from an old save is finished straight away.

### Round 84: Luna and Ohayo houses; night market from 5:30
- **The houses:** Makers' Lane's two plots now hold the Luna house (a lavender observatory, door [160,520]) and the Ohayo house (a sunrise house with a noren curtain, door [362,520]).
  - Building art is in buildings.js (`lunaHouse`, `ohayoHouse`); rooms `luna` and `ohayo` in world.js, with shells in interiors.js. Each room has a desk, shelf, sofa, planning table and a health sign (`healthluna`, `healthohayo`).
  - `plotArt` remains for future apps.
- **Feeds:** `APPS` and `DOCS` in feeds.js include `health-luna` and `health-ohayo`. Each building shows a light on the lane, and a user garden appears once `stats.luna` or `stats.ohayo` has users. core.js uses `APP_IDS` / `APP_NAME`.
  - The Village feeds routine still only reads the Chord and Chico founder pages. Add the Luna and Ohayo founder desk URLs to its prompt once they exist.
- **Quests:** routed by `/\bluna\b/` and `/ohayo/`; both houses are in `WORK`.
- **Night market:** now 5:30pm to 10pm (tours.js `eventOn`; scoop.js `cartOn` and the evening boost).

### Round 85: more stall goods, rotating
- **The goods:** `src/data/stall-goods.js` has 77 more gifts (`GOODS`) for the Sunday market, the field fair and the night market. That's about three times the old range.
  - Each good names an icon shape and colours (`art`). icons.js draws them with a set of shape makers (jar, bottle, cup, bun, clip, sock, lantern, and so on).
  - items.js merges them into `ITEMS`.
  - Dairy goods leave Marcus out of their `to` list.
- **The rotation:** `POOLS[eventKind][keeper]` lists each stall's extra range. core.js `todaysGoods(st, day)` shows the stall's signature item (the first of its tours.js `items`) every time, plus `max(2, items.length)` picks from the rest of the range. The picks are ordered by `hash(day:keeper:item)`, so a given market day always shows the same mix and different days differ.
  - Lior's lantern decor stays on every night; its gifts rotate.

### Round 86: keepsakes and pets
- **Keepsakes** (`kind: "keepsake"`, 12 in stall-goods.js, sold in the stalls' rotating pools: Tomás, Lior, Grace, Felix, Ben, Dev, Sora, Wen):
  - From the backpack they go on a wall shelf: two each in the Scoop Shack, the wine shop, home, Mel's room, Chord, Chico, Luna and Ohayo (companions.js `KEEP_SPOTS`, drawn by `keepsakesIn`).
  - Placing one where another stands sends the old one back to the backpack. Tap a placed one (`data-keep`) to take it down. Stored in `F.keeps = {spot: item}`.
- **Pets** (`kind: "pet"`, 8 kinds) come from Noor's adoption corner (new NPC `noor`), on the grass by the river at place 8, on Sunday markets and field fairs:
  - The kitten is always there; the other pets rotate.
  - From the backpack, choose an owner, then a home from `PET_HOMES` (19 screens; the hamster, goldfish and budgie live indoors only).
  - Stored in `F.companions = [{id, kind, name, owner, scene, spot, since, patDay, playDay}]`, drawn by `petsIn` with a gentle bob.
  - Tap a pet (`data-pet`) to pat it (xp once a day). When its owner is on the same screen, they can play together: a line for the pair and one from the owner, xp once a day. You can also rename it or move its home.
  - An owner who isn't there sends a thank-you note.

### Round 87: The Cocoa Room, step 1
- **Opening it:** a big goal (`goals.js` "cocoa", 1000 coins), bought by tapping the bay's boarded-up shopfront (`reno`).
  - Once owned, bay.js draws the shop there: cocoa walls, a striped awning, a window of chocolates, and a sign with its name. VILLAGE `cocoa`, door [396,516].
- **Rooms:**
  - `cocoa` (shop front): counter `ccounter`, whose front is drawn over the people in foreArt so Amara stands behind it; bar wall `barwall`; tables; kitchen door `ckdoor`.
  - `cocoakitchen`: `sacks`, `roaster`, `grinder`, `slab`, `moulds`.
- **cocoa.js** (state in `F.cocoa`), bean to bar, all done by Mel:
  - Buy a sack (10 coins).
  - Roast it (10 min, `ROAST_MIN`).
  - Grind it as milk, dark or white (2 h, `GRIND_MIN`).
  - Temper it on the slab (+30 pieces).
  - Mould 10 pieces into 10 bars on the wall.
  - Timers use the game clock and finish when ticked (`cocoaTick`).
- **Sales:**
  - Open 11–8, Tuesday to Sunday.
  - Base rate .03 a minute; ×1.4 at weekends, ×1.2 from 3 to 6pm, ×1.5 while Mel's at the counter. 30% of customers buy two bars.
  - The bar price is set at the counter, where Mel can also rename the shop.
  - Mel can have a bar or take one to give (gift items `bar_milk`, `bar_dark`, `bar_white`; dark is dairy-free).
- **Amara** (npcs.js) serves Tuesday to Sunday, 10:45–8:15, once the shop is owned. Routine slots' `needs` now also checks `F.goals`.
- **Still to come, steps 2–4:** bonbons (discovery, display case, gift boxes, recipe book), the Scoop Shack and wine shop links, festival specials, and the upgrades catalogue.

### Round 88: The Cocoa Room, step 2 (bonbons)
- **New kitchen stations:** the fillings pantry `pantry` (P) and the bonbon table `bonbon` (B). In the shop front, a display case `case` (D).
- **Pantry:** fillings come from the backpack's ingredients (`isFilling`, which is INGR minus milk, egg, olives, corn, carrot and tomato). `stockPantry` moves them in. Orchard fruit can also be stocked straight in.
- **Making bonbons:**
  - Choose a shell (milk, dark or white; it uses 6 pieces of tempered chocolate, `SHELL`) and one or two fillings.
  - `makeBonbons` makes a tray of 12 (`TRAY`) and gives the combination a name (`bonbonName`). The panel previews it before you make it.
  - A combination you haven't made before is a discovery: it goes into `F.cocoa.bonbons` with xp and a toast.
- **Display case:** holds 6 kinds (`CASE`). Tap a kind to put it in or take it out (`toggleDisplay`).
  - `cocoaTick` sells bonbons in half of sales: 2–4 at a time, at `prices.bonbon` (3 coins by default, set at the counter).
- **Boxes:** `packBox` packs 4 or 9 bonbons into `box4`/`box9`, which are gift items in stall-goods.js. You get `box4d`/`box9d` (dairy-free) when every bonbon in the box has a dark shell. You can also eat one (`eatBonbon`).
- **Still to come:** step 3 (house chocolate for the Scoop Shack and dip station, wine pairings, festival specials) and step 4 (the upgrades catalogue and a night market stall).

### Round 89: Mateo, the Cocoa Room's kitchen hand
- **Who he is:** Mateo (npcs.js) works in `cocoakitchen` from 9 to 6, Tuesday to Sunday, once the shop is owned. He moves between the stations.
- **What he does:** in `cocoaTick`, each minute of his shift runs `handStep`:
  - Temper a finished pot.
  - Start a grind when roasted beans are waiting.
  - Roast a sack when none is roasted, auto-buying one if allowed.
  - Mould loose chocolate into bars, up to 40 of each kind on the wall (`WALL`).
  - Timers now finish at the simulated minute (`finish(c, t)`), so catch-ups while Mel's away keep the line moving.
- **The bonbon shelf:**
  - Mateo's tempered pots go to `c.res[kind]` first, up to Mel's targets `c.keep` (default milk 30, dark 30, white 0). Only the rest becomes loose `c.choc`, and only loose chocolate is moulded.
  - `nextKind` grinds whichever kind is furthest below its target; otherwise, the kind with the fewest bars.
  - Mel's own pots from the slab stay loose.
  - Bonbon shells take from the shelf first, then from loose chocolate (`shellChoc`).
- **Kitchen plan** (`planPanel`, at the counter):
  - Pause or resume Mateo (`c.plan.on`).
  - Shelf targets per kind, in steps of 6.
  - Auto-buy (`plan.buy`, on by default).
  - A coin floor (`plan.floor`, 200, in steps of 50) he never spends below.
  - Sacks he leaves alone (`plan.hold`).
  - `c.bought` counts the sacks he's bought.
- **The away message** says what he did: pots, shelf pieces, bars, sacks bought.
- **Tests:** the Cocoa Room block pauses Mateo for Mel's hand-made run, then checks two days of his shifts from empty and the plan controls.

### Round 90: Mateo goes part-time; the Cocoa Room, step 3 (village links)
- **Mateo is a part-time student now:** shifts are Wednesday and Friday 2–6 and Saturday 10–5 (cocoa.js `HAND` by weekday; the npcs.js routine matches). Over two days that's about 5 pots instead of 9.
- **Scoop Shack:**
  - At the moulds, 10 loose dark pieces (`sendScoop`) go one of two ways:
    - 5 "Cocoa Room chocolate" (`housechoc`, a new gelato ingredient in scoop.js INGR, not a bonbon filling) into the gelato fridge.
    - With the dip station built, 20 house-made dark dips (`s.houseDips`, `DIPS.house`, which can't be bought).
  - Customers who get a dipped cone pick house-made dark 45% of the time while there are dips, paying `HOUSE_EXTRA` (2) more.
  - The dip bar offers it while dips are left (`dipReady`).
- **Wine:**
  - The fillings shelf can open a bottle off the wine shop shelf into 4 wine fillings (`WINE_FILL` `wine_<style>`; `FL()` looks up INGR or WINE_FILL).
  - The counter packs a wine pairing box: a bottle plus 4 bonbons from the case (`packPairing`, gift `pairbox`, adults only).
  - On wine club nights (with the cellar door), `cocoaTick` has members buying bonbons or bars, counted in `sold[day].club`.
- **Festival specials** (`SPECIALS`, `specialOn(day)` via `festivalOn`):
  - Christmas yule log: 12 dark make 4, at 18 coins.
  - Chinese New Year gold coins: 12 milk make 6, at 12 coins.
  - Deepavali spiced box: 12 dark make 6, at 12 coins.
  - Mid-Autumn chocolate mooncake: 12 white make 6, at 10 coins.
  - They're made at the bonbon table during the festival window, sold beside the case while the festival's on (shown in the case panel), and can be taken to give from the counter (gifts `sp_*` in stall-goods.js).
- **Tests:** the Cocoa Room block covers each link. `smoke.mjs` also gets back its Scoop upgrades `c0` line, which round 89 removed by mistake.
- **Still to come, step 4:** the upgrades catalogue, then the night market stall.

### Round 91: The Cocoa Room, step 4 (upgrades and the night market cart)
- **The catalogue:** "Shop upgrades" on the counter panel (`ccView "ups"`, `upsPanel`, `buyCcUp`, state in `c.up`). There are ten, 4450 coins in all (`CC_UPS`):
  - **Window display (300):** sales ×1.2. bay.js draws tiered stands and twinkling lights in the window.
  - **Hot chocolate bar (400):** `hotMinute` sells cups from loose chocolate, 1 piece each, at `prices.hot` (5).
    - Busier in the evening, on rainy days and in the wet season.
    - The counter has a price stepper and "Have a hot chocolate" (`haveHot`). The cart sells it too.
    - A steamer is drawn on the counter (`ccCounterUps` in scenes.js).
  - **Second grinder (600):** grinder slots `""` and `"2"` (`grind2`/`ground2`), with `slots`, `freeSlot` and `readyPot`.
    - Mel and Mateo both use free slots; tempering takes whichever pot is ready.
    - A smaller second grinder is drawn (`grinder2`).
  - **Gift wrapping (350):** a quarter of bonbon customers buy a boxed 4 (+3 coins). The counter packs a grand box of 16 (`box16`/`box16d`).
  - **Cacao tree (500):** a free sack every 2 days (`c.treeAt`). Not drawn in the orchard yet.
  - **Chocolate fountain (450):** a quarter of sales leave a 1-coin tip. Evan reacts on arrival. Drawn on the counter.
  - **Scoop supply deal (250):** from 9am each day, 10 loose dark pieces become 5 `housechoc` in the Scoop fridge (`c.supplyDay`).
  - **Weekend workshops (700):** Saturday 2–4, paying 48 coins at 4pm (`sold[day].workshop`). It's also on the village calendar. No class is drawn at the tables yet.
  - **Second assistant (500):** Lila (npcs.js) works Mondays and weekend afternoons; the shop opens Mondays (`openOn(day, hm, mon)`), sales ×1.1.
    - Routine `needs` can now name a Cocoa upgrade as `cc_<k>` (npcs.js `routineAt`).
  - **Night market cart (400):** tours.js NIGHT gets `{id: "mateo", at: 9, kind: "cocoa", needs: "cc_cart"}`.
    - Stalls with `needs` only stand once core.js `setStallOwned` says so.
    - `STALL_SPOTS[9]` is [196,520], with a world place `mstall9`. field.js draws `ccCart`/`ccBody`.
    - `cocoaTick` sells there Tue/Thu 5:30–10, ×1.6 while Mel's at it (`opts.cart`). Its panel is the counter panel with `cart: true` (no plan, upgrades or rename).
- **Selling** now goes through `sellTo(c, day, out, o)`: bonbons (sometimes boxed), bars or hot chocolate. It's shared by the counter, the cart and the wine club.
- **Tests:** the Cocoa Room block (39 checks) buys everything and checks each upgrade, Lila on a Monday and the cart on a Tuesday night.

### Round 92: the ice cream churner, the cart moves to Sunday, cacao tree and workshop art, wine name suggestions
- **The churner (scoop.js):**
  - Every tub, whether a new flavour's first or another of a known one, now spends `CHURN_MIN` (60) minutes blending and freezing before its 20 scoops are ready.
  - The churner holds `CHURNS` (2) batches at a time: `s.churn = [{id, done, isNew}]`.
  - `finishChurn(s, t)` runs in `scoopTick` (`out.churned`) and in the panels (`churnLine`). Finished tubs go to the freezer, and into the display if it's arranged and has room.
  - `discover` and `makeTub` refuse, and `canMake` is false, while the churner's full.
  - core.js says "Ding! … frozen and ready" in the Scoop screens and the bay. `scoopNow()` also runs on arriving at those screens, so finished tubs and sales catch up straight away.
- **The Cocoa Room's cart is a Sunday farmers market cart now, not a night market one.** In tours.js it's a MARKET entry at place 9, beside Noor's pen, which stands where the Scoop Shack's cart does on night market evenings. `cartOn` is Sunday 8–1, and the calendar mentions it on market days.
- **The cacao tree** is drawn in Ma Ma's orchard on the hedge line, top right (orchard.js `cacaoTree`).
- **The Saturday workshop class:**
  - tours.js `workshopSlot` / `workshopGroup` seats six visitors and tourists at the Cocoa Room tables, 2–4. It's gated by core's `setStallOwned` map, which now includes `cc_workshop`.
  - Trays, piping bags and a "Bonbon workshop today" note appear on the tables.
  - Tapping the tables during the class gives a line (and one from Evan).
- **Wine names:**
  - vineyard.js `wineNames(F, slot)` gives a ready barrel 12 suggestions, never repeating a name in the cellar or on the shelves. They come from three patterns: village places and moments plus a style word, family names plus places, and French ones per style.
  - The first suggestion is the input's placeholder, and is used if the name's left blank. "Suggest a name" cycles through the rest.
- **Testing:** `block.py` needs the exact `console.log("\nthe vineyard")` marker; plain "the vineyard" finds another block first.

### Map plan for the top row (agreed with Mel, round 93)
- Above the foreshore: the bay (built).
- **Above the field: the farm** (Felix and Elena's). It has the farmhouse, barn (milking; the dairy and cheese cave inside), cow and goat paddocks, beehives along a lavender hedge, and a farm stand by the gate. It's reached through a gate on the bay's east edge. The lake is south of it.
- **Above the town square: the cottage lane and the train station**, at the foot of an incline (the start of the hill). It has four holiday cottages and the station, where guests arrive by train. This replaces the old airport idea.
- **Above Makers' Lane: the base of the hill**, covered in trees. Not decided yet.
- **Farmstay decisions:**
  - Felix and Elena run the farm, and Mel helps and takes produce.
  - Honeysuckle cottage is Mateo and Lila's; Clover is Noor's; Bluebell and Fig Tree are holiday lets that Mel can later buy (about 3,000 and 2,000) and do up.
  - The decor styles are Cottagecore, Japandi, Coastal, Mid-century, Peranakan and Scandi. Turnover is hands-on by default, with a housekeeper available to hire.
  - Cheeses get suggested names, like wines and bonbons.
- **Round 93:** the cacao tree moved inside the orchard, on the east side by the fruit trees (`cacaoTree` at 484,470). It's a tappable place (`cacao`, world.js) that says when the next sack is due, and Ma Ma chimes in if she's there.

### Round 94: Honeybrook Farm, step 1 (the farm screen)
- **Decisions:**
  - The dolphin cruise boat now costs 4,500 (goals.js), so it's the priciest vehicle. The campervan will be about 3,800, above the car's 3,500.
  - The campervan stays parked as a place to stay, with future road trips off the map. Train times go on a platform board only, not the village calendar, and train tickets will later lead to other destinations.
  - Honeybrook (the brook) runs along the top of the cottage lane, farm and bay, under the railway, and out to sea. It never crosses the field, so the market stays clear.
  - The river: the waterfall in the woods is the source. It runs down through Makers' Lane and the vineyard, along the top of the home screen, through the orchard, into the lake, and out to the foreshore.
  - There's no gate between the farm and the field: one would land on the market stall row.
- **The screen:** `hfarm` (OUTDOOR), east of the bay through `toFarmB` (bay.js gate at 498,520) and back through `toBayF`.
  - `hfEast` is the future lane to the cottages (just a line for now).
  - Art is in `src/art/hfarm.js` (`hfarmArt`):
    - The top strip (y < 120) is kept for the railway and the brook. The shared post-and-rail fence runs at y=122.
    - Along the top: the farmhouse (`house()`), the lavender bed with five painted hives, and a red gambrel barn.
    - The cow and goat paddocks below, with SMIL grazing and hopping, a trough and a climbing spool.
    - The farm stand, a "Honeybrook Farm" sign and a lamp.
  - Obstacles are in paths.js `hfarm`. The bay's bottom-right pine moved to make room for the gate.
- **Logic:** `src/game/hfarm.js`, state in `F.hfarm`.
  - `feedHerd` is per herd, each day. `brush` is per animal, each day, for XP and a line.
  - `milkOne` / `milkHerd` work 6–10am, once a day, if the animal was fed today or yesterday. A cow gives 2 `milk`, a goat 1 `goatmilk`.
  - Five hives fill over `HIVE_DAYS` (3) days, staggered from the start. `collectHives` gives 2 honey per full hive.
  - The farm stand (`STAND`) sells milk 3, goat's milk 4, honey 6 and eggs 3.
  - Panels: `herdPanel`, `hivesPanel`, `standPanel`. core.js `hfView` and `wireFarm` (`data-hf`) handle them, with Felix, Elena and Evan lines.
- **Goat's milk:** a new ingredient (`goatmilk`, items.js, icon, scoop.js INGR). `isDairy` makes a flavour with it a gelato. It isn't a bonbon filling.
- **Felix and Elena** are farm residents now (npcs.js), not tourists.
  - Felix works the hives and the paths, with a lunch sit by the farmhouse. Elena works the paddocks and the barn front.
  - They still keep their Sunday market stalls (eventSlot).
  - In the tourist list, Rosa and Bastien replace them (npcs.js, tours.js `TOURISTS`).
- **Tests:** a new "Honeybrook Farm" block. The big-goals test now starts with 13,000 coins, for the new boat price.
- **Still to come, step 2:** the dairy and cheese cave inside the barn (cheeses that take time, with suggested names) and the honey hut.
- **Round 94b:**
  - The bay's gate to the farm moved up into the gap between the Scoop Shack and the Cocoa Room (500,374), labelled "Honeybrook". The honesty freezer's label moved left to make room, and the bottom-right pine is back where it was.
  - The farm's west gate lines up with it, at (22,280), on a little track between the farmhouse and the cow paddock.
- **Round 94c:**
  - The honesty freezer sits against the Scoop Shack's front wall, right of the door (bay.js `translate(-4 -32)`, place door 432,290). It's outside so it can sell while the shop's shut.
  - The farm's paddocks are smaller and lower (cows 54–216, goats 304–466, y 336–470), with paths round them at x=30, x=490 and y=282.

### Round 95: Honeybrook Farm, step 2 (the barn)
- **The barn is a room now** (`ROOMS.barn`, entered from the farm's `barn` place). Its shell is in interiors.js: red planks, straw, a beam with lanterns and a hay door. Stations:
  - `stalls` and `hayloft`: just lines.
  - `extractor` (the honey extractor), `crock` (yoghurt crocks), `press` (the cheese press, furniture kind `hfpress`, since `cheesepress` is the wine kitchen's), `cave` (the cheese cave, which draws a wheel on its shelves for each one ageing).
  - Station taps go through the room-spot handler (beside the Cocoa Room's), setting `hfView`. Panels are in hfarm.js; actions run through `wireFarm`.
- **Honey:**
  - Collecting a full hive now gives 2 frames (`h.frames`), not jars.
  - The extractor (`spinFrames`) turns frames into jars of this week's honey (`honeyNow`, rotating weekly): wildflower `honey`, `honey_lav` or `honey_blossom`. The new two are gift items, gelato ingredients and bonbon fillings.
- **Yoghurt:** `makeYoghurt` turns 1 milk or goat's milk into 1 `yoghurt` (an ingredient; dairy in gelato, so frozen yoghurt).
- **Cheese:**
  - `CHEESES`: fresh goat's cheese (2 goat's milk, 1 day, 4 wedges), farmhouse cheddar (3 milk, 4 days, 6), Honeybrook blue (3 milk, 6 days, 6).
  - `pressCheese` puts a named wheel on one of 6 cave shelves (`h.cave`). `cheeseNames` suggests names from farm places, the animal and French ones, never repeating a name used before (`h.names`).
  - The press panel works like the wine bottling: the first suggestion is the placeholder (used if blank), and "Suggest a name" cycles through the rest. `hfSt` holds the choice.
  - `takeWheel` cuts a ripe wheel into wedges: `chz_fresh`, `chz_cheddar`, `chz_blue`. They're gift items; none go to Marcus, and only the adventurous get the blue.
- **Elena** spends 11–1 in the barn. Evan follows Mel onto the farm and into the barn.
- **Not done yet:** the cheeses don't reach the wine shop's tapas, Elena's stall or Ma Ma's farm shop. That could come later.

### Round 96: the town is Honeybrook; the farm is Wildflower Farm
- Mel named the town **Honeybrook** and the farm **Wildflower Farm**; every "Honeybrook Farm" is now "Wildflower Farm". The cheese "Honeybrook blue" and the station keep the town's name.
- The Good News board has a masthead, "The Honeybrook Gazette" (feeds.js).
- The town square has a "Welcome to Honeybrook" sign, and the station road gate (`toStationV`, top middle) up to the lane. The tree that stood there was removed.

### Round 97: the cottage lane and Honeybrook station (farmstay step 3)
- **The screen:** `hlane` (OUTDOOR), east of Wildflower Farm through `hfEast` and back through `toFarmL`. The station road goes down to the town square: `toTownL` here, `toStationV` there. Art is in `src/art/hlane.js`:
  - Along the top: the track, the platform between it and the brook (shelter, "Honeybrook" sign, `timetable` board), a footbridge down to the lane, and the fence at y=122.
  - Four cottages:
    - `honeysuckle`: Mateo and Lila's, a room.
    - `clover`: Noor's, a room, with a pen of rescues beside it.
    - `bluebell` and `figtree`: holiday lets, spots that say who's staying this week.
  - The windmill (`windmill()`, sails rotating on a 28s loop), goats and sheep on the slope, a hen house, a hive in Honeysuckle's garden, and a `vanspot` (Campervan spot) waiting for step 4.
  - Trees thicken to the east.
- **The railway:** `src/art/railway.js` has `track`, `brook`, `trainArt` and `trainLayer`. The bay, farm and lane all draw the track and brook along the top; the bay's line crosses a trestle over the sea at its top-left, and the brook runs out to sea there.
- **Trains:** `src/game/rail.js`.
  - `TRAINS`: 7:40 milk train west, 9:15 east, 1:20 west, 5:05 east, and 10:30 west on Tuesdays and Thursdays only.
  - `trainHere(scene)`: the lane sees each train arrive (t-1), wait (t, t+1) and depart (t+2). Eastbound trains pass the farm at t-2 and the bay at t-3; westbound ones pass the farm at t+3 and the bay at t+4.
  - The train is SMIL-animated across its minute with a negative `begin`, so redraws carry on from where it is. core.js redraws when `trainKey` changes, and says a line as one arrives or passes.
  - `timetablePanel` is the only place train times appear (`railOpen`). The ticket window says it opens when there's somewhere to go.
- **People:**
  - tours.js `trainSlot`: today's tourists on tours walk down the lane off the 9:15. On Tuesdays and Thursdays the night-market crowd comes in on the 5:05 and waits on the platform for the 10:30.
  - `letSlot` / `letGuests`: two tourists per holiday let for the week (keyed by Monday), on the porches 7:30–9 and 6–9:30pm.
  - Mateo (mornings and evenings) and Lila (evenings, and weekday mornings) are at Honeysuckle. Noor has a routine now (not a tourist): her garden at Clover in the mornings, the porch 4–7:30.
- **Interiors:** shells for Honeysuckle (bunting, rag rug) and Clover (sage walls, paw prints, pet bowls). New furniture kind `petbeds`.
- **Tests:** a "Honeybrook station" block with 14 checks.

### Round 98: the campervan (farmstay step 4)
- **A big goal** (goals.js `van`, 3,800), bought by tapping the `vanspot` on the cottage lane.
  - Once owned, hlane.js draws `campervan(420,588)`: cream over mint, a pop-top roof, round headlights, a spare wheel. Its window curtains take the chosen curtain colour, and fairy lights twinkle along the roof if lights are chosen.
  - It's the `van` place, which leads into `ROOMS.van`.
  - It doesn't drive around town (Mel's call). Road trips off the map come later.
- **Inside** (interiors.js `van` shell): a curved ceiling with a starry roof window, two round windows with curtains, and a string of lights if chosen. Stations:
  - `vbed`: a line, plus one from Evan.
  - `vkitchen`: shows the plant, if chosen.
  - `vtable`: the rug goes under it.
  - `vboard`: the mood board.
  - Furniture kinds `vanbed`, `vankitchen`, `vantable` and `vanboard` read the decor through scenes.js `vanSt`.
- **Decor** (`src/game/van.js`, state in `F.van`):
  - Six `SLOTS` (bedding 40, curtains 30, lights 25, rug 30, cushions 20, plant 15) in six `STYLES`: Cottagecore, Japandi, Coastal, Mid-century, Peranakan, Scandi. Each piece has its own name.
  - `vanPick` buys a piece once, then swaps freely; `vanClear` takes it out.
  - `vanLook` / `lookLine` judge the look: dressed count, main style and share, from "All Coastal" to "Eclectic! Or a bit chaotic". It's meant to be reused for the cottages' rating later.
- **core.js:** `vanView` / `vanSt`, `moodPanel`, `data-van` actions. Evan follows into the van.
- **Tests:** a "the campervan" block.
- **Round 98b:** the van's inside is redrawn as a long, narrow van seen from the back doors: the bed across the far end under the roof window, side windows with curtains, lights down both walls, the kitchenette and table along the sides. A narrow walkable aisle (`bounds` [182,210,338,612]).

### Round 99: farm life (Wildflower Farm gets deeper); home goats give goat's milk
- **Home goats** (pets.js, the animal run) now give `goatmilk`, not `milk`, so goats always mean goat's milk. Milk comes from the farm's cows and the stand.
- **Trust** (`h.trust`, `LEVELS`, `levelOf`, `gainTrust`; core.js `farmTrust(n)` celebrates each new level):
  - Earned from chores: hay 2, brush 1, muck out 2, milk 1 (2 for milking the herd), collecting hives about 1 per frame, turning cheese 2 a day, latching the gate 1, catching a runaway goat 3, a request 10.
  - **Helper (0).**
  - **Trusted hand (40):** Mel's own hive (`h.myHive`, at `MY_HIVE_SPOT` with a flag, renameable; gives `MY_FRAMES` 4) and her own veil.
  - **Apprentice (100):**
    - The press offers brie, halloumi and smoked (`lvl: 2`).
    - At the extractor, frames can be cut as `honeycomb` and jars creamed into `honey_cream`.
  - **Partner (200):**
    - A shelf at the farm stand (`stockShelf`; `hfTick` sells from it 8–6 at full price).
    - Nine cave shelves instead of six (`caveSize`).
- **Moods:**
  - `moodOf` is 0, 1 or 2: hay today or yesterday, plus a brush and a mucked-out stall (`muckOut`, per herd per day).
  - Yield: a cow gives 1/2/3 milk, a goat 1/1/2. Animals can now be milked unfed; they just give less.
- **The goat gate:** `latchGate` in the evening. If it wasn't latched the night before, a goat is out 60% of the time (`strayGoat`: a deterministic goat and spot). Tap the `stray` place to round it up.
- **Bees:**
  - `beeTime` counts rainy days as half (`rainyOn`). A hive left full past `SWARM_DAYS` (2) swarms (`swarmCheck`, in `hfTick`), losing the batch.
  - The panel warns when a hive is restless.
- **Cheese:**
  - `turnWheels` turns each ageing wheel once a day (`w.turns`).
  - `quality` is excellent (≥75% of its days turned), good (≥35%) or rustic. Excellent cuts give `<id>_ex` items (registered in hfarm.js from items.js, +5 price, a warmer line, icons with a star); rustic gives one wedge fewer.
- **Requests:** `REQUESTS`, one a day (`requestToday` by hash). Some ask for things (3 eggs, 2 apples, 2 carrots), others for a job done today (muck out both stalls, brush all the cows, turn the wheels, milk everyone, help Felix move a hive while he's there). They're shown in the new `farmhousePanel` (tap the farmhouse) with the trust bar and what's been earned.
- **New items:** `chz_brie`, `chz_halloumi`, `chz_smoked`, `honey_cream`, plus `_ex` versions of every cheese.
- **Tests:** a new "farm life" block. The old cheddar check now expects a rustic five wedges.

### Round 100: rain all year, everyone's own rain gear; fishing
- **Rain** (village-extras.js `rainLevel`): 0 dry, 1 light shower, 2 downpour. Nov–Jan: 34% downpour, 10% shower. Other months: about 14% shower (about 12% measured). `rainyOn` = any rain; `stormyOn` = downpour (only that calls off the family paddle). The `#rain` overlay gets class `light` for showers; the arrival line says "A light shower today. Brollies up!".
- **Rain gear** (people.js):
  - `rainGearFor(seed, {coat, brolly})` gives each villager their own: a coat for about a third of them, otherwise a brolly. Brolly patterns: solid, stripe, dots, scallop, check, clear, paper. Colours come from `BROLLY_COLS` / `COAT_COLS`.
  - `brollyArt`, `hoodArt`, `coatArt` (class `rcoat`); coats bring wellies and sleeves.
  - npcs.js `makeNode` adds `look.rain` outdoors (`OUTDOOR`) on rainy days. Anyone holding a prop in the right hand gets a coat; no gear on a paddleboard.
  - Mel: `#melRain` with `MEL_BROLLY` (periwinkle, white dots). Evan: `#evanRain` hood, class `raincoat` (yellow `--tee`, `.esleeve`, `.welly`). Both set in core.js `dressRain()` from `dressMel`.
- **Fishing** (fishing.js; art/fishing.js):
  - Spots: places `fishriver` (base), `fishlake` (field), `fishsea` (shore), each with a post (`fishSpotArt`).
  - `FISH`: 17 entries by spot, `when` (day/dawn/dusk/night), `rain`, weight, size and `hard`. The golden koi is dusk on the river; `F.fish.koi` (up to 3) is drawn in the home pond (`koiArt`). The boot and sea glass are journal-only.
  - Bait: `BAIT_DAY` 3 worms each morning, plus 1 per quest (`countQuest` calls `addBait`), up to 20.
  - Rod 80, better reel 400 (green zone ×1.35).
  - A cast: bite after 2–6 s; the marker sweeps (`DUR` 900 ms each way, `markerAt`). Reeling in the green lands it (`land`); reeling early loses it; it escapes after `ESCAPE` 3.5 s.
  - Panel `fishPanel` (Fishing / Journal tabs). Mel's `#melRod` (class `bite` when it bites). core.js: `fishSpot`, `fishSt`, `fishGo`, `fishBite`.
  - New items (kitchen ingredients): trout, crayfish, sardine, mackerel, seabream, squid, octopus. Other fish give the existing `fish` item.
  - Seven seafood tapas, all year: sardinas, escabeche, calamares, pulpo, dorada, trucha, cangrejos.
- **Tests:** "rainy days" and "fishing" blocks.

### Round 101: balance (phase 1) and more uses per item (phase 4)
- **Phase 1:**
  - Quests pay 8 (`QUEST_PAY`, was 5), including Sunsama and treadmill subtasks. Finishing a routine pays 8 (`ROUTINE_DONE`).
  - Wine: price elasticity, `winePf(s)` = (style price / price)^1.3, capped at 1.6. It applies to shop bottles and glasses, the market stall, the wine club and tourist souvenirs. The shelf shows "pricey: fewer buyers" or "a bargain".
  - Cacao beans cost 25 a sack (`SACK`, was 10).
  - Catch-up is 24 h everywhere: vineyard and orchard were 12 h; Scoop, Cocoa and farm were 2 days.
  - Ma Ma's farm shop sells 5× more (.008/min).
  - The kitchen press takes goat's milk. Larder **groups** (kitchen.js `ALT`, `larderCount`, `GROUP_ICON`): cheese (deli, press or any `chz_*`), milk (milk or goatmilk), farmcheese, halloumi, bluecheese, cheddar, honey (any honey jar, creamed included), petals (garden tulip or sunflower). Farm cheeses, honey jars, honeycomb, yoghurt, pears and figs can be brought into the larder.
- **Phase 4:**
  - New small plates: farm cheese board (12), honey cake, flower shortbread, blueberry tart.
  - New tapas: huevos rotos, Ma Ma's tomato and egg, yoghurt with honey, grilled halloumi with honey, Honeybrook blue with pear, apple and cheddar tostas, leek and cheese tart, honeycomb with farm cheese. That makes 28 tapas.
  - Peas now run spring and summer; leek soup autumn and winter. Pea and mint gelato (`INGR.pea`).
  - **Chef's request** (`requestOf(day)`): a villager craves one in-season tapas; as the tapas of the day it sells at 1.5× (`tapasPrice`). Pilar picks by `tapasPrice`.
- **Parked (Mel said not yet; keep for later):**
  - **Phase 2, stars:** a real-life-only currency for big buys. On hold: Mel doesn't want stars piling up with nothing else to spend them on.
  - **Phase 3, ongoing costs:**
    - Staff wages with a Sunday report (takings − wages − ingredients).
    - Train tickets to destination screens (150–600 a trip).
    - Van road trips (fuel and campsite fees).
    - A weekly animal feed bill.
  - **Phase 5, growth ladder and small wins:** Honeybrook Woods, buying and renting cottages, and a collection book with stickers for fish, flavours, wine labels and cheeses.

### Round 102: phase 4, the rest
- **Hen treats** (pets.js `canTreat`, `scatterTreat`; `P.treat` = day): one garden sunflower scattered in the run (a button in the run panel). For the rest of that day every grown hen lays 2 eggs a meal. `feedOne` now returns `egg` as a count.
- **Petal syrup** (kitchen.js `makeSyrup`, `SYRUP_PETALS` 3): made at the larder from 3 garden flowers (the `petals` group: tulip or sunflower). It gives 2 `syrup` items in the backpack.
  - Uses: gelato (`INGR.syrup`, "Petal"), a bonbon filling (via INGR), and the new small plate "Lemon and petal posset" (milk + lemon + syrup, 4 plates at 7).
  - Lemons and syrup are now kitchen goods. Pea is excluded from bonbon fillings.
- **Bouquet orders** (orchard.js `orderOf(day)`, `fillOrder`, `ORDER_PAY` 25): six days in seven, a villager asks for a bouquet for an occasion. It shows in Ma Ma's farm shop (not the market stall); hand over any `bq_*` for 25 coins, once a day (`o.orderDay`).
- **Ma Ma's tomato and egg** (core.js `sitForDinner`): at the first sit-down of a family dinner, if Mel has 2 tomatoes and 2 eggs, Ma Ma cooks it (+2 XP, a line from Ma Ma and Evan; `S.tomeggDay`). If Mel has only some of them, the dinner line says what's needed.
- **Tests:** "flowers, eggs and Ma Ma's tomato and egg" block.

### Round 103: Honeybrook Woods, bike hire, the river taxi, villagers on the new screens
- **Woods screen `hwoods`** (art/hwoods.js), east of the cottage lane and above Makers' Lane:
  - Along the top, the railway runs into a tunnel under the hill (the hill is drawn after `trainLayer`). rail.js `WINDOWS.hwoods`: east-bound trains pass 3 minutes after their station time, west-bound 2 minutes before.
  - The cliff and waterfall feed the pool, which feeds the Honeybrook (west, under the station) and the river (`RIVER`, south-west to Makers' Lane). `riverPath(pts, w)` is reused for the lane.
  - Places: `ranger` (cabin, `rangerPanel`), `forage`, `lookout`, `fishpool` (4th fishing spot: minnow, brown trout, grayling; the journal now has 20), `taxiwoods`, `bikeswoods`. Gates: `toLaneW` (to hlane) and `toMakersW` (to lane).
  - The cottage lane gets the `toWoodsL` gate (top-right) and `bikesst`. Makers' Lane gets the river down its west edge (with a plank at the town gate), the `toWoodsM` arch at the top, and `taxilane`.
- **Foraging** (game/woods.js `forage`, `F.woods.forageDay`): once a day, by season. Spring: 3 wild garlic. Summer: 4 blackberries. Autumn: 3 mushrooms (+1 if raining). Winter: 4 chestnuts.
  - Kitchen: wild garlic tortilla (spring), wild mushrooms on toast and roast chestnuts with honey (autumn and winter), and the blackberry crumble small plate.
  - Gelato `INGR` gains blackberry and chestnut (so they're bonbon fillings too).
- **Bike hire** (game/transport.js; art/transport.js `bikeRack`, `bikeArt`):
  - Racks at the station, the woods and the town square (`bikesvillage`).
  - `hireBike`: 5 coins for 60 minutes (`F.bike = {until, col}`). goals.js `ride` returns "bike" while it's out; speed 1.3 (scooter 1.6, car 2.5). `bikeExpired` runs in the periodic tick.
  - Mel shows `.rideBike` (class `biking`) while moving.
  - Villagers: `look.bike` draws a bike under them in personArt. In npcs.js they move at 86 instead of 48 and get raincoats rather than brollies.
- **River taxi** (`STOPS`, `taxiPanel`, `takeTaxi`, core.js `rideTaxi` with a 2.6 s `.taxiride` overlay of the launch and riverbank):
  - Stops: waterfall pool, Makers' Lane, home jetty (`taxihome` by the bridge), the lake (`taxilake`) and the foreshore (`taxishore`).
  - Runs 7am to 9pm; 4 coins any stop. Stops on existing screens are drawn by `transportArt(scene)`.
  - Why a river taxi and not a bus: it follows the river that already runs from the waterfall to the sea. The foreshore stop is one gate from the flower farm.
- **Schedules:**
  - New ranger **Wren**: bikes up Makers' Lane at 7:30, walks the woods 8 to 5, lunch at the cabin, fishes the pool on Saturday evenings.
  - New prop `fish` (a rod) via `PROPS`.
  - New slots:
    - Okada: woods walks Tue/Thu (through the station lane), fishing the lake Sun.
    - Juniper: bike rides Mon/Wed/Fri at 7 and Sat; the Tue 7:40 train.
    - Bo: the bay Wed/Fri lunch, bike Sat.
    - Opal: the farm stand Sat, woods Sun.
    - Theo: woods Sat, the bay deck Sun.
    - Hana: the farm stand Mon/Thu at 7.
    - Celeste: foraging Mon.
    - Gong Gong: fishing the lake Sun, the farm Tue (with Ma Ma).
    - Mei: woods Sun.
    - Felix: the 7:40 milk train daily, the barn Mon/Wed/Fri afternoons.
    - Mateo and Lila: inside Honeysuckle in the evenings. Noor: inside Clover.
    - Mum: woods Wed. Dad: fishing off the pier Sat. Marcus: bike Sun.
    - Angelina: the bay Sat. Darren: woods Sat.
    - Holiday-let guests: a bike ride and a lookout walk in the woods (tours.js `letSlot`).
  - npcs.js `outdoors` now uses `OUTDOOR`, so hats stay on at the bay, farm, lane and woods.
- **Fixes:** runtime-registered items (fishing catches, forage finds) now get `ico: id`. The backpack crashed without it.
- **Tests:** the "Honeybrook Woods, bikes and the river taxi" block. The fishing journal now expects 19 locked, the autumn stove 26 tapas.

### Round 104: backstories, and the family at the night market and fair
- **Family at events** (tours.js `FAMILY_EVENTS`, `familyAtEvent`, checked in `eventSlot` after the stall keepers):
  - Night market, Tuesday: Ma Ma and Gong Gong 5:45 to 7, Marcus and Angellina 6:30 to 8:30.
  - Night market, Thursday: Mum and Dad 6 to 8, Darren 7 to 8:30.
  - Fair: Mum and Dad 10 to 12, Ma Ma and Gong Gong 11 to 1, Darren 1 to 3, Marcus and Angellina 1 to 3:30.
  - The Sunday market was already in their routines.
- **Backstories** (data/stories.js `STORIES`; game/stories.js):
  - 25 villagers, 3 to 6 chapters each, told in bubbles on tap. npcs.js `tapNpc` runs `api.story`, chaining the bubbles one after another.
  - When: one chapter per villager per day, only when `F.storyDay` is today (core.js `countQuest` sets it, so stories need a real quest done that day), after the intro, and once the chapter's gates are met (`cocoa`, `cellar`, `trust1`, `fish5`, `bouquet`, `<npc>:<n>`).
  - A ready chapter shows a "…" cue (`.storycue`, class `story`), and the hello bubble becomes "Mel! Got a minute?".
  - The heard chapters are listed as "Stories so far" in the friendship view (`storiesHTML`). State: `F.story = {heard, day, log, flags}`.
- **The threads:**
  - The old chocolatier, Marchand & Fille (1962), which became the Cocoa Room: Celeste's family. Grandfather Henri, mother Margaux, brothers in Lyon who wanted it sold.
  - Marco and Margaux were sweethearts; his first red was named for her.
  - Dad painted the Marchand label at art school in the city. Dad and Mum met when she brought her cracked guitar into the music shop where he worked; the family moved here together from the city when Ma Ma found the orchard.
  - Bo carved and kept the old sign.
  - Mateo's abuela was Margaux's tempering girl.
  - Opal paid the building's rates for nine years.
  - Okada's one undelivered letter was from Hana's father.
  - Juniper is the Gazette's secret poet "J."; Theo collects the poems and leaves pressed flowers.
  - Elena and Marcus worked at the same city bank; Marcus starts helping in the dairy on Saturdays, nudged by Angellina.
  - Felix's first bees swarmed in Ma Ma's apple tree.
  - Mei's mother was Ma Ma's dearest friend (a bouquet for her birthday).
  - Wren is Bo's niece; the gran was the last ranger.
  - Noor's city rescue closed.
  - Tomo is Pilar's nephew; Pilar fixes Sofia's nonna's fior di latte.
  - Farid trained in his uncle's bakery.
  - Gong Gong taught Darren to fix things.
- **Rewards** (`REWARDS`):
  - henri: `s_recipebook` keepsake and 2 `s_praline`.
  - margaux: a "Margaux 1984" bottle in the cellar.
  - label: `s_label` keepsake.
  - blossom: a jar of orchard blossom honey.
  - toast: 2 `s_toast`.
  - sign: the `flags.sign` Marchand & Fille sign on the Cocoa Room in bay.js.
  - koi: koi weight 3 → 7.
  - bouquet: uses up one `bq_*`.
  - nonna: 2 `s_nonna`.
  - pastry: a tapas, "Farid's honey and pistachio pastries".
  - Game-changing flags are re-applied each render (`applyFlags`). Story items live in stall-goods.js (not sold anywhere).
- **Tests:** "stories and the family out at the fairs" block.

### Noted (Mel, after round 104): the boat travels to other towns
- Once bought, the dolphin cruise boat (goals.js `boat`, moored at the foreshore) should also take Mel to other towns along the coast, alongside the dolphin cruise.
- It is one of three ways to destination screens: the train (tickets at the station window), the campervan (road trips), and the boat (coastal towns). The destination screens aren't built yet; see the proposal in chat.
- **Mel's picks for the boat (build later; the boat is a big goal, so its towns should feel big):**
  - **Saltwick Harbour:**
    - Fish market: lobster, clams, onions, sea salt, seaweed.
    - These are things you can't get in Honeybrook. They feed new tapas, and sea salt and seaweed go into gelato and bonbons through the normal discovery (sea salt + dark chocolate → sea salt dark chocolate gelato; savoury seaweed flavours too).
    - Also: the chandlery, a café on the quay, the lighthouse.
  - **Puffin Isle:** the lighthouse keeper, rock pools, seabirds, sea glass.
  - **Both:** a souvenir collection, locals (with stories), and **picnics**. No accommodation.
- **Towns in general (Mel's picks):**
  - A town is **2×2 screens** (four screens), more interesting than one.
  - Visits are day trips: stay as long as you like, then travel back home. There's no overnight stay, and the van doesn't count.
  - **Train towns are commissioned:** Mel names an inspiration ("a little town inspired by Ronda / Kyoto / Provence / the English countryside") and it gets built to the shared town template.
  - **Campervan:** click the parked van to open a **roadmap**. Each stop on the map is a single screen with something to explore. From each screen, click on to the next stop.

### Round 105 (in progress)
- Reopening the game puts Mel back where she was (`F.where`, written by `save()`, restored at boot) if it's the same game day. On a new day she wakes at home. Mel's room and Evan's room always start fresh.
- Tulip bulbs are on sale autumn to spring, and sunflower seeds summer and autumn, so there are garden flowers (petal syrup, shortbread, hen treats) in every season.

## DESTINATIONS PLAYBOOK (read before building any town or trip)
Mel's rules for towns reached by boat, train and campervan. **Every new town or route starts with a detailed plan for Mel, and nothing is built until she approves it.**

### 1. Plan first (required, every time)
Write the proposal for Mel covering every item below. Only build after she says go.
- **Inspiration and feel:** what real place it draws on (for train towns Mel names it, e.g. "inspired by Ronda / Kyoto / Provence / the English countryside"), and the mood in a line.
- **Geography:** terrain, water, slopes, cliffs, gorges, coast and orientation. Where the sun and light fall. How the four screens join physically (for example a gorge splitting the town with a bridge across it, terraces climbing a hill, a harbour wall curling round). **It must not feel like a repackaged Honeybrook**: different ground colours, path shapes, building forms, roof styles and materials.
- **Layout:** a sketch of the **2×2 grid** (four screens): what's on each screen, where the gates between them are, where you arrive (station, quay or parking), and walkable areas versus obstacles.
- **Vary where you arrive (Mel, round 131):** the station must not always be on the top-left screen. Ronda and Kyoto arrive top left, Jeju bottom right (the stone village), Cinque Terre top right (the foot of Corniglia's steps). Pick a different corner each time.
- **Flora and fauna:** the local trees, plants, flowers and crops, and how they change with the seasons (for example cork oak, almond blossom and orange trees for Ronda; maples, moss gardens and bamboo for Kyoto). Plus birds and animals.
- **Local goods:** three to six things you can't get in Honeybrook, each with at least one use back home (a tapas, gelato or bonbon ingredient through normal discovery, a gift, decor), with prices.
- **Places:** a market or shops, a café or tea house, a landmark, a picnic spot, and anything special to the town.
- **Locals:** two or three villagers, with routines and a short story arc for the story system.
- **Souvenir collection:** what to collect and what completing it gives.
- **Family in the town:** lines, favourite spots and acts for each family member (see section 4).
- **Getting there:** the travel mode, the cost, and the arrival and departure flow.
- **Balance:** what it costs, what it earns, and how it fits the in-game versus real-life balance.

### 2. Town template (once approved)
- **Screens:** four outdoor screens (2×2) joined by gates, with their own palette and art file (`src/art/town-<id>.js`) and their own obstacles and bounds. They're not linked to Honeybrook's BRIDGES; travel is the only way in or out.
- **Interiors (Mel, round 116): every new town gets four to five interior screens**, more if Mel asks for them (Ronda has six). You go in through the door of the matching place on an outdoor screen.
  - **Layout:** each room's layout is ours to design: its own floor, walls, light and furniture, kept calm with a few strong pieces and plenty of floor.
  - **Detail around the edges (Mel, round 117):** rooms must not feel bare. Fill the walls and edges: shelves and displays full of the shop's goods, plenty of tables and chairs in cafés and bars, plants in the corners, crates, jars, lamps, benches, signs. Keep the middle of the floor and the paths to the spots clear, so it stays calm. Add each new piece of furniture to TOWN_OBST so people walk round it.
  - **A cultural activity in two or three rooms (Mel, round 117):** something specific to that culture that Mel can take part in, more than a speech bubble.
    - Examples: a flamenco corner with a little stage in Ronda's tapas bar; a monk with a meditation corner in a Kyoto temple.
    - Mel joins in (a short interaction or mini-moment with a result: clapping the rhythm, a breathing exercise, a lesson), and Evan can join in too, since he usually comes along.
    - Plan these in the town proposal.
  - **Family acts are new in every town (Mel, round 121):** never reuse what the family did in an earlier town. In Ronda, Mum danced, Dad sketched, Ma Ma haggled, Gong Gong dozed, Marcus took photos, Angelina took notes, Darren counted steps and Evan chased pigeons, so none of those again. Check every earlier town's `acts` and `lines` before planning, and add new animations where needed. Used so far: Ronda (dance, sketch, haggle, doze, photo, notes), Kyoto (parasol, wheel, cranes, go, skewer, brush, fortune), Jeju (kite, luck, pick, nets, stack, tandem), Cinque Terre (sunbathe, fish, knit, bocce, poles, row, read). Evan's: pigeons, koi, rock pools, sandcastle.
  - **Shopping corners and thoughtful touches (Mel, round 117):** Mel loves shopping. Give rooms different corners that sell different things, a wide variety rather than one short list, and add small, unexpected but thoughtful touches: a free flower for Evan, a stamp on a postcard, a shop cat, the owner remembering her.
  - **People:** each room has people in it, locals and tourists with routines across the day, two to four at a time, so it never feels empty but never crowded. The family follow Mel inside.
  - **Music:** each room has its own live track in audio.js, different from the town's street music and from every other room.
  - **How it's built:** list the rooms in `rooms` on the town (door, name, music, party spots, the line said on entering). Add a TOWN_PLACES entry with the room's id so the Exit works, its bounds and obstacles in TOWN_BOUNDS and TOWN_OBST, and its art in `src/art/<town>-rooms.js`. Things to tap inside use `data-rdspot` (core.js `roomSpot`).
- **Day trips only:** no accommodation. Stay as long as you like, then travel home. A trip ends when the game day ends, and Mel wakes at home.
- **Resume:** reopening the same day puts Mel back where she was in the town (`F.where`). The trip state is saved in `F.trip`.

### 3. Getting there, and who comes
- **Boat** (a big goal; Saltwick Harbour and Puffin Isle): up to **8 people** including Mel. A small fuel cost per trip. Daylight only, not on downpour days.
- **Train** (station window tickets): **any number of family members**, but **a ticket for each person**, priced by distance.
- **Campervan** (owned): up to **5 people including Mel**. Tap the parked van to open the roadmap; each stop is one screen with something to explore, and you choose the next stop from there. Drive home from any stop.
- **Picking the party:** a family picker before leaving (Mum, Dad, Ma Ma, Gong Gong, Darren, Evan, Marcus, Angellina), with the cost shown per person.

### 4. Family on a trip (checked against the code: works with these guards)
- **Schedules:** add a `tripSlot` at the **top** of npcs.js `slotAt`. Party members are in the town all trip day; everyone else carries on as normal; routines resume the next day.
- **Guards (each needs a fallback):**
  - Orchard tours: Ma Ma, Gong Gong and Darren lead some, so substitute Farid or Mei.
  - Mum's morning exercise class: "away today" note.
  - Ma Ma's Sunday stall: Farid or Mei keeps it.
  - Family dinner: if the host is away, move it to the next house.
  - Ma Ma's tea and in-person gifts: say where they are ("Ma Ma's in <town> today"); posting a gift still works.
  - Evan: follows Mel only if picked (`evanHere` must include town scenes); otherwise he stays home.
  - Quests: walking to a quest spot from a town says "head home first" (`nextHop` has no route from a town).
- **Per-town flavour** (data on the town):
  - `familyLines[npc]`: tap and hello lines for that town.
  - `familySpots[npc]`: favourite spot and act per screen (Dad sketching the view, Ma Ma haggling at the market, Gong Gong fishing, Evan chasing pigeons, Mum dancing to busking music, Marcus photographing, Angellina people-watching with a notebook, Darren at a flea market or hardware stall).
  - The party follows Mel between the town's screens and settles at their favourite spots, with an occasional town-specific remark.
- **Tests per town:** the party appears in the town; nobody in the party appears in Honeybrook; each guard works; the per-town lines show; resume mid-trip works; trip end returns home.

### 5. Ideas already agreed
- **Saltwick Harbour (boat):**
  - Fish market: lobster, clams, onions, sea salt, seaweed. These feed tapas, and gelato and bonbons through discovery (for example sea salt dark chocolate).
  - Also: the chandlery, a quay café, the lighthouse, picnics, locals, souvenirs.
- **Puffin Isle (boat):** the lighthouse keeper, rock pools, seabirds, sea glass, picnics.
- **Train towns:** commissioned by Mel by inspiration, each with a detailed plan first.
- **Campervan:** the roadmap of single-screen stops, with stamps for stops visited.
- Tests: `browser.newPage` in smoke.mjs sets `window.__mapleNoResume` unless the page asks for `{resume: true}`; core.js skips the resume when that flag is set.

### Round 106: tidier home river, two storytellers a day
- The home river's separate river taxi stop is gone. The taxi now stops at the little jetty (`homejetty`): its panel (goals.js `jettyPanel`) offers "Paddle to the foreshore" or "Take the river taxi" (`data-taxiopen` sets `woodsView = "taxihome"`). `STOPS.taxihome.at` is the jetty (150,140).
- Stories: at most **two villagers a day** tell a chapter (`TELLERS_PER_DAY`). Today's tellers are the first eligible villagers in an order hashed by day; once two have told theirs, no more cues or chapters until tomorrow.

### Round 107: Ronda, the first train town (trip system + the four screens)
- **Data:** `src/data/towns.js`. `TOWNS.ronda` holds the fare (40 a person, Evan free), the hours (out 7am to 6pm, back until 10pm), the screens, the arrival point, the station place, the music track, family `spots` and `lines` per screen, and `say` lines for the places. `TOWN_PLACES`, `TOWN_BRIDGES`, `TOWN_ARRIVE`, `TOWN_OBST` and `TOWN_BOUNDS` are merged into world.js (VILLAGE, OUTDOOR, BRIDGES, ARRIVE) and paths.js (OBST). `townOf(scene)` returns the town id, or null for Honeybrook.
- **Trips:** `src/game/trips.js`.
  - State: `F.trip = {town, day, party, from, done?}`. `tripOn` gives the live trip (null once done, or on another day).
  - Functions: `buyTrip`, `endTrip`, `fareFor`, `ticketPanel` (the family picker), `homePanel` (the town station).
  - `tripSlot` is the **first** entry in npcs.js `slotAt`. Party members are wherever Mel is in the town (`follow`: they walk in from behind her to their spot); while she's on the train they're nowhere.
  - `initTrips(() => F)` takes a getter (F can be swapped by a cloud sync) and hands tours.js its `setAway`.
- **Guards** (tours.js `awayToday`):
  - Tour guides skip anyone away; Farid takes Darren's tour.
  - Mei minds Ma Ma's market stall.
  - `classOn` is null when Mum is away, and `joinClass` explains why.
  - `dinnerOn` moves to the next house when both hosts are away.
  - Couriers don't come to towns.
  - Mel walks in towns (no Honeybrook bike, scooter or car), and it doesn't rain there.
  - `go()` refuses a target in another town ("head home first"), and `questMark` points to the town's station.
  - The default line says quests keep till home.
- **core.js:**
  - `trainRide(text, town, then)` is an overlay (`.taxiride.trainride`; art in `trainRideArt`).
  - `startTrip` / `tripHome` / `townSpot` handle the trip and the town's places.
  - `townTick`: the occasional family remark, and the forced last train at 10pm.
  - `liveNow()` picks the live music: "ronda" in the towns, jazz at the night market.
  - `setScene` saves on town screens, so resume works.
  - Resume into a town only while the trip's on.
- **Music:** audio.js `TRACKS.ronda` (live). A plucked "guitar" tone (bright attack, filter closing), strummed 3+3+2, and the Andalusian cadence Am–G–F–E with a Phrygian top line (`lines`).
- **Art:** `src/art/town-ronda.js`.
  - Palette `C`; helpers `casa`, `tileRoof`, `reja`, `shutters`, `balcony`, `pot`, `bougain`, `orangeTree`, `cypress`, `oliveTree`, `planeTree`, `pinsapo`, `almond`, `pricklyPear`, `lantern`, `gate`, `vultures`, `swifts`, `pigeons`, `cat`, `gorgeBand`, `railing`, and `valley`.
  - Seasons drive fruit and blossom, plane leaves, valley colours, bougainvillea and swifts.
- **Not yet (rounds 3 and 4):**
  - Places are lines only for now: the market, tapas taste-to-learn, the sweet shop, the convent, tiles and the bench, the picnic, and Tempranillo.
  - The locals: Carmen, Rafael, Lucía and Manolo, plus Pilar's chapter.
  - Family acts: dance, sketch, haggle, doze, count, jog/photo, notebook.
- **Tests:** smoke "a day trip to Ronda".
- **Round 3 (places, goods and recipes):** `src/game/ronda.js`, with data in towns.js (`TOWN_GOODS`, `TILES`, `TASTINGS`).
  - **The market:** almonds, Seville oranges, olive oil, jamón, payoyo, membrillo and a picnic basket. From the second visit (`F.ronda.days`), Tempranillo cuttings: 3 for 120 (`vineyard.addCuttings`; `v.tempra` unlocks the grape in the plant, crate and barrel panels).
  - **The tapas bar:** tasting sets `F.learned[id]`. kitchen.js `TAPAS` entries with `learn: true` (salmorejo, ajo blanco, jamón croquetas, payoyo with membrillo, orange salad) show on the stove, and get picked by Pilar, only once learned (`knows`). They're never the chef's request.
  - **New small plates:** salted almonds, bread with oil.
  - **Ingredients elsewhere:** almonds, Seville oranges, membrillo and olive oil are gelato ingredients (scoop.js `INGR`), and so bonbon fillings too.
  - **The sweet shop and convent:** yemas and almond cake; convent biscuits (all gifts).
  - **The tile shop:** 8 tiles (orange in winter and spring, geranium in spring and summer, almond blossom in winter). All eight set `F.ronda.bench`, and core.js draws `tileBench(236, 548)` at home. Also a painted fan and cork coasters (gifts).
  - **Picnic:** a picnic at the Alameda balcony uses the basket (`F.ronda.picnics`).
  - **Tempranillo** (vineyard.js `STYLES.tempranillo`): 12h in the barrel, 28 coins a bottle. It has its own wine names and colours (wine.js and vineyard art), and Marco fills it first.
- **Round 4 (locals and family):**
  - **Locals:** Doña Carmen, Rafael, Lucía and Manolo are in data/npcs.js with `local: "ronda"`. Their routines are on Ronda's screens only, and they're left out of the who's-where directory.
  - **Stories:** they have stories in data/stories.js. stories.js `LOCALS` tell theirs on a trip day without a quest; the two-a-day limit still applies.
  - **Story gates:** `ronda2` (a second visit) and `tiles4`.
  - **Pilar and Carmen:** Carmen's chapter 3 (needs `pilar:2`) reveals Pilar's mother Rosario and gives 2 yemas. Pilar's chapter 4 (needs `carmen:3`) follows.
  - **Family acts:** `TOWNS.ronda.acts` drives them through trips.js `tripSlot` (at a spot, in hours; slots `glide` between spots):
    - Mum dances while Manolo plays (11–14, 18–22).
    - Dad sketches (bridge, Alameda).
    - Ma Ma haggles at the market (8–14).
    - Gong Gong dozes behind a newspaper on a bench.
    - Marcus photographs.
    - Angellina takes notes.
    - Darren wanders the steps.
    - Evan comments on each screen and sticks by Mel on the bridge.
  - **Art and props:** the props are people.js extras (`guitar`, `sketchbook`, `camera`, `notebook`, `newspaper`; npcs.js `PROPS`). The animations are in npcs.css (`act-guitar`, `act-dance`, `act-haggle`, `act-sketch`, `act-doze`).

### Round 108: trousers, the letterbox flag, and running the kitchen
- **Wardrobe:** a bottom that isn't shorts or a skirt shows long trouser legs (`.otrouser` in index.html). The hips (`#oHips`) lose the shorts hem, so it reads as one garment (core.js `applyWear`).
- **Letterbox:** only the newest daily paper and the newest weekend edition count as unread (core.js `stalePapers`).
- **Kitchen:**
  - `k.keep` (larder id -> count): the larder's keep steppers; Pilar never uses kept stock (`canSpare`/`useSpare`).
  - `k.pilarNo` (Pilar's list on the stove): dishes, "tapas", "bread" and "press" she may not do on her own.
  - Tapas: `v.tapasList` (up to `TAPAS_MAX` 3 a day; old `v.tapas` migrates in `vineState`).
  - `v.tapasPlan` = {day, ids}: tomorrow's tapas, applied by `tapasAll` on the day.
  - Fold-outs remember being open (`KP`).

### Round 109: the greenhouse, herbs and gambas (the olive mill and grove come next round)
- **Greenhouse:**
  - `GOALS.greenhouse` (400) turns the garden's old shed into a glass house (art/greenhouse.js `ghOutside`, drawn in farmArt with `data-gh="door"`).
  - Inside is `INNER.greenhouse` (parent farm), drawn by `greenhouseArt`.
  - Six beds (`F.gh.beds`, game/greenhouse.js). The misters keep them damp, so there's no watering, and quest boosts apply (`ghBoost`).
- **Herbs:** `CROPS` garlic, basil, mint, rosemary, chives, thyme (`herb: true`). The `<herb>_seed` packets are greenhouse-only (`greenhouse: true`, `needs: "greenhouse"`).
- **Out-of-season seeds:** every seasonal seed has a `gh_<seed>` twin (×1.5 price). Hana's seed shelf shows a twin only while the ordinary seed is out of season, and only once the greenhouse is built. The garden's plots don't take greenhouse packets.
- **Uses:** herbs are kitchen GOODS. Basil, rosemary and thyme are gelato ingredients (and so bonbon fillings); mint already was.
- **New tapas:** gambas al ajillo (3 shrimp, 2 garlic, 1 olive oil), rosemary potatoes, tomato and basil bruschetta, chive omelette, and roast pumpkin with thyme.
- **Shrimp:** a sea catch in the morning (fishing.js `FISH.shrimp`).
- **Garden fence:** there's a gate gap in the top fence (x 232–288) and stepping stones to the greenhouse door.

### Round 110: the old mill and the olive grove
- **The mill:** `GOALS.mill` (350). The windmill on the cottage lane (spot `windmill`) opens the goal panel; once owned, it goes inside the `mill` scene (`VILLAGE.mill` holds its door, so Exit works; art/mill.js `millArt`).
- **Pressing:** tap the millstone or the press for `millPanel` (game/mill.js). 3 jars of olives make 1 bottle, up to 4 bottles a pressing, 1 hour; then "Bottle it" puts them in the backpack. Olives come from the backpack first, then the vineyard's `v.oliveCrate`.
- **The grove:** `SHOP.grove` (300, needs the olive tree) adds four small trees in a row on the top-left terrace of the vineyard (place `grove`, `grovePanel`). 8 jars every 8 hours (`pickGrove`).
- **Workers:** Marco and Ines (help.pick) pick the olive tree and the grove on shift into `v.oliveCrate` (`takeOliveCrate`).
- **Round 111: selling the catch:** fishing.js `sellCatch` and `CATCH`. A "Your catch" section at every fishing spot lets you sell one or "Sell the lot", at the same prices as the market Sell tab; the everyday "fish" item now sells for 3.

### Round 112: Friday evenings
- **Aperitivo** (tours.js `aperitivoNow`, Fri 4:30–7):
  - More villagers at the tasting tables.
  - In vineyard.js `sellTick`: footfall ×1.6, more plates (walk-ins `.005` vs `.0016`, 90% of glasses come with a plate), and 20% tips while Mel serves.
  - The everyday walk-in plate rate went up too (`.001` → `.0016`).
- **The bonfire** (`bonfireNow`, Fri 7–10, on the bay beach at `FIRE`):
  - `bonfireSlot`: the family on logs, with Dad playing guitar.
  - The fire pit is always drawn; it's lit on Friday nights (art/friday.js).
  - The bonfire panel releases the week's lanterns (friday.js `weekQuests`/`releaseLanterns`, once a Friday). `lanternFlight` draws them in `#fxLayer`, begun at `getCurrentTime()`.
- **Sal's fish van** (`vanNow`, Fri 5–10, place `fishvan`): sells worms ×5 (6), clams (4) and lemons (3), and buys the catch ×1.5 (`sellCatch` mult).
  - New tapas: clams with garlic and lemon (`almejas`).
- **Kites:** the `kite` item (Hana's Family shelf, 12 coins). The field's place `kitefly` flies it for a minute (`S.kite`, `kiteArt`), and Evan runs along.
- **Still to come (round 113):** movie night on the field (the last Friday of the month) and a small Friday market at the bay.

### Round 113: movie night and the Friday bay market
- **Movie night** (tours.js `movieNow`: the last Friday of the month, 7:30–9:30):
  - A screen on the field at `SCREEN` with a little film flickering on it, blankets, and a popcorn cart (places `screen` and `popcorn`; art/friday.js `movieArt`).
  - The film is picked by the month (friday.js `filmOf`). Popcorn is a gift item.
  - `movieSlot`: the family and a few villagers on the blankets. It comes before `bonfireSlot` in the chain.
- **The Friday bay market** (`bayMarketNow`, Fri 4:30–8):
  - Three stalls (`BAY_STALLS`, places `bm0`–`bm2`) kept by night-market out-of-towners (`bayKeepers`). Each has four goods from everything the regular markets sell, a new mix each week (friday.js `bayStallGoods`).
  - Hiro sells kites on the beach (place `kites`). Buying goes through core `buy` (`bayMarketPanel`).

### Round 114: Mel's Friday feedback, and a calm screen
- Standing rule from Mel: new things must not crowd the screen. Aim for a calm feel: fewer props and people, labels left clear.
- The bonfire is the firepit at home (base scene), at `FIRE` [276,608]. Mel asked for it there. `bonfireArt` adds only the tap target, the big flames and a small label, because scenes.js already draws the stones. The family sits round it (`LOGS`), with Marcus and Angellina on the bench, and nobody stands in front of the flames. The lanterns drift up over the house. The bay keeps only Sal's van.
- The Friday market (`BAYMKT`, 4:30 to 7:15) is on the field, where the Sunday market stands:
  - `BAY_STALLS` along the top row, with Hiro's kites at `KITE_SELLER`.
  - Places `bm0`–`bm2` and `kites` are in the field scene.
  - The bay keeps only the van and the bonfire.
- Movie night (`MOVIE`, 7:30 to 9:30, last Friday of the month) also uses the Sunday market spot, with the screen at `SCREEN` [236,128]. It starts 15 minutes after the market packs up, and a test checks the gap. The family spread out over the field instead of bunching at the screen: Mum and Dad on the one blanket by the screen, Ma Ma and Gong Gong at the picnic spot, and Marcus and Angellina strolling round the exercise lawn (`LAWN_STROLL`). A test checks that no more than two sit near the screen.
- Omar is now Ezra. The id stays `omar`, so saves and schedules carry on.

### Round 115: sunset fishing, grilled sardines, and the farm path
- **Sunset fishing at the bay:** `SPOTS.bay` (place `fishbay`), Friday 5 to 8pm only.
  - `spotOpen` gates it, and the spot art is hidden outside those hours.
  - Fish: sardine, mackerel and sea bream (shared with the sea through `also`), plus two new ones: red mullet (`mullet`, sells 6) and a very rare bluefin tuna (`tuna`, sells 30).
  - Selling at this spot pays Sal's ×1.5.
- **Sal's van** sells three sardines for 9. That's the same as his buy price, so there's no profit in buying and selling back.
- **Grill at the bonfire:** "Grill the fish" in the bonfire panel uses up to 6 sardines or mullet, once a Friday (`grillFish`, `F.fri.grill`), and gives hearts and XP.
- **Farm path:** a path joins the lake field and Wildflower Farm, which sits right above it.
  - Field gate `toFarmN` at the top, at x=366, between the trees. Its label is hidden on market days because the stalls fill the top row.
  - Farm gate `toFieldH` at the bottom of the centre lane.
  - Both are in BRIDGES and ARRIVE, so routing now goes field↔farm directly.

### Round 116: Ronda's interiors, the leather workshop and churros
- **Six interiors**, each entered through its door outdoors (`TOWNS.ronda.rooms`, `townRoom`, `roomBehind`). `townOf` covers them too. Art is in art/ronda-rooms.js.
  - The tapas bar (`rd_tapas`): hams on the beam, a tiled dado, the zinc bar to order at, barrel tables.
  - Doña Carmen's café (`rd_cafe`): an arched window, a ceiling fan, the glass counter, marble tables. New: sit down for a café con leche and a churro (3), or churros con chocolate (4), via `cafeTreat`. Churros to take away (a family gift, 4).
  - The Arab baths (`rd_banos`): horseshoe arches, star skylights with shafts of light, a basin. Tap "Look up" for facts.
  - The Moorish garden (`rd_jardin`): a water channel and fountain, four myrtle beds with orange trees, tiled benches. Sit by the fountain.
  - The covered market (`rd_mercado`): an iron and glass hall, Rafael's stall (the market panel), fruit, ham, Rocío's flowers.
  - The leather workshop (`rd_cuero`): Mel asked for one in a blank house, so it's the lower-left house on `rd_old`, signed "PIEL · UBRIQUE". Inside are hides, a shelf of bags and Antonio's bench. The shop sells Ubrique leather: a wallet, a handbag, a belt, a notebook and a keyring, all gifts.
- **Each room has its own live track** (audio.js): `rd_tapas` rumba, `rd_cafe` waltz, `rd_banos` bells, `rd_jardin` water bells, `rd_mercado` bright strum, `rd_cuero` slow soleá.
- **New Ronda locals and tourists**, with routines spread over the rooms: Paco (waiter), Pepe (paper, siesta), Lola (shopping), Amina (baths guide), Joaquín (gardener), Rocío (flowers), Antonio (leather), and the tourists Ingrid, Kenji and Chloé.
  - Doña Carmen now works inside her café, and Rafael inside the market.
- **Inside rooms**, Mel, Evan and the villagers route round the furniture: findPath is on for town rooms.

### Round 117: fuller Ronda interiors (Mel: "a bit bare")
- **Edges filled, middles kept clear**, with new pieces in ronda-rooms.js (`palm`, `crates`, `tinaja`, `bench`, `niche`):
  - **Tapas bar:** a bottle shelf, a table for two each side, a barrel rack, a coat stand, an A-board, crates.
  - **Café:** six tables now, plus a newspaper rack, a cake stand, palms in the corners, a crate of lemons.
  - **Baths:** lamp niches, stone benches, tinajas, a plaque.
  - **Garden:** geraniums all along both walls, side benches, lanterns and jasmine by the gate.
  - **Market:** a spice stall, olive barrels, bread, crates.
  - **Leather workshop:** tall shelf units of bags, wallets and belts on both walls, fuller display tables, a saddle, a hat stand of satchels, boxes.
- **TOWN_OBST updated** for all the new furniture.

### Round 118: things to join in with in Ronda, shopping corners, little touches
- **Flamenco corner in the tapas bar:** a stage in the bottom-right corner. Manolo (guitar) and the new local Paloma (dancer) play 1–3pm and 8–10pm.
  - Tap the stage to clap the palmas: a 12-beat bulería, claps on 3, 6, 8, 10 and 12, two rounds, on a `.compas` bar.
  - Seven or more good claps, with three or fewer stray ones, earns an Olé: Rosario twirls Mel on the stage, with hearts and XP. Mum cheers if she's there, and Evan claps along.
  - Code: `palmasStart`, `clap`, `ole`, `showOn` in ronda.js.
- **Tile painting at Lucía's:** in the tile shop panel, for 8 coins.
  - Pick a colour (blue, yellow or green) and a pattern (star, flower or waves), then tap the four brush strokes in order. Lucía steadies your hand on a wrong one.
  - The tile is fired as a keepsake (`ptile_<colour>_<pattern>`), shown with the new "tile" icon. If Evan's along he gets `etile`, his finger-painted one.
- **Mint tea in the baths:** a low brass table with cushions, bottom right.
  - With Amina there (10–2, 4–7), pour three glasses from high: tap Pour while the marker is in the green (reuses the `.fbar` sweep). Two good pours and Amina toasts.
  - Evan gets a sugar cube. XP once a day.
- **Shopping corners:** these open `shopPanel`.
  - Market: a spice stall (saffron, smoked paprika, a spice tin set) and a ceramics corner (a painted bowl, an olive dish, a little jug).
  - Doña Carmen's: a postcard stand (a postcard, a fridge magnet, a lace fan).
- **Touches:**
  - Antonio stamps an M into leather you buy, and Doña Carmen stamps your postcard.
  - Rocío gives Evan a carnation once a day at the market, and he hands it to Mel (`clavel`).
  - The workshop cat Piel sleeps on Antonio's counter: tap her.

### Round 119: take things back out
- **Scoop Shack fridge:** each item in the fridge has "Take 1" and "All" buttons (`data-gback`, `unstockFridge`). Note that `data-gtake` is already the gelato take-away button.
- **Cocoa Room fillings shelf:** each item has the same buttons (`data-cc="take"`, `unstockPantry`). Wine fillings stay on the shelf.
- **Where things go:** items go back into the backpack. Flower stems aren't backpack items, so they go back onto Ma Ma's farm shop shelf. The shared helper is `takeBack` in scoop.js.

### Round 120: olive oil worth pressing, and the mill's story
- **Olive oil prices:** oil now sells for 12, up from 3. That's more than the three jars of olives it takes (worth 9). Rafael's oil in Ronda costs 14, up from 8, so you can't buy it there and sell it at home for a profit.
- **The mill's story:** an old photograph by the mill door (`data-millspot="photo"`, `millStory` in mill.js).
  - The mill was built in 1887 to grind flour, and fell quiet when the railway brought flour in 1912. Its sails were left turning.
  - Tomás, a Spanish track-layer from a village near Ronda, planted an olive cutting beside it and said it would press olives one day.
  - His initials, "T.R. 1912", are carved on the press beam.
  - The story ends by counting the bottles Mel has pressed.

### Round 120b: Tomás's descendant, the lake's fishing spot, the dancer's name
- **Ines is Tomás Ruiz's great-great-granddaughter.** Mel wanted an existing villager, not a new one. A brief new villager, Remedios, was removed.
- **Ines's story** (data/stories.js) has six chapters:
  - The railway, and the tea room where he met his wife.
  - The cutting in a wet handkerchief.
  - Her abuela's cuttings: the valley's olives are that tree's grandchildren.
  - Gate `mill`: the T.R. initials on the beam.
  - Gate `oil`: Mel's first bottle reaches her abuela. Reward: the keepsake `s_spoon`, Tomás's olive-wood spoon.
  - Gate `ines:5`: the recipe. Reward flag `oilcake` puts "Ines's abuela's olive oil cake" on the tapas menu (oil, flour and egg).
- **Fishing on the lake field:** the spot moved from beside the foreshore gate to the lake's south-west shore, at [112,352].
- **Ronda's flamenco dancer is now Paloma.** Rosario is already Pilar's late mother in the stories.

### Round 121: Kyoto, round 1 (the trip and the four screens)
- **Approved plan (Mel):**
  - Called Kyoto, by train, 60 a ticket, Evan free. Trains out 7am–3pm, last home 10pm.
  - Yukata rental: yes.
  - The stamp book's reward: one small stone lantern at the far end of the pond at home, with no maple.
  - Builds in four rounds: (1) trip and screens; (2) goods, shops and recipes; (3) locals, family acts and the five interiors; (4) the activities, the stamp book and polish.
- **Data:** `TOWNS.kyoto` in towns.js. Its places, gates, bridges, arrivals, bounds and obstacles all use the `kt_` prefix.
  - New town fields any town can use: `arriveLine`, `evanArrive`, `evanScreen`, `hints`. core.js reads them for the arrival speech, Evan's lines and the map hint.
  - `acts` is empty until round 3. A test checks that no Kyoto act repeats a Ronda one.
- **Screens:** art/town-kyoto.js (`kyotoArt`), using the same patterns as Ronda.
  - Palette: dark timber, white plaster, grey roofs with upturned eaves, vermilion, moss, bamboo.
  - **kt_station:** the station, a maroon tram, the bamboo grove down the west side, the yukata shop, a red vending machine.
  - **kt_lane:** a stone lane up to the five-storey pagoda, with the tea house, sweet shop and pottery workshop (each a lattice-fronted townhouse with a noren and a sign), and a rickshaw.
  - **kt_temple:** the hall with incense smoke, eight vermilion torii up the path, a raked gravel garden with three mossy rocks, a koi pond with a red bridge.
  - **kt_river:** the river with turtle stones (the only crossing) and two herons, the covered market, the willow canal with a stone bridge to the east gate.
  - **Seasons:** maples are red and gold in autumn, green in spring and summer, bare in winter. Sakura are pink in spring. Petals drift in spring and snow falls in winter.
- **The ticket window** now picks a town (`data-ttown`; `ticketPanel(F, pick, town)`). The train ride shows green hills, pagodas and torii (`kyotoRide`).
- **Music:** `kyoto` is a koto in the miyako-bushi scale (D, Eb, G, A, Bb).
- **Kyoto place ids all start with `kt`.** Its "hall" once replaced Honeybrook's Town hall in VILLAGE, and a test now guards against any clash.
- **For now,** the tea house, sweet shop, pottery, hall, market and yukata shop just say a line ("opens soon"). They become interiors and shops in rounds 2–3.

### Rounds 122–124: Kyoto's goods, rooms, people and activities
- **Goods** (TOWN_GOODS, by shop; all bought through the shared `data-rbuy`/`buyGood`):
  - **Market (`kt_market`):** yuzu, white miso, tofu, shichimi, a Kyoto knife, Fumiko's pickles.
  - **Tea house (`kt_tea`):** hōjicha, matcha, and keepsakes: a tea bowl, a cast-iron teapot.
  - **Sweet shop (`kt_sweets`):** mochi, salted sakura, a box of wagashi.
  - **Pottery (`kt_pottery`):** keepsakes: a lucky cat, a wind chime, a daruma.
  - **Yukata shop (`ktyukata`):** a furoshiki and a folding fan.
- **Where the ingredients go:**
  - New INGR (gelato and bonbons): yuzu, hōjicha, mochi, sakura. Matcha already existed.
  - New kitchen TAPAS (always known): miso-glazed fish (fish and miso), cold tofu with yuzu and chives, mochi with honey.
- **Five interiors** (`TOWNS.kyoto.rooms`, art/kyoto-rooms.js, each with its own live track):
  - **Tea house (`kt_tea`):** tatami, a shoji open on a little garden, an alcove scroll, the hearth and kettle.
  - **Temple hall (`kt_hall`):** a golden altar, candles, the bell, the meditation corner by the moss garden, a rack of ema plaques, an offering table.
  - **Sweet shop (`kt_sweets`):** wooden moulds on the wall, glass cases, Mr Tanaka's counter.
  - **Market (`kt_market`):** four stalls under lanterns.
  - **Pottery (`kt_pottery`):** the wheel, shelves of cups, the glowing kiln, a wind chime, a cat on the clay.
- **Activities** (game/kyoto.js, `data-kt`):
  - **Tea ceremony (10):** whisk eight times in time with the pulse (`whisk`, `froth` needs 6), then turn the bowl and bow.
  - **Meditation (free, with an optional 2 in the box):** three breaths with the breathing circle (`breathe`, `calm`). The bell; Evan rings it.
  - **Fortune slip (1):** a bad one gets tied to the rack.
  - **Nerikiri (8):** pick a season shape, four steps in order, a boxed gift (`nk_<shape>`).
  - **Teacup on the wheel (10):** centre the clay three times on the `.fbar` sweep, pick a glaze. You get `k_mycup`, and Dad's lopsided `k_dadcup` if he's along.
  - **Yukata rental (15):** for the day (`F.kyoto.yukata`). In Kyoto, Mel's dress is drawn in the colour and Evan gets an indigo jinbei (via the `--tee`/`--pants` CSS variables on `#evan`).
- **Stamp book:**
  - Eight stamps: bamboo, pagoda, tea house, sweet shop, torii, gravel garden, turtle stones, market (`STAMP_AT`), stamped on walking up or going in.
  - Shown in the temple hall panel.
  - A full book sets `F.kyoto.lantern`, which puts the stone lantern at (492,588) by the home pond.
- **People** (local "kyoto"):
  - Locals: Sachiko (tea), Jōshin (monk), Mr Tanaka (sweets), Fumiko (pickles), Ishida (potter), Mr Mori (Go), Mr Kato (station), Ren (rickshaw), Haru (gravel garden).
  - Tourists: Lena, Arjun, Sophie, Mateus, Chika, Jin, Tess. Mel asked for more people to talk to.
  - Stories for Sachiko, Jōshin and Tanaka. Sachiko kept Okada's grandmother's tea scoop, and a new Okada chapter (`needs sachiko:3`) receives it.
  - A test checks there are no duplicate NPC ids. Aiko, Dev and Grace already existed as Honeybrook visitors.
- **Family acts in Kyoto** (all new props in people.js):
  - Mum: a parasol.
  - Dad: a clay cup on the wheel.
  - Ma Ma: paper cranes. A string `k_cranes` comes home once if she came along.
  - Gong Gong: a Go board, opposite Mr Mori.
  - Darren: skewers.
  - Marcus: a calligraphy brush.
  - Angellina: a fortune slip.
- **Touches:** Fumiko gives Evan a rice cracker, the hall bell rings, and the pottery's wind chime tinkles.

### Round 125: keep it or gift it, new shelves, the fridge magnet
- **Keep it:** town souvenirs marked `keep` in `towns.js` (`KEEP_LINES`) show a "Keep it" button in the backpack's gift picker, next to the gift options. Tapping it opens the shelf chooser (`companions.js` `keepPanel`). This covers:
  - Ronda: painted fan, lace fan, cork coasters, painted bowl, olive dish, jug, postcard, magnet and the leather goods.
  - Kyoto: furoshiki, folding fan and knife.
- **New shelves:** two in the Cocoa Room (`cocoa1`, `cocoa2`), one in the greenhouse (`green1`, on the glass) and one in the old mill (`mill1`, by the photograph).
- **Fridge:** the `fridge` spot on the home fridge door has no shelf and takes only items flagged `magnet` (the Ronda magnet, `iman`). Magnets don't go on shelves.
- Rule for future towns: give every non-food souvenir a `KEEP_LINES` entry. A town magnet gets `magnet: true`.

### Round 126: the bamboo grove, in the right view
- Kyoto's grove (`town-kyoto.js` `grove`) is now drawn in the same raised view as the trees. Rows of thin culms, each rooted at its own spot on the ground and about twice a maple's height (88–112px). They're drawn back to front so the near ones overlap the far ones, with joints, leaf sprays near the top and a low brushwood fence with short posts.
- **Playbook (Mel, round 126):** tall things must stand in the scene's raised view. Root each one on the ground, size it against the trees (a maple is about 45px), and crowd stands of plants rather than drawing a few full-height stripes; those read as a wall standing upright next to things lying flat on the ground.

### Round 127: Jeju, round 1 (the trip, the ferry and the four screens)
- **Approved plan (Mel):** a volcanic island, reachable by train or ferry, built in four rounds:
  1. Trip, ferry, train and screens.
  2. Goods, shops and five interiors: the divers' kitchen, the tangerine packing shed, the stone-house café, the market hall and the persimmon-dye workshop.
  3. People and the three activities: the divers' breath song, tangerine sorting and persimmon dyeing.
  4. Family acts (all new), touches and the Honeybrook links: Ma Ma's tangerine sapling, a second fridge-magnet spot, the slow-post box.
- **Station placement (Mel):** the train station must NOT be on the top-left screen like Ronda's and Kyoto's. Jeju's is at the bottom of `jj_village` (bottom right), where the sea bridge comes in. Vary the station screen in future towns too.
- **Data:** `TOWNS.jeju` in towns.js (`jj_` screens, `jj` place ids).
  - Train: 70.
  - Ferry: `TOWNS.jeju.ferry = {fare: 50, pier, arrive, arriveLine}`. Same hours as the train.
  - Layout: `jj_shore` | `jj_farms` on top, `jj_harbour` | `jj_village` below.
- **Ferry:**
  - Tickets at the new "Ferry to Jeju" signboard at the end of the foreshore jetty (world.js `ferry`, shore.js). The ticket panel is `ticketPanel(F, pick, "jeju", hm, "ferry")`.
  - `F.trip.by` records how you came ("train" or "ferry"). `buyTrip`/`fareFor` take `by`.
  - Home either way: the station (`data-triphome="train"`) lands at Honeybrook station; the pier (`data-triphome="ferry"`) lands at the foreshore jetty. At the 10pm last call, you go home the way you came.
  - `ferryRide` (core) and `ferryRideArt` (art/town-jeju.js) cover the crossing; the train ride uses `jejuRide` for the sea bridge.
- **Screens** (art/town-jeju.js):
  - Pieces: black dry-stone walls, thatched stone houses with rope nets, tangerine trees (fruit in autumn and winter, blossom in spring), stone grandfathers, ponies, wish-towers, Olle ribbons, divers' floats (heads pop up), squid boats, horse lighthouses, rapeseed in spring.
  - **jj_shore:** Seongsan crater, divers' house, rock pools.
  - **jj_farms:** two walled orchards, the blue-roofed packing shed, the pony paddock, wish-towers.
  - **jj_harbour:** the ferry, the pier, the market hall, the horse lighthouses.
  - **jj_village:** café, dye workshop with cloth drying, stone grandfathers at the north gate, station and rails at the bottom.
- **Music:** `jeju`, a gayageum in D pentatonic.
- **Wish-tower (Mel):** in Honeybrook Woods by the river, not at home (`wishtower`). One stone a day, from 3 up to 9 (`F.wish = {n, day}`); Evan cheers.
- **For now:** the divers' house, packing shed, market, café and dye workshop just say a line ("opens soon"). `acts` and `rooms` are empty until rounds 2–4.

### Rounds 128–130: Jeju's goods, rooms, people, activities and family
- **Goods** (TOWN_GOODS, bought with the shared `data-rbuy`):
  - **Market hall (`jj_market`):** tangerines, hallabong, omija berries, Jeju black pork, tangerine chocolates; a stone-grandfather keepsake (`j_hareubang`); the Jeju fridge magnet (`j_magnet`, magnet).
  - **Divers' house (`jj_haenyeo`):** abalone; a diver's float keepsake (`j_tewak`).
  - **Packing shed (`jj_shed`):** a box of tangerines, tangerine marmalade.
  - **Café (`jj_cafe`):** green tea from the slopes, tangerine cake.
  - **Dye workshop (`jj_dye`):** persimmon-dyed tote, galot shirt.
  - The magnet, tote and shirt are keep-or-gift (`KEEP_LINES`).
- **Tangerines are a real orchard fruit:**
  - `TREES.tangerine` (autumn and winter, `unlock: "jeju"`), gated by `treeOpen(F, C)`, which checks `F.jeju.sapling`.
  - That makes the fruit item, its icon, tangerine gelato and the bonbon filling automatic.
  - New INGR: hallabong, omija. New kitchen GOODS: tangerine, hallabong, omija, blackpork, abalone.
  - New TAPAS: black pork with tangerine glaze, abalone with garlic butter, hallabong with omija syrup. The autumn tapas test now counts 38.
- **Five rooms** (`TOWNS.jeju.rooms`, art/jeju-rooms.js, each with its own live track `jj_*` in audio.js):
  - divers' house (stove and porridge pot, wetsuits, nets, floats)
  - packing shed (sorting table, crates, ladder, radio)
  - café (sea window, low tables, bookshelf)
  - market hall (four stalls, bulbs, the slow-post box)
  - dye workshop (cloth on the beams, drying rack, tubs)
- **Activities** (game/jeju.js, `data-jj`):
  - **Breath song (free):** dive, then "come up and whistle" while the depth gauge (`.jjdepth`) is in the green (`DIVE` LO .62 to HI .9 of 3.2s). Three dives; two good ones get an abalone (once a day).
  - **Tangerine sorting:** small, medium or large into Mr Ko's crates, 8 against a 30s clock (`.jjtang[data-size]`). Six right gets a bag of 3–4 tangerines (once a day).
  - **Persimmon dye (12):** four steps in order. Then `F.jeju.dye = {from}` and the scarf hangs on the home washing line (`dyeCloth`, `data-rdspot="dyecloth"` on base, the one rdspot outside a town room). It darkens over 3 days, then `takeDye` gives the `j_scarf` keepsake.
  - **Also:** café drinks (`cafe:*`), abalone porridge (9), and the slow-post box (2). A postcard to yourself or the family arrives in the mailbox 14 days later (`slowMail`).
- **People** (local "jeju"):
  - Locals: Halmang Kim (diver, 74), Seo-yeon (learning to dive), Mr Ko (tangerines), Ha-eun (café), Mi-ok (tangerine stall), Mrs Boo (omija), Mr Moon (dye), Captain Oh (ferry), Mr Kang (nets), Mr Hyun (station).
  - Tourists: Ji-ho and Min-ji (honeymoon), Takeshi (cycling), Bronwyn (Olle trail), Lukas (geology), Mei-li.
  - Every room has at least two people across the day.
- **Family acts in Jeju** (new props in people.js; a test checks they're new against Ronda and Kyoto):
  - Mum: a kite.
  - Dad: pats the stone grandfather's nose (`luck`, an arm animation).
  - Ma Ma: picks tangerines into a basket.
  - Gong Gong: mends nets next to Mr Kang.
  - Darren: stacks a wish-tower stone.
  - Marcus and Angellina: a tandem on the coast road (`tandem` puts them on red bikes).
  - Evan: nets crabs at the rock pools (with Evan along, tapping the pools).
- **Touches:**
  - Halmang gives Evan a sea snail shell (`j_shell`, once).
  - Arriving before 8am, the sun's coming up over Seongsan.
  - The radio in the shed and the café's sea window are tappable.
  - Rub the stone grandfathers' noses; add a stone to the wish-towers.
  - Ma Ma brings home a tangerine sapling (`F.jeju.sapling`), which unlocks tangerine trees in the orchard.
  - A second fridge-magnet spot (`fridge2`).

### Round 130: fixes (kite, farm brush), a busier Scoop Shack, the wine shop opens at 10
- **Kite:** a `toy` is never used up. The kite flies on the field; anywhere else Maple says to take it there, and it stays in the backpack.
- **Farm brush:** the backpack Brush at Wildflower Farm brushes the next animal in the nearer paddock (`brushNearest`), so it counts for Felix's ask.
- **Farmhouse ask:** while the button is greyed out, it says what's still to do (`requestLeft`).
- **Scoop Shack (Mel: "too slow"):** sales chances doubled.
  - Counter: .035 to .07 a minute.
  - Honesty freezer: .012 to .024.
  - Night-market cart: .03 to .05.
- **Wine shop (Mel: "nobody at 10:50"):**
  - Celeste starts at 10 (11 on Mondays, after her walk in the woods).
  - Every morning a pair browse the shelves, standing, 10:00–11:15 then 11:15–12 (`BROWSE_SEATS` in tours.js). The pair can come from the night-market visitors too, because on Sundays every day tourist is busy.
  - `groupFor` no longer returns undefined from an empty pool.
- **Notebook fix (round 130):** `refreshNotebook` runs on every render. It used to rebuild the water/steps tracker page and wipe a half-typed total. It now keeps the `#nbTrack` value and focus, like the quest page keeps `#nbAsk`. This was the real cause of the flaky "water total can be typed in" check.
- **Farm test fix:** the `flpatch` times now come from the URL's date and time (the game clock), not the real time of day.
- **Crafted goods sell at the market (Mel, round 130):**
  - `CRAFTED_SELL` (hfarm.js) gives Mel's cheeses a price tiered by ripening time, 9 + 2 a day (fresh 11, halloumi 13, brie 15, cheddar 17, smoked 19, blue 21; an excellent one +6) and her honey: lavender and blossom 10, creamed 12, honeycomb 10, wildflower 6 (the farm stand sells it for 6). Yoghurt is 4.
  - Olive oil now sells for 16, and Rafael's costs 18.
  - Rule: a sell price is never above any buy price, so buying to resell never pays.
  - Hana has her own line when you sell something you made.
- **Bike-hire test fix:** it now compares the hire's end time with the game's clock.
- **Ferry ride fix (round 130):** `.ferryride` has its own sea-and-sky background (it was inheriting `.trainride`'s sandy ground), drifting waves and a gentle swell, and takes 6s (CSS and the `ferryRide` timeout).

### Rounds 131–134: Cinque Terre (all four rounds)
- **Plan (approved):** train only, 80 coins a head (Evan free), out 7am–3pm, home by 10pm. Screens: Vernazza (top left), Corniglia (top right, the station at the foot of the steps: you arrive here), Monterosso (bottom left), Manarola (bottom right).
- **Files:** `art/town-cinque.js` (the four screens, the ride, and `homeBoat`), `art/cinque-rooms.js` (five rooms), `game/cinque.js` (pesto, the monorail harvest, the cantina, boat painting, gelato and focaccia), `game/loft.js` (the drying loft at home). `TOWNS.cinque` in towns.js; every place starts with `ct`.
- **Rooms, each with its own music:** the focacceria (Beppe, Ilaria), the pesto kitchen (Nonna Pina, Marta), the cantina (Signor Bruno from 12, Signora Carla), the gelateria (Gianni, Sara from 12), the lemon shop (Franca, Enzo). Signora Lina does her shopping round them all day, and seven tourists pass through on their own routines, so every room has 2–4 people.
- **Activities (Evan joins in):**
  - Pesto with Nonna Pina: five ingredients in order, pounding each in (6 coins, 2 jars). It teaches pesto at home.
  - The monorail harvest with Signor Bruno: ride up, pick only the ripe bunches. He gives 3 white grape bunches (once a day) and teaches raisin wine.
  - Boat painting with Aldo in Manarola: a hull, a stripe and a name. You get the boat model keepsake, and the boat appears in those colours on the riverbank by the home jetty (`homeBoat` on base, from `F.towns.cinque`).
- **Touches:**
  - Noon bells in Vernazza.
  - Washing lines between the houses.
  - A ginger cat asleep in a boat.
  - Beppe gives Evan the heel of the focaccia (once a day).
  - A padlock on the lovers' path (3 coins).
  - Evan's sandcastle on Monterosso beach.
  - The winter lights over Manarola.
- **Family acts (round 134, all new):**
  - Mum sunbathes on her towel on the Manarola rocks (`look.towel`, lying like act-rest).
  - Dad fishes off Vernazza's harbour.
  - Ma Ma knits, sitting, in Corniglia and Monterosso.
  - Gong Gong plays bocce with Nino.
  - Darren hikes with poles.
  - Marcus rows out to sea off Monterosso. A trip act can have `free: true`, so the person goes straight to it without pathfinding, out of bounds onto the water.
  - Angellina reads under a beach umbrella.
- **Home links:**
  - **The drying loft** (`data-loft` from the barrel shed). It opens after the first visit; raisin wine and pesto also need their lessons.
    - Raisin wine: 6 grapes, 3 days on the racks, then 4 days in the cask, for 3 bottles at 36 each.
    - Limoncino: 3 lemons for 5 days, 2 bottles at 18.
    - Salted anchovies: 6 anchovies for 4 days, 2 jars at 15.
    - Pesto: instant, 2 jars at 7.
  - **Prices:** the shop's own versions always cost more than Mel's sell for (Sciacchetrà 40, limoncino 20, anchovies 16).
  - **New produce:** chickpeas (garden crop), anchovies (a sea and bay fish), and pine nuts at the market once you've visited (`visited: "cinque"`).
  - **Recipes:** five new dishes (trofie, focaccia, farinata, stuffed anchovies, anchovy toasts), plus pine nut and limoncino gelato.
  - **Keepsakes:** the boat model, the lemon plate, the mortar, and the Cinque Terre magnet with a third fridge spot (`fridge3`).
- **Tests:** "Cinque Terre: the five villages" (data and logic) and "Cinque Terre, by train" (the browser trip). The autumn tapas count is now 43, and the fish journal shows 23 still to find.

### Round 135: Jason, and smaller houses in Cinque Terre
- **Jason (Mel's request, a real friend; handle with care).**
  - He and Mel were friends from secondary school onwards. They went to Cinque Terre together in 2015: an Airbnb in Vernazza; he climbed all of Corniglia's steps; he waited on Vernazza's dark harbour with a pizza when her train came in hours late after a strike in Florence.
  - He died in 2022. Mel wants him to live on in the game: moved to Cinque Terre, in a happy relationship, enjoying life. Keep him joyful and alive in every line. Never write anything about his death in the game.
  - **Look:** slightly tall (`tall`), neat, fair, black hair, black spectacles (`look.specs`, drawn whatever's in his hands), a white short-sleeved shirt printed with coconut trees (`look.palms`, `look.sleeves`; Mel: not batik, that's Ma Ma's) and navy chinos.
  - **Voice:** slightly formal, literary, quotes things (Wilde, Wordsworth, Shakespeare, Byron), and dry humour.
  - **His day:**
    - 8–10:30: a poem at the café in Vernazza's piazza (act `poem`, sitting).
    - 10:30–12:30: a walk in Corniglia by the steps.
    - Lunch at the focacceria.
    - 14:00–16:30: Monterosso.
    - 16:30–18:00: a gelato.
    - 18:00–21:45: the sunset on Vernazza's harbour with Luca (act `sit`).
  - **Luca:** his partner, a local who mends the fishing boats' engines. They met when the ferry broke down outside the harbour.
  - **His home:** the yellow house by the harbour, with its second-floor balcony (`ctjason` in Vernazza).
  - **The pizza:** tap the harbour after 6pm while Jason's there, and he's saved Mel a slice, like 2015 (once a day).
  - **His stories:** five chapters (data/stories.js `jason`), told a chapter a day whenever Mel visits, outside the two-a-day limit (stories.js `storyReady`).
    - The 2015 memories, the steps, meeting Luca, then a poem for Mel (`s_poem`, a keepsake), then what happiness is.
    - Should Mel ask for more, add chapters; don't change these.
- **Houses (Mel: too many storeys and windows; they were small, individual, pastel, faded, with plants and laundry):** `casa` in town-cinque.js now draws little houses.
  - **Size:** three storeys at most and two windows a floor, so four to six windows.
  - **Colour:** faded pastel plaster with paler patches. Some shutters are closed, the rest open.
  - **Details:** window boxes of geraniums, hanging pots, a balcony with pots on some houses, and the odd washing line.
  - **Big boxes:** a wide one splits into houses side by side at different heights. A wide shop keeps its door and sign in a house of its own with neighbours either side. A tall one becomes a three-storey house with the green hillside (scrub) above it.

### Round 136: Local and Specials tapas, priced by what they cost
- **Two tabs at the stove (Mel):** Local (anything from Honeybrook) and Specials.
  - **Specials** are the 16 trip dishes: Ronda 5, Kyoto 3, Jeju 3, Cinque Terre 5. They're in `SPECIALS` in kitchen.js, which sets `special: town` and the price on each.
  - A town's specials show up once Mel has been there (`beenTo`: `F.towns[town]` or that town's own state). Ronda's still need tasting.
  - Specials are never the "craving" request.
- **Pricing rule:** one batch is 6 plates, so it earns 6 × the plate price.
  - Every batch earns at least twice its ingredients' cost, buying everything at the cheapest place. For fish and forage, cost means what they sell for.
  - Specials are 14–17 a plate, so they're always dearer than any local dish (local tops out at 13).
  - Carrots with olives went from 6 to 7, and Honeybrook blue with pear from 11 to 12.
  - Renamed: "Trout with brown butter" (it never used almonds) and "Yoghurt with honey".
- **Where to get things:** the `SOURCE` map gives each ingredient's source. A recipe card shows it in small italics under any ingredient you're short of. The test checks that every recipe ingredient has a source, so add one when you add an ingredient.
- **Scoop Shack news (round 136, Mel: "feels like I'm not getting anything"):** `scoopNews` in scoop.js runs from core `scoopNow` every 20s.
  - **Low display:** while the shop's open, a heads-up when the display is down to its last 5 scoops (`LOW_SCOOPS`), and another when it's run dry (nobody can buy). Each fires once a day and resets when the display is restocked.
  - **Takings:** after 8pm, a note with the day's ice creams and coins, and the time the display ran out if it did (`sold[day].outAt`, recorded in `saleMinute`). If Mel wasn't around, it gives yesterday's instead.

### Round 137: the ice cream trolley, and the delivery bike's orders for all three shops
- **The trolley (Mel's idea; scoop.js `TROLLEY`, `loadTrolley`, `trolleySell`, `returnTrolley`, `trolleyPanel`):**
  - **Loading:** from the Scoop Shack counter, "Load the trolley": up to 3 flavours, 10 scoops each, taken from the shop's tubs.
  - **Pushing it:** a pink push-cart (no parasol), drawn in front of Mel outdoors in Honeybrook (`#mel.trolley .rideTrolley`). It's heavy, so pace is 0.7 when full, back to 1 as it empties (`trolleyPace`, in goals `rideSpeed`). No bike or car with it (`ride` returns walk).
  - **Selling:** tap someone outdoors in Honeybrook and they're offered one (core `trolleyOffer`, before `tapNpc`). Each person is offered at most once a day (`s.asked`).
    - Chance: 55%, kids 90%. Summer ×1.25, winter ×0.6, rain ×0.5, afternoons ×1.2.
    - Sometimes they buy two. Family sometimes round the price up.
    - Cups and cones only, at the shop's prices. The coins go straight to Mel.
  - **Ice packs:** they last 2 hours, then the leftovers melt and Mel is told once.
  - **Putting it away:** wheeling it back into the Scoop Shack puts it away, with unsold scoops back in the freezer.
  - Trolley sales count on top of the shop's own sales, and show in the evening takings note.
- **Delivery orders (scoop.js `DELIVERY`, `bikeOwned`):** once the Scoop Shack owns the bike, villagers order from wherever they are while each shop is open.
  - **Scoop Shack** (`deliverMinute`, 2.2% a minute): a cup or a cone from the display.
  - **Cocoa Room** (2% a minute, in cocoaTick): bonbons or a bar.
  - **Winery** (2% a minute, in sellTick): one or two tapas or small plates, and/or a bottle. 45% of these are picnic orders. The coins go to the till (box) like the winery's other sales.
  - Every order uses real stock and adds a 2-coin fee.
  - Core `orderNote` flashes one order at most every 2.5 minutes, naming a villager and the place. It stays quiet if Mel's been away 30+ minutes. Scoop Shack deliveries show in the evening note.

### Round 138: Tomo rides past with the deliveries
- When an order note shows (core `orderNote`) and Mel is outdoors in Honeybrook, Tomo pedals across the screen. He rides the mint bike in a yellow helmet, with the ice cream cool box on the back (npcs.js `rideBy`, about 6.5s, a pointer-events-free `.rideby` node in #actors; one at a time).
- His path runs about 70px below Mel, or 60 above if she's near the bottom of the screen, so he stays clear of the crowd round her.
- Tests can trigger an order and the ride with `window.__mapleOrder()` (dev stub only).
- **Still open, as listed to Mel:**
  - Evening takings notes for the Cocoa Room and the winery.
  - Sending tapas or bonbons to the family by bike.
  - Sofia making a fresh tub when the display runs out (Mel skipped this so far).
  - A drying rack you can see by the barrel shed while raisins dry.
  - More Jason, if Mel shares memories.

### Round 139: the bike takes bonbons and tapas, every shop reports at closing, the drying rack
- **Sending by bike (bikesend.js):** the delivery panel (`deliverMore` in core) also offers things from the other shops, when Tomo's on: a box of 4 bonbons and bars from the Cocoa Room (if Mel owns it), and plates of today's tapas and small plates from the winery. Each one uses real stock and sends a thank-you note (`dlv_bonbons`, `dlv_tapas`, `bar_*`). The bag button now reads "Send something by delivery bike".
- **Takings at closing:** the Cocoa Room at 8 (`cocoaNews`, `c.reported`) and the winery at 10 (`wineNews`, `v.reported`). The winery note counts orders sent out by bike (`v.today.deliv`).
- **The drying rack:** cane racks of amber and purple bunches drawn beside the barrel shed while `F.loft.rack` is set (`dryingRack` in town-cinque.js).
- **Sofia does NOT make tubs (Mel: "I want to be the one to make the fresh tubs").** Don't automate tub-making.

### Round 140: Saturday disco nights at the cellar door
- **When and who:** once the cellar door is built, every Saturday 8–11:30pm (`discoNow` in tours.js; `discoSlot` in npcs `slotAt`, right after the wine club).
  - 11 villagers from `DISCO_POOL` plus 5 night tourists, all dancing on fixed spots (`DISCO_SPOTS`, act "dance").
  - Left out: Ma Ma, Gong Gong, Mr Okada and Lin (older), and staff on shift (Celeste, Pilar).
  - Date night (Marcus and Angellina, until 9) and family dinners take priority, so they come on afterwards.
- **What you see and hear:** `discoArt` (art/disco.js) puts a dim wash, a glitter ball on a string, sweeping colour beams, pulsing floor spots and glints over the cellar art. A live "disco" track plays (audio.js: 120bpm, octave bass).
- **Sales:** in sellTick, bottles at 7% a minute and glasses at 9% a minute. With Mel at the tasting bar (`opts.disco`), that's half as much again. The money goes to the till, and a flash shows when Mel's there.
- **Nudges:** the day list says "Disco night at the cellar door, 8 to 11:30pm". There's a heads-up from 3pm, a line when Mel walks in, and Evan has his own lines.
- **Mingling, not a grid (round 140b, Mel):** `discoFloor(day)` places the crowd in knots of 2–3 round 7 points (`KNOTS`). Couples go together facing each other: Mum and Dad, and Marcus and Angellina once their date night ends at 9. Positions are jittered per person.
  - About half drift between their knot and the next (`wander`). The rest stay put.
  - Each dancer has a move for the night (`DISCO_MOVES`): dance (the Ronda sway), boogie, armsup, twirl, shuffle and point, all with CSS in npcs.css.

### Rounds 141–144: Bellbird Valley, the Vines (campervan day trips)
- **The trip (141, game/bellbird.js):** step into the van on the lane, open the dashboard map (`mapPanel`), pick up to four passengers, and drive to a stop on the map.
  - Fuel is 6 a leg plus 1 per grown-up (`fuelFor`, BFS `legs` over `BB_ROADS`).
  - The map reveals the stops Mel has been to and those one road away (`known`). Each stop gives a passport stamp.
  - At a stop, tap the parked van (`bvvan_<x>`) to drive on or go home. Day trips only: leave 7am–6pm, home by 10.
  - The roads to the Coast Road, Lavender Hills and Tablelands are on the map but closed (`BB_SOON`). Those regions come later.
- **Six stops (data/bellbird.js `BB_TOWNS`, by "van"), each two screens and three rooms:**
  - Valley Gate: store, farm-gate shed, op shop.
  - Balloon Lookout: coffee caravan, balloon shed, gallery café.
  - Cellar Door: tasting room, barrel cave, Long Table.
  - Berry Farm & Chocolaterie: Berry Barn, jam kitchen, chocolaterie.
  - Gum Creek Sanctuary: visitor centre, platypus house, wildlife hospital.
  - Riverside Camp: camp kitchen, camp store, canoe shed.
- **Art:** art/bellbird-vines.js (screens), art/bellbird-rooms.js (rooms, central rdspot = room id). The campfire is lit from 5pm.
- **Music:** 24 live tracks in audio.js: `bb_*` for the stops, room ids for the rooms.
- **Rooms (142, game/bbrooms.js `bbRoomPanel`):**
  - Treats to eat there (`TREATS`, `data-bb="treat:room:k"`).
  - Shops (`BB_GOODS` merged into TOWN_GOODS, bought with `data-rbuy`). The op shop shows four treasures a day (`opshopToday`).
  - The chocolaterie's free tasting is once a day. The long lunch is once a day.
  - The platypus window and the camp noticeboard just speak.
- **Kitchen:** Bellbird specials (pavlova, damper, wattleseed scones; `special: "bellbird"`). Golden syrup, wattleseed and raspberries go in the larder. Wattleseed, raspberry and golden syrup are also gelato/bonbon ingredients (scoop.js INGR).
- **People (143, data/bb-people.js, `local: "bellbird"`):** 44 in all.
  - Locals at every stop.
  - The camp's travelling neighbours (`neighbour: true`): Bev and Ron, Kai and Lou, the Nguyens (Bao and Mai are kids), Hanne and Archie. They gather at the fire from 5pm (`FIRE_FOLK`).
  - Day-trippers (`tourist: true`).
- **Activities (143, game/bbacts.js, `data-bba`, `bbRoom`/`bbSt` in core):**
  - The balloon ride: dawn 6–9 or golden hour 5–7. 30 for Mel, 10 for Evan, 15 for each other passenger. Burn, hold or drift to the right height for each sight, then land soft. The first flight gives a certificate keepsake.
  - Riddling with Jono: turn every chalk mark up. This unlocks the home riddling rack.
  - Pick your own: berries once a day.
  - Dipping two strawberries at the chocolaterie gives `b_dipped`.
  - Feeding Pip the joey: in order. After three days she's released.
  - The canoe: alternate strokes.
  - Marshmallows at the fire from 5pm: a bag gives 6; pull out at 3 for golden.
  - The rope swing is a line, and Evan joins in.
- **Family (144):** 19 acts, all new and never used in any earlier town, 3–4 at every stop (`acts` in each stop). Props are in people.js; CSS is at the end of npcs.css.
  - Valley Gate: Ma Ma rummages (cardigan on a hanger), Gong Gong uses binoculars, Angellina makes a wattle crown.
  - Balloon Lookout: Darren flies a drone, Mum waves at the balloons (dawn and golden hour), Dad has a cuppa.
  - Cellar Door: Marcus kicks a footy, Gong Gong does tai chi (mornings), Mum swirls a glass of Pinot.
  - Berry farm: Dad juggles strawberries, Ma Ma fans herself, Darren carries the berry flats.
  - Gum Creek: Mum feeds the roos, Marcus crouches at the wombat hole, Angellina looks up at the koalas.
  - Riverside Camp: Dad on the barbecue (lunch and dinner), Gong Gong skims stones, Ma Ma plays cards, Darren toasts marshmallows (from 5).
  - **Rule for future towns:** check the test "none from the other towns" before reusing any act.
- **Touches:** Mrs Dunn's Freddo for Evan (once a day), Pinot the cellar dog in the tasting room, Evan's butterflies in the berry rows.
- **Home links:**
  - The riddling rack (vineyard.js `onRack`/`riddleDays`): cellar sparkling sells for +2 a bottle per day on the rack, up to 5 days. Staff don't auto-stock racked bottles.
  - Raspberry canes at the market seeds tab once Mel's been (crop `raspberry`).
  - The Bellbird fridge magnet goes on the new `fridge4` spot.
  - A sticker on the van after the first stamp.
  - Bellbird sparkling costs 38, above Mel's best riddled bottle.
- **Not done yet:** Pinot Noir and Chardonnay cuttings for the vineyard. New grape kinds need vineyard support.

### Round 145: Pinot Noir and Chardonnay cuttings from Bellbird Valley
- **Where to get them:** after a tasting flight in the tasting room (`bbState.tasted`), Kel sells three cuttings of each kind for 90 (`buyCuttings` in bbrooms.js, `data-bb="cut:<kind>"`).
- **At the vineyard:** grape kinds `pinot` (flag `v.pinot`) and `chardonnay` (flag `v.chard`) via `addCuttings`/`hasGrape`. Wine styles: Pinot Noir (11h, 24) and Chardonnay (9h, 22).
- **Also added:** grape colours, grape items, gelato ingredients, loft grapes, bonbon wine fillings and wine-name ideas.
- **Marco's barrel fill priority:** Tempranillo, then Pinot, then Chardonnay, then red, then white.
- **Kel's own bottles:** now 26 (Pinot) and 24 (Chardonnay), above what Mel's sell for.

### Round 146: the terrace screen, and the Sunday long lunch (bookings book)
- **The terrace scene (`terrace`):** a VILLAGE building on the vineyard (door [490,226]), not INNER. Art is art/terrace.js.
  - It needs `F.vine.terrace` (bought at the vineyard stall).
  - Three ways in: tap the little terrace on the vineyard (`data-place="terrace"`), use the wine shop's glass doors (station `tdoor`, pos G bottom-right, art "glassdoor"), or walk up the steps.
  - Two ways out: the glass doors on the terrace's left wall (`data-exit="1"`, back to the wine shop), or the steps at the bottom (`data-exit="vineyard"`, and walking off the bottom).
  - Bounds and obstacles live in towns.js (`TOWN_BOUNDS.terrace`, `TOWN_OBST.terrace`).
  - What's drawn: a Provence view (lavender rows, cypresses, olives, a stone mas), a pergola with wisteria and festoon lights, three canvas sails (`.billow`), four linen curtains on the posts (`.tcurtain`), and a long table down the middle with 6 chairs a side. The table is laid on Sundays 11:30–3:30.
  - Spots (`data-tspot`): book (lectern), table, view.
  - Music: a live track called "terrace".
- **Sunday long lunch (game/lunch.js):** every Sunday 12–3 once the terrace is built.
  - `bookingsFor(sunday)` books 9–11 seats from `PARTIES` (villagers, tourists and families, no market stall keepers), sometimes a birthday, plus one family pair rotating weekly (Ma Ma and Gong Gong arrive at 1:15, after the market).
  - The bookings book (the lectern by the terrace doors; round 147 took the one off the wine shop counter) shows next Sunday, filling up Monday to Saturday (`bookOpen`). It also gives a rough bottle estimate against shelf stock.
  - Guests sit at `SEATS` via `lunchSlot` in npcs `slotAt` (right after the trip and SUP slots).
- **Sales (vineyard.js sellTick):** seated guests order whole bottles at about seated/2 per hour, weighted to dearer bottles (price^1.5), plus plates.
  - Mel on the terrace counts as hosting (`opts.lunch`): orders run 1.5 times faster, 15% tips, and the money is paid to her.
  - The day is tracked in `v.today.lunchB` and `lunchP`. Mel gets a flash on the terrace, a line in the 10pm closing report, and a day-list nudge with the booked count.

### Rounds 148–151: the Coast Road (Bellbird's second region), tabs, Tomo's orders
- **Data (data/coast.js):** six more van stops, `region: "coast"`. They keep the `bv_` prefix (stops `bv_breakwater`, rooms `bv_*`, places `bv*`) so all the Bellbird plumbing works unchanged. data/bellbird.js merges them in, and `BB_MAPS = {vines, coast}` gives each region its own map page (tabs `data-bvregion`, passport grouped by region).
  - Breakwater (surf beach | main street), Lighthouse Point (lighthouse / cliff walk), Fern Gully (ferns / hidden cove with waterfall), Fisher's Harbour (wharf | cottages), The Sisters (lookout / beach), Koala Cove (caravan park | river mouth). The sea shows at every stop.
  - Art: art/coast.js (12 screens) and art/coast-rooms.js (18 rooms). Music: 24 tracks in audio.js.
  - Rooms, treats and shops: game/bbrooms.js, coast cases.
  - Specials: crayroll, scalloppie, spsquid (`special: "coast"`). Heath honey goes into gelato.
- **People (data/cr-people.js):** 31 people.
  - Locals: Jet, Pippa, Bree, Win, Hamish, Tash, Rowan, Mags, Davo, Lorraine, Kev, Ned, Sunny, Ari, Jade, Fay, Reg, Dimi.
  - Caravan-park neighbours: Gloria and Bernie, the Kapoors, Lachie and Mitch.
  - Day-trippers.
- **Activities (game/cracts.js), opened by `data-bba="open:<x>"` from a room or an outdoor spot (townSpot `bbOut`):**
  - surf: Jet, any time, 15, plus 5 for Evan. Pop up at phase 3. Photo keepsake `b_surfphoto`.
  - whales: lighthouse balcony. Humpbacks May–Nov, dolphins otherwise. Sighting card `b_whalecard`.
  - glow: from 18:00. Wait 3, then count.
  - pots: Mags, 6–13. Keep only crays over the 105mm gauge; berried females go back. 2 crayfish once a day.
  - penguins: 18–21. Stay still, shush Evan when he's about to squeal.
  - nippers: 9–12, Evan only. Duck under the waves. Medal `b_nipmedal`.
  - King parrots: `bvparrots`, uses a `b_seed` from the park store.
- **Family acts (round 151), new everywhere:**
  - Breakwater: Marcus bodyboard, Mum yoga (mornings and late afternoon).
  - Lighthouse Point: Gong Gong at the coin telescope, Angellina paints.
  - Fern Gully: Dad macro photos of fungi, Darren counts the treetop steps.
  - Fisher's Harbour: Darren's chips vs a gull, Ma Ma's prawns off the boat (mornings).
  - The Sisters: Ma Ma beachcombs shells, Dad builds a driftwood shelter.
  - Koala Cove: Mum with a parrot on her arm, Gong Gong quoits, Angellina writing postcards.
  - Props are in PROPS (npcs.js) and people.js `extra()`; poses are in npcs.css.
- **Tabs (Mel):**
  - The Gazette: Your wins / Events / In the world (`newsTab`, `data-newstab`; feeds.js `goodNewsHTML(wins, cal, tab)`).
  - The heart panel: Who's where (first, the default) / Maple / Stories / Family (`friendTab`, `data-ftab`). The title follows the tab (`#friendTitle`).
- **Tomo's delivery orders:** DELIVERY rates doubled (scoop .045, cocoa .036, winery .04 a minute while open and stocked). The Gazette's wins say how many he delivered today.

### Round 152: Mel's fixes, Evan's van bedtime, and the terrace's week
- **Fixes:**
  - **Mint bike:** after each delivery order (from any shop, or a gift sent by bike), `F.scoop.bikeOut` is set. For `BIKE_TRIP` (20 min) the bike is gone from the bay, with a chalkboard ("Out on a delivery!") in its spot. scoop.js has `bikeAway`; the art is in bay.js.
  - **Barrels** (vineyard.js `BARRELS`, `maxBarrels`, `shopPrice`): 6 in the barrel shed (150, then 75 more each), plus 12 more on the cellar's barrel racks once `F.goals.cellar` (250 each). The shed art shows 3 in front and 3 behind. The cellar's "racks" station opens the barrel panel, which splits shed and cellar.
  - **Drying rack:** drawn in vineyardArt before the olive tree, so it sits behind it.
  - **Painted boat:** the Cinque Terre boat is now on the foreshore sand (scene "shore").
- **Evan's van bedtime:** on a campervan trip, from 8pm (`evanNight`), `evanInVan()` is true.
  - A face, blanket and floating z's show in the van window (`vanSleeper`, drawn on the van's screen).
  - A tuck-in line is said once, the van tap gets a sleepy line, and the drive home says he slept all the way.
- **The terrace's week (game/occasions.js; people in data/terrace-people.js):**
  - **Weddings:** the 2nd Saturday every month, plus the 4th Saturday from October to March, 2 to 7pm. Four out-of-town couples (8 people each, `local: "wedding"`) take turns. The day runs: ceremony at the flower arch, wedding breakfast, first dance at 5, dancing, bouquet at 6:30 (half the time Mel catches it: `t_bouquet`).
  - **Trivia:** Wednesdays 7 to 9pm. Amara hosts, three village teams play, and Darren and Angellina sit with Mel. Tap the screen to join: 10 coins, 5 rounds of 4 (answers shuffled nightly), and the pot is 50.
  - **Sip and paint:** Thursdays 2 to 4pm. Dad teaches and six villagers paint at easels. Tap the spare easel: 12 coins, three layers in chosen colours. The painting keepsakes are `p_view`, `p_cypress` and `p_still`.
  - **Special days:** Valentine's (couples, candles), Christmas Day lunch (the family, crackers, a tree), New Year's Eve (dancing, balloons, a countdown and fireworks at midnight), and Mother's Day (lunch.js `mothers` booking).
  - **How it fits in:** `occasionSlot` sits in npcs `slotAt` right after `lunchSlot`. The art is `occasionDecor` (drawn above the sails). Sales are in vineyard sellTick: sparkling is favoured at weddings and NYE, paint night sells glasses, and Mel there counts as hosting (faster, tips). The music turns to "disco" while dancing. The bookings book has tabs: Sunday lunch / Coming up. The Gazette's Events list includes the occasions. `terraceMoments()` gives the first dance, the bouquet and the countdown.

### Round 153: mulled wine, the mill workshop, and the Mill Shop
- **Mulled wine (game/mulled.js):** 20 November to Boxing Day (`mulledSeason`).
  - Where: a copper pot in the wine shop kitchen (station "mull", art "mullpot", pos X).
  - Making it: one of Mel's reds off the shelf (red, tempranillo or pinot) plus 2–3 `ADDS`. The spices are `sp_*` on Hana's deli shelf (items.js); the fruit and honey come from the backpack.
  - Recipes: each new mix is named (`SPECIAL` names like "The Classic", otherwise "X & Y"), then can be made again.
  - Output: half an hour, then 10 cups at 4 + the number of adds each. Cups sell in vineyard sellTick (wine shop footfall, and terrace occasions).
  - State: `F.mull`. `mullTick` runs in vineTick. The calendar flags the 20th.
- **Mill workshop (game/millcraft.js):** the workbench upstairs in the mill (millspot "bench"). Tabs: Oils, Soaps, Lotions, Shelves, Herb basket.
  - **Oils:** 2 olive oil + 1–2 herbs or fruits, 6 hours, makes 2 bottles.
  - **Soaps:** goat's milk ×2 or olive oil ×1, + 1–2 add-ins, cures a day, makes 6 bars.
  - **Lotions:** goat's milk + olive oil + 1 scent, 1 hour, makes 3 jars.
  - **Ingredients:** lavender and rose are Ma Ma's bouquets (`bq_lavender`, `bq_rose`); herbs come from the greenhouse.
  - **Recipes as items:** each recipe becomes an item `mc_<id>` via `registerCraft` (sells for more than plain oil).
  - **Shelves:** finished goods go to `F.craft.store` (the mill's shelves), and Mel can take some.
- **Tomi** (new villager, Ines's little brother): at the mill 10 to 5, every day but Sunday (`needs: "mill"`). Ines stays on the vines.
  - `inesStep` (Tomi's step; the name is historical) presses the olive crate (≥3) into the mill's own bottles (`c.oil`), and infuses from the herb basket using found recipes.
  - Mel's manual pressing still goes to her backpack.
- **The Mill Shop:**
  - Goal `millshop` (1200, needs mill), bought at the dusty ground floor counter (millspot "shop").
  - Hazel (new villager, ex-soap-maker) runs it 10 to 5, every day but Monday.
  - `craftSellMinute` sells from the store: about 5%/min while open. Before it opens, the wine shop's "from the mill" shelf sells about 0.8%/min.
  - `millTick` in vineTick catches up minute by minute, and coins go straight to Mel.
- **Selling it further (round 153, part 2):**
  - **Weekend visitors:** Saturday and Sunday, 3 of the out-of-towners walk up to the Mill Shop for an hour each (11, 1 and 3; `millVisitSlot` in npcs `slotAt`, skipping anyone touring or keeping a stall). Shop sales are ×1.5 at weekends.
  - **Sunday market:**
    - Mel's wine stall carries a mill crate (`craftSellMinute(..., "market")`).
    - Grace (now Hazel's granddaughter) stocks Mel's soaps only (`"grace"`).
    - Elena sends people up the lane.
    - Notes show on the stall panels.
  - **Pop-up crate in the campervan:**
    - Pack it at the van's fold-down table (vtable → `cratePanel`), up to 24: mill store items and wine shelf bottles.
    - On a van trip, while Mel's at the stop (before 8pm), passers-by buy (`vanSellMinute`, 4%/min) and a crate with a "For sale" board stands by the van (`vanCrateArt`).
    - Unpack returns everything.

### Round 154: upstairs at the mill, more olives, new mixes, whole weeks for the mill's people
- **Olives:**
  - `OLIVE` is now 6h. The tree gives `TREE_JARS` 3; the grove gives `GROVE_JARS` 12.
  - The stall sells `grove2` (500, needs grove), which doubles the grove (a second, staggered row of trees).
- **New soap and lotion mixes** (millcraft `HERB`):
  - Fruit: strawberry, blueberry, apple.
  - Ma Ma's flowers: `bq_sweetpea`, `bq_camellia`, `bq_heather`.
- **Weeks for the mill's people:**
  - **Hazel:** woods walks; Sunday mornings at the market with Grace; Mondays at the flower farm and the square; Friday evenings at the wine shop; the shop upstairs.
  - **Tomi:** helps on the vines until the mill opens; Sunday football and the Scoop Shack; Wednesday and Friday evenings at the wine shop; Tuesday evenings at the bay.
  - **Grace:** staying with her gran. The square, then the lane in the mornings; the foreshore or the Cocoa Room in the afternoons.
- **Upstairs (`millup`, INNER under `mill`; art/millup.js):**
  - Reached by the wooden stairs on the ground floor (millspot "stairs").
  - **Downstairs** keeps only the millstone, the press, the jars and the photograph.
  - **Upstairs, round the edges:**
    - Shelves filled from `F.craft.store`: oils on the back wall, soaps on the left, lotions on the right.
    - Hazel's counter (millspot "shop") at the top of the stairs.
    - The workbench and curing rack under the window.
  - **Upstairs, in the middle:**
    - The tasting table ("tasting"): bottles down the centre, cobalt glasses, bread and saucers.
    - The workshop corner ("workshop").
  - **Tastings:** 11 daily, plus 3pm at weekends, 45 min. Tomi leads four of the mill's own day-trippers (data/mill-people.js, 10 of them, `local: "millvisit"`).
    - For an hour after, oils sell first and twice as fast.
    - Mel can sit in (`tastePanel`): pick notes per glass and compare with Tomi's. The first time gives the cobalt glass keepsake (`t_glass`).
  - **Workshops:** Wednesday and Saturday, 2 to 4. Hazel and five visitors; 5 × 15 goes to the till at 4.
    - Mel can help once a day: tips, plus Hazel suggests a mix Mel hasn't made.
  - **Browsers:** the weekend visitors browse upstairs.
  - **Scheduling:** `millSlot` sits early in npcs `slotAt` (right after the terrace's occasions).
- **Later fixes (Mel):** the stairs are a small side-view wooden flight under the press (`art/mill.js`, X 336), labelled "Upstairs". Coins from sales Mel doesn't serve are described as going to "the honesty box", not "the till".

### Round 155: herb pots, three new shed tools, delivery hours
- **Herb pots (greenhouse.js, art/greenhouse.js):**
  - Six terracotta pots on wooden staging along the glass (`GH_POT_AT`, `data-ghpot`; panel `herbPotPanel`, opened with `ghBed = "p<i>"`).
  - `POT_HERBS` (basil, mint, rosemary, chives, thyme) go only in pots: `ghPlant`/`ghSeeds` refuse them; garlic stays a bed crop.
  - Plant once (`potPlant`), then `potClip` takes the leaves. The plant stays and regrows in `REGROW` (half) the time. `potDig` empties a pot to change herb.
  - The misters moved up onto the glass (y 112).
- **Shed (`SHED` in core.js):** each tool works on every plot at once.
  - `seeder` (350): one tap sows every empty plot with that seed. `pickPlot` re-sows after a harvest (garden and beds), using the plot's `seed`.
  - `fertiliser` (250): +1 on every harvest, in the garden, beds and pots.
  - `harvester` (450): `harvesterTick` (main 1s tick) picks every ripe plot, plus `ghRipe` under the glass.
  - The greenhouse reads the tools through `setGhTools`, which replaced `setGhCompost`.
- **Delivery orders:** only during the bike's hours, `DELIV_HOURS` 10:00–22:00 (`deliveryHours(hm)` in scoop.js), for all three shops.
  - The Scoop Shack and the Cocoa Room shut at 8, so after that it's the winery's late-night suppers.
  - `riderOn` (those hours minus Tomo's lunch) gates Mel's own sends to the family, replacing `waiterOn`.
  - Tomo has an evening slot at the bay, 18:00–22:00.
  - The bike's wording (the upgrade, the shop board, the panel title "Delivery bike") now names all three shops.

### Rounds 157–160: the Tablelands (Bellbird's third region)
- **Data (data/tablelands.js):** six more van stops, `region: "tablelands"`, ids `bv_*` (places `bvt*`, rooms `bv_t*`) so the Bellbird plumbing works unchanged. data/bellbird.js merges them in.
  - Misty Falls `bv_falls` (tf_top / tf_pool), Crater Lake `bv_crater` (tk_shore | tk_fig), Willow Bend `bv_town` (tr_street | tr_creek), Greenhill Dairy `bv_dairy` (td_paddock / td_yard, park in the yard), Nutwood Farm `bv_nuts` (tm_grove | tm_shed, park by the shed), Kingsreef `bv_gold` (tg_station / tg_street).
  - The road: up the range from Balloon Lookout (`TL_ROADS`, `bv_lookout`–`bv_falls`). `BB_SOON` now only has the Lavender Hills.
  - Map: `BB_MAPS.tablelands = TL_MAP`, `REGIONS` (vines, coast, tablelands) drives the tabs and the passport. The Vines page draws "Up the range to the Tablelands (next page)" once Misty Falls is known.
- **Art:** art/tablelands.js (12 screens; mist before 10, a rainbow over the pool 9–3, the dairy windmill spins: `.tlspin`) and art/tablelands-rooms.js (18 rooms). Music: 24 tracks in audio.js (`bb_falls` … `bb_gold`, then the room ids).
- **Goods (`TL_GOODS`) and treats (bbrooms.js):** rosella jam, a plush cassowary, the falls painting, a cedar bowl, lamingtons, lollies, a book of bush poems, Greenhill vintage, a milk bottle, macadamia brittle, a rose teacup, a railway lantern, the magnet, and more.
  - New ingredients: `macadamia` (cracking shed) and `fingerlime` (packing shed): scoop.js INGR (gelato and bonbons), kitchen units, `SOURCE`.
  - Specials (`special: "tablelands"`, `beenTo` via the stamps): macslice, flprawns, lamington.
- **People (data/tl-people.js):** 34, ids `tl*`, `local: "bellbird"`. Kirra the ranger, Maureen, Ruth, Doug (the daily swimmer), Lachlan, Priya, Old Joe, Hannah, Jarrah, Gwen (and Pages the cat), Stan, Bill, Meg, Rosa, Noah, Pete, Ana, Leilani, Clive (the driver), Fred (the guard), Sheila, Dot, Old Mac, and day-trippers.
- **Activities (game/tlacts.js):** one panel (`tlPanel`) and one action (`tlAct`, `data-bba="tl:<verb>.<arg>"`) for all nine. Opened with `open:<kind>` from rooms or outdoor places (core `bbOut`: bvtfalls swim, bvtplatypus, bvtcalves, bvttrees shake, bvtpanning pan, bvttrain steam).
  - swim (8–5, cold meter), kayak (12, +4 Evan), platypus (look on rings, wait otherwise; odds higher at dawn and dusk), calves (hungriest first), milking (2:30–5, by ear tag; 2 milk once a day), cheese (30, the steps in order; learns havarti), shake (gentle or big; macadamias once a day), pan (needs `b_goldpan`; four swirls; first fleck `b_goldfleck`), steam (9–4, 8 + 2 Evan; whistle at crossings; first ride `b_steamticket`).
  - State: `F.bellbird.tl`.
- **Home link: Tableland havarti** (hfarm.js `CHEESES.havarti`, `learn: true`): shows at Elena's press only once `F.hfarm.learnt.havarti`. Item `chz_havarti` (and `_ex`). Also fixed a latent crash: cheese name suggestions for kinds with no French names (`C_FR` fallback).
- **Family acts (round 160), new everywhere:** Gong Gong's thermos at the lookout (flask), Marcus wading by the falls (wade), Angellina feeding the ducks (ducks), Darren's frisbee, Mum's "shh" at the platypus platform (hush, a pose), Ma Ma's bag of lollies (lollybag), Dad's milk pail (pail), Gong Gong leaning on the calf-pen rail (fence), Marcus shaking a macadamia branch (shake), Ma Ma cracking nuts on a stone (crack), Darren panning (pan), Dad's guard's flag at the station (guard, 9–4), Angellina's sarsaparilla (sip). Props in people.js, PROPS in npcs.js, poses at the end of npcs.css.
- **Touches:** Jarrah slips Evan a raspberry lolly; Pages the cat asleep on the poetry; Old Mac keeps your first fleck in a tiny bottle; Fred punches your ticket.

### Rounds 161–164: the Lavender Hills (Bellbird's fourth and last region)
- **Data (data/lavender.js):** six van stops, `region: "lavender"`, places `bvh*`, rooms `bv_h*`. The road comes in from Riverside Camp (`LV_ROADS`, `bv_camp`–`bv_lavender`). `BB_SOON` is now empty: all four regions are open (24 stops).
  - Lavender Ridge `bv_lavender` (hv_rows / hv_still), Montrose `bv_hilltown` (hm_square | hm_lanes), Rosehill `bv_perfume` (hp_garden / hp_street, park in the street), Sunflower Hill `bv_honey` (hs_fields | hs_hives, park by the hives), The Old Bridge `bv_bridge` (hb_bridge | hb_bank), Chapel Hill `bv_chapel` (hc_goats | hc_chapel).
  - Map: `BB_MAPS.lavender`, `REGIONS` gains "lavender". The Vines page draws "To the Lavender Hills (next page)" once Lavender Ridge is known.
- **Art:** art/lavender.js (12 screens; `stoneHouse` helper: limestone walls, terracotta roofs, blue shutters; cypresses, olives, plane trees; the sky goes gold after 5:30, with a sunset on Chapel Hill) and art/lavender-rooms.js (18 rooms). Music: 24 tracks (`bb_lavender` … `bb_chapel`, then the room ids).
- **Goods (`LV_GOODS`) and treats:** lavender oil and bags, a dried bunch, fougasse, nougat, calissons, Provence soap, a soap stamp, a glass bird, a scent bottle, `honey_sun` (sunflower honey: INGR for gelato and bonbons), a honey pot, beeswax candles, tapenade, a picnic basket, a goat's cheese in a chestnut leaf.
  - Specials (`special: "lavender"`): madeleines (honey_lav), chevretart (chz_fresh), ratatouille.
- **People (data/lv-people.js):** 30, ids `lv*`. Émile and Margaux, Hélène, Monsieur Bernard, Madame Roux, Paul, Pagnol and Fernand (pétanque), Madame Arnaud the perfumer, Josette, Luc, Odile and Mathis, Brigitte, Nadia, Sylvie, Jean-Marc, Céline, Théo, Père Gaston, and day-trippers.
- **Activities (game/lvacts.js):** the same one-panel, one-action pattern as tlacts.js, with `data-bba="lv:<verb>.<arg>"`. core.js's `tl` handler takes `lv` too. Outdoor places: bvhrows harvest, bvhpiste petanque, bvhhives bees, bvhmaze maze, bvhbridge sticks, bvhsunset bell.
  - harvest (cut only the deep-purple bushes; 2 `bq_lavender` once a day), petanque (3 ends vs Pagnol), scent (20; top, heart and base notes; named blends in `F.bellbird.lv.scents`; first bottle `b_myperfume`), bees (smoke before lifting; `honey_sun` once a day), maze (Evan's `b_mazecert`), sticks (Pooh-sticks vs Dad), bell (a candle any time; bell rope 5:30–8:30pm, five strokes, `b_bellmedal`), banon (25; four steps; learns banon).
- **Home link: banon** (hfarm.js `CHEESES.banon`, goat's milk, `learn: true`, `F.hfarm.learnt.banon`), item `chz_banon`.
- **Family acts (round 164), new everywhere:** Mum's armful of lavender, a bee after Darren, Gong Gong's baguette, Marcus's accordion, Angellina smelling a perfume strip, Ma Ma's scent spray, Dad in a beekeeper's veil, Marcus's giant sunflower, Darren on a rubber ring in the river, Gong Gong's picnic rug, Ma Ma's candle at the chapel, Dad and a goat kid, Mum's hand on her heart at the sunset.
- **Touches:** Madame Roux's cube of nougat for Evan, Odile feeds whoever's there at noon, Père Gaston's bell, the perfumer writing your blend's name on the label.

## NEXT UP (Mel, after round 156)
- **The campervan map is finished:** the Tablelands (rounds 157–160) and the Lavender Hills (161–164) are built, so all four regions are open.
  - Each region is four rounds, like the Coast Road. Day trips only, and family acts are unique per stop. Plan each region with Mel before building.
- **Done (rounds 172–174):** the Christmas market and gift hampers. See their section below.
- Also suggested and not yet picked: an olive harvest day with olio nuovo (November), and Evan's own garden patch with a pumpkin competition at the fair.

## Round 165: the mill bench, and the wine shop's crate
- The upstairs workbench (art/millup.js) is drawn in thin bars, so taps between its legs fell through to the floor and Mel just walked. The bench group now has a transparent hit rect (x 244–458, y 184–294).
- The wine shop's "from the mill" sales (craftSellMinute "wineshop", till the Mill Shop is bought) now have something to see: station `mcrate` (slot W, kind `millcrate`) beside the wine shelves (slot W [182,232], "from the mill" written on the crate, no tape label), drawn only while `G.millCrate()` is set (mill owned, Mill Shop not). It shows bottles, soaps and jars from the mill's store; tapping it opens `wineCratePanel` (millcraft.js): stock, prices, today's sales.
- Tomi needs no hiring: he comes with the mill and presses the olive crate into the mill's oil Mon–Sat 10–5.

## Round 166: storage at home
- `src/game/storage.js`: `F.storage = {fridge, shelf}`. `placeFor(id)`: food/ingredient/flower/bouquet (or isIngr/isGood, not mill goods) → "fridge"; anything else with an ITEMS entry → "shelf"; tools, pets and "use" items never.
- `putAway`, `takeOut`, `sendOff(F, where, id, shop)`. `SHOPS`: scoop (stockFridge), cocoa (stockPantry, needs cocoa), kitchen (sendToKitchen), basket (toBasket, needs mill), millshelf (craft store, needs mill). `sendOff` lends the backpack for a moment and calls the shop's own "from bag" function; whatever the shop won't take stays stored. Instant (Tomo on the bike).
- The fridge: Hestia's panel (real pantry + shopping list) gets a third tab "Stored (n)" (`homeView = "stored"`; `setFridgeTab` in hestia.js switches back). The garage's existing "Storage" station `gshelf` opens `homeView = "shelf"`.
- `homeNote(F, shop)`: a line in the Scoop Shack fridge, Cocoa Room fillings shelf and wine shop larder panels saying what's waiting at home.

## Round 167: every honey at the mill
- millcraft.js `HERB` gains honey_lav, honey_blossom, honey_cream, honeycomb (soap only), honey_sun, honey_heath, euchoney: soaps and lotions, never oils. storage.js only offers the herb basket for oil herbs (Tomi only infuses oils).

## Round 168: the mill's basket holds anything the bench uses
- millcraft.js: `basketable(id)` = any HERB or goat's milk. The bench (`craft`, bench panel counts) takes from the backpack first, then `c.basket` (`got`/`use`). Tomi still only infuses oils from it. Tab renamed "Basket"; storage.js sends anything basketable there ("the mill's basket").

## Round 169: spices
- icons.js: drawings for sp_cinnamon, sp_clove, sp_anise, sp_cardamom, sp_ginger.
- mulled.js: `m.rack` (the spice rack beside the pot, shown all year, even off-season): `toRack`; the pot takes from the backpack first, then the rack. storage.js can send spices there ("rack"); the pot panel gets the "At home, waiting" line.
- Mulled wine itself still starts on 20 November (Mel's season: late November to Boxing Day).
- Round 170: the bench's Basket tab lists each thing in the basket (icon, count) with Take 1 / All (`fromBasket`, data-mc="unbasket:id:n").
- Round 171: the spice rack lists each spice with Take 1 / All (`fromRack`, data-mull="unrack:id:n").

## Rounds 172–174: the Christmas market and gift hampers
- **Events per time of day** (game/tours.js): `eventsOn(day)` lists every field event that day; `eventOn(day, hm)` is the one at that time (no hm: the day's first); `keepersOn(day)` everyone keeping a stall. On season Sundays the farmers market (8–1) and the Christmas market (5–9) both happen.
- **The Christmas market** (`xmasOn`: 20 Nov to 24 Dec, 17:00–21:00, `XMAS`): replaces the night market and the fair; the Friday field market and last-Friday film are off in the season (`bayMarketNow`, `movieNow`). Eight stalls (all `xmas: true`, every item out every evening):
  - Ma Ma's wreaths, Hana's gingerbread and ornaments, Hiro's wooden toys (goods in data/stall-goods.js, `xm_*`, with icon shapes in icons.js).
  - Dev's chestnuts and Sofia's hot chocolate: `treats`, eaten on the spot (xmas.js `TREATS`, data-xtreat).
  - `mulled`: Celeste ladles cups from Mel's pot (sells .06/min at the market in vineyard.js sellTick); Mel can have a cup on the house.
  - `cocoa`: the Cocoa Room's stall (needs the Cocoa Room, not the cart), sells in cocoaTick; panel `{xmas: true}`.
  - `mine` (place 2): Mel's own stall, Hazel minds it once the Mill Shop's open (standing() swaps the keeper).
- **The tree** on the football pitch (`XMAS_TREE`, pitch hidden in the season), up all season, lit 17:30–23:00 (`treeLit`). The first night it waits for the countdown (`countdownDue`, core `treeCountdown`, `F.xmas.lit[year]`), the village gathered round it 17:15–17:40 (`lightingSlot`). Lanterns along the paths while the market's on.
- **Mel's stall** (xmas.js): up to 6 kinds (`stallGood`: mill goods, hive honeys, chz_*, Cocoa Room bars/boxes, hampers) plus bottles off the wine shelves; sells at `worth` (sell ≤ price); `stallSellMinute` mode mel .1 / hazel .05 / tin .02, run in core millTick's minute loop.
- **Hampers** at Penny's hamper table in the post office (station `hampers`, slot F, only drawn in season): small 3 / big 6 (`BASKETS`), `packStart/packAdd/packWine/packRemove/packTie`, named by contents (`hamperName`), registered as items `hamper_N` (`registerHampers` at load), `hamperValue` sell ≤ price.
- **Posting** (`RECIPS`): family (10 min), villagers (30 min, half of them pin an order for another), trip friends once their stop's stamped (Kel, Win, Kirra, Madame Arnaud: next day, with a keepsake). Letters via `hamperMail` in the mailbox; gifts and orders via `collectReplies` (1s tick). Times use the game clock (Date.now() + __mapleOffset).
- **Orders** from 1 December: two a day plus villagers' (`ordersOn`, `fits`, `fillOrder` pays the hamper's full price).
- **Round 174:** carols Fridays 19:00–19:40 (`CAROL_SONGS`, villagers round the tree with song sheets, act "carol"); Santa's grotto weekend evenings 17–20 (`GROTTO_AT`, `grottoVisit`: a wish, a small present, a photo keepsake once a year; needs Evan); Christmas Eve lantern walk 20:15–21:00 (act "lantern", Mel joins from the tree and keeps a lantern once a year). Calendar lists them all.

## Round 175: olive oil in the mill's basket, every honey a filling
- millcraft.js: `basketable` includes oliveoil; `toBasket`/`fromBasket` move it to/from `c.oil` (the mill's own plain bottles, which the bench and Tomi already use). The Basket tab lists "Plain olive oil" first.
- scoop.js INGR gains honey_cream, honeycomb, euchoney (so they're gelato ingredients and bonbon fillings too); kitchen.js SOURCE has them.

## Round 176: bonbon moulds
- art/moulds.js `mouldPath(shape, x, y, r)`: dome, heart, square, shell (with `shellRibs`), star. Used by cocoa.js `bonbonPic`/`bonbonMini` and the display case (scenes.js "bonboncase").
- cocoa.js: `MOULDS`, CC_UPS m_heart/m_square/m_shell/m_star (60 each; the dome comes with the shop), `mouldsOwned`, `shapedName`. `makeBonbons(F, shell, fills, shape)`: a tray in another mould sets `r.shape` and renames (`r.base` keeps the original). Same price whatever the shape. Panel chips are data-cc="bshape" ("mould" already moulds bars). STYLE's "Heart" is now "Cream" for new bonbons.

## Round 177: Mateo works days
- npcs.js: Mateo is in the Cocoa Room kitchen Tuesday to Saturday 9:30–4:30 (cocoa.js `HAND` matches, so he runs the bar line on those shifts); evening classes at the poly Monday and Tuesday 6–9 (off the map), home with his books after; other evenings on the Honeysuckle porch. The Sunday cart and the Christmas market stall still take him (event slots win).

## FUTURE (Mel, not started): a public release
- A separate build of the game for anyone: not tied to Mel's connectors (Sunsama, Gmail, Google Calendar, Notion, Chord, Zapier, Hestia, Ohayo stats) and without her family or friends (no Darren, Evan, Ma Ma, Jason...).
- New players make their own: name and look, their own household and family (or none), their own pet. The village, shops, trips and seasons stay.
- The real-life parts (quests from Sunsama, Hestia chores, water and steps) become optional in-game routines, with no accounts needed. Time zone set by the player, not Singapore.
- Approach when it's time: a build flag (`node build.mjs --public`) and a "who's who" data layer, so the personal version keeps working unchanged. Plan it with Mel first.

## Round 178: the gift shop
- Goal `giftshop` (800, goals.js), door station `giftdoor` (slot Y [40,556], level with the terrace door) in the wine shop's bottom-left; INNER.giftshop, ROOMS.giftshop (gcase bonboncase, gbars giftbars, gmill giftmill, gwine wineshelf, gtill gifttill). Exit door on the east wall back to the wine shop.
- game/giftshop.js: everything is shared stock (Cocoa Room display trays and bar wall, the mill's store, the wine shop's shelf). `giftSellMinute` mode mel .08 / keeper .05 (Posy 10–6, closed Mondays), run in core millTick's minute loop; tally `F.giftshop.sold[day]`. Once owned, the wine shop's mill crate goes and the gift shop sells the mill goods instead.
- Posy (npcs.js) keeps it. Later (planned, not built): gallery wall for sip-and-paint paintings, local makers on consignment, small imports from trips (relationship-based and slow, never a money tap).

## Round 179: pairing boxes sell in the gift shop
- Mel packs them herself at the bonbon table, as before (cocoa.js `packPairing`: a bottle + 4 bonbons → `inv.pairbox`). Each pack also pushes its worth (bottle price + 4 × bonbon price) onto `cocoa.pairVals` (trimmed to the backpack count when used; older boxes fall back to 18 + 4 bonbons).
- Gift shop wine corner (`gwine`): "Put out 1 / All" and "Take 1 back" (`data-gp`, wired in core.js under the ctx render). Out boxes live in `F.giftshop.pairs` (one price each).
- `giftSellMinute`: when boxes are out, a sale is a pairing box 12% of the time, 35% in `pairSeason` (Feb 1-14, May 1-14, Dec 1-24). Sells for exactly its parts, no markup. Till shows "N pairing boxes".
- Test block "Pairing boxes in the gift shop (round 179)".

## Round 180: pairing-box icon, Mateo on Mondays
- icons.js `I.pairbox`: a teal gift box (deliberately not the hamper's wicker) with a burgundy bottle standing in it, four bonbons in a row, a gold ribbon and bow on the front.
- Mateo works Monday to Saturday 9:30-4:30 (cocoa.js `HAND` gains 1; npcs.js routine dow [1..6]). Evening classes Mon/Tue unchanged.

## Round 181: shoppers you can see
- game/browse.js: `browseVisits(shop, day, from, to, pool)` (one may start every 25 min, about 3 windows in 5, sometimes a pair; never overlapping) and `browseSlot` (door 1 min → look 5 → look 4 → till 3 → out with act `shopbag` 1; bare shelves: look then leave empty-handed). Spots in `BROWSE` for `cocoa` and `giftshop`.
- npcs.js `shopSlot`: day TOURISTS shop in the Cocoa Room (while `openOn`, incl. Mondays with Lila), NIGHT_TOURISTS in the gift shop (Posy's hours). Sits after tastings in `slotAt`, behind `iceOk` (only for someone not busy elsewhere).
- Mill upstairs: `millSlot` now has weekday browsers too (`MILL_WEEKDAY` 12:00 and 15:00, after the 11am tasting), not Mondays; the last 8 minutes of a visit carry a bag.
- people.js prop `shopbag` (kraft carrier, twine handles, pink tissue).
- Why the Cocoa Room looked dead (Mel's report): it's shut on Mondays unless the Second assistant (Lila) is bought, and sales never showed anyone walking in.

## Round 182: the Cocoa Room's vending machine
- CC_UPS `vending` (400; Mel swapped the honesty box idea for a vending machine). While the shop's shut (7am-11pm when `openOn` is false: before 11, after 8, Mondays without Lila) a bar sells about once every two hours (.008/min) at the full bar price into `c.vend`. Counter panel row "Vending machine by the door" with Empty it (`data-cc="vendbox"`, `emptyVending`). Drawn on the bay left of the shopfront (bay.js): glass front, rows of bars, a light on top. The catalogue now lists 15 upgrades.

## Round 183: the paperie in Montrose (round 1 of 3)
- Goal `paperie` (1,500, where hm_lanes). The shop with the green door in Montrose's lanes (place `bvhpaper`, art/lavender.js lanesScreen) reads À VENDRE, then PAPETERIE. It's a Lavender Hills room, `bv_hpaper` (data/lavender.js rooms + LV_OBST), so the van party follows Mel in.
- game/paperie.js: scraps (each shop at home saves a bundle a day, cap 12, `collectScraps` on walking in; or 3 coins) → `startSoak` (2 bundles, 15 min) → `beat(col)` (natural 0 / blush, sage 2 / ink 3) → `addIn` (one: lavender/rose from the backpack or the jars, petals 2, tea 1, gold 5, seeds 4) → `pull` (6 wet sheets) → `startPress` (5 min) → `hang` (line holds 4 batches; dry in 24h) → `takeDown` to `stock`. 28 sheet items `pp_<col>_<add>` registered as gifts (price 5 + add bonus, +1 ink). `paperTick` sells (.05/min) only while Mel's in Montrose (round 3: a keeper). Buying gives 4 starter bundles.
- Icons (art/paper-icons.js, hooked into icons.js `art`): ppscraps, ppsoak, ppulp_/ppwet_/pppress_/pp_<col>_<add>; the dry sheet has a torn deckle edge and the add-in's flecks. Panels show the step strip and the batch's current picture (`batchIcon`).
- art/paperie-room.js: the room shows the state (bits in the bin and tub, the vat's pulp colour and flecks, the stack in the press, sheets on the line darker while damp, stacks on the shelves). Unowned: dust sheets and the À VENDRE board (`pp_buy` → goal). Spots `pp_*` → core.js `roomSpot` → `ppView`, `PP.paperPanel`, `wirePaper` (`data-pp`).
- Next (round 2): wrapping (ribbons, tags, stamps) and layered gift icons at home; (round 3) seeded paper growing, a keeper, the class, the seasonal rushes.

## Round 184: hampers for Valentine's and Mother's Day; choosing the bonbons
- xmas.js `hamperSeason(day)`: "valentine" (1-14 Feb), "mothers" (1 May to the second Sunday, `mothersDay(y)`), "xmas", else null. Penny's table (post office) opens in all three; `packStart(F, size, season)` stores `pack.season`, `packTie` names it with `seasonName` (Be My Valentine / The Sweetheart / Wine and Roses; For Mum, With Love / Mum's Pamper / The Grand Mother's Day) and keeps `hp.season`. Icons `hamper_<size>_v` (pink bow), `_m` (lilac); `hamperIco(hp)`. Family/village thank-you notes follow the season. The table's bows (scenes.js hampertable) change colour too. Orders and the market stall stay Christmas-only.
- cocoa.js: `pick(c, size, sel)` takes exactly Mel's choice when given ({id: n}); `packBox/packGrand/packPairing(…, sel)`. The counter's box/grand/pairing buttons are `data-cc="pkopen"` (k = box | grand | pair:<shelf id>), opening a picker (`ccSt.pk`; − n + per flavour in the case, `pickAdd`, "Fill the rest for me" `pickFill`, Pack it `pkgo`, Cancel).

## Round 185: paperie round 2, wrapping
- game/wrap.js. Supplies at the paperie's ribbon rack (`pp_rack`, bottom right of the room; LV_OBST adds it): ribbon reels `rb_gingham/velvet/twine` (4 bows a reel, 4/6/2 coins), the stamp set (40, once, `F.paperie.stamps`: bees, grapes, olive sprigs, stars, hearts), and tags cut from a sheet (`cutTags`: 4 a sheet; a seeded sheet makes `tag_seeded`, else `tag_plain`).
- Wrap at the rack ("Wrap a gift" → `pp_wrap`) or the gift shop's wrapping table (station `gwrap`, slot F [320,592], furn `wraptable`). Panel steps: gift (any `kind: "gift"` not already wrapped and not a sheet), paper (a handmade sheet), stamp, ribbon, tag. The big preview (`previewIco`) builds up layer by layer: `wrp_<col>_<add>_<stamp>_<ribbon>_<tag>` drawn by art/paper-icons.js `wrapIcon` (also `rb_*`, `tag_*`, `stamp_*`), hooked into icons.js `art`.
- `wrapIt` uses up the gift, the sheet, a bow and a tag, and makes `wr_<n>` (F.paperie.wraps; `registerWraps` in render): same recipients as the gift inside, price + 2 (+1 each for ribbon, tag, stamp), and the gift's lines plus a line about the paper (or the seed tag).
- Gift shop: `putWrapped` puts a parcel out on the wrapping table (`F.giftshop.wrapped`); `giftSellMinute` sells one now and then (.12, .3 in the gift seasons) at its own price. The till counts "wrapped gifts".
- Next (round 3): seeded paper and tags that grow wildflowers, a keeper for the paperie, the card-making class, the seasonal rushes.

## Round 186: paperie round 3, Lise, the card class, the seasons, seeds that grow
- Goal `paperkeeper` (600, needs paperie; hired from the paperie till panel). NPC `lvlise` (lv-people.js) behind the till 10-5, not Mondays. paperie.js `paperTick` now runs minute by minute (two days at most) whenever Mel's in Montrose or Lise is hired: Lise's wage (`WAGE` 12) comes out of Mel's coins on each day she opens; she takes dry sheets down (`takeDown`); sales .05/min with Mel, .03 with Lise, doubled in `paperSeason` (1-14 Feb, 1-14 May, 1-24 Dec).
- Saturday card class (`CLASS`: 2-4pm, 4 people, 8 coins each, uses 4 sheets off the shelves; paid at 3:59 if Mel or Lise is there and there are four sheets). Guests: lvfamily1/2, lvanniv1/2 get a Saturday 2-4 slot at the paperie (act "cards", needs "paperie"); the room draws the big table with cards while `classOn`.
- Seeds that grow: CROPS.wildflower (48h, 3) and ITEMS.wildflower (a flower). Seeded sheets and `tag_seeded` are `plantable` with crop "wildflower": they show in a garden plot's seed list (core.js plot panel). A wrapped gift with a seeded tag given to family (`bloomFor`, hooked into every giveGift path) brings a letter two days later about the flowers in their garden (`bloomMail`, in the mailbox list).

## Round 187: lip balms and lip oils at the mill, dyed with Mel's flowers
- millcraft.js: KINDS `balm` (6/5) and `lipoil` (10/8); CRAFT `balm` 1h → 4 tins (one tray at a time, `c.balm`), `lipoil` 24h → 3 bottles (two roller trays, `c.lipoil`). Flavours: the honeys, mint, orange, lemon, lavender, rose, strawberry, sweet pea, camellia (+ raspberry for oils) via HERB `balm`/`lipoil` flags.
- Beeswax: `renderWax` at the bench melts one honeycomb into two blocks (`beeswax`, basketable); or buy a block (4) at Sunflower Hill's honey house (lavender.js goods).
- Dyes: any FLOWERS id; `dyeHave` counts stems in the flower farm's shed (`F.orch.stock["stem:<id>"]`) plus garden tulips/sunflowers in the backpack. A dyed recipe is its own discovery (`keyOf(…, dye)`, recipe.dye), named "<Flower>-tinted <flavour> lip balm/oil", +1 coin.
- Icons (art/lip-icons.js, hooked into icons.js): `balm_<flower|none>` (tin, lid in the flower's colour), `lipoil_<flower|none>` (roller bottle, tinted oil), `beeswax`. The bench's two new tabs show a live preview, flavour chips and colour chips (`data-mc="dye:<id>"`, `"render"`).
- They sell like the rest of the mill's shelves (Mill Shop, gift shop, wine shop crate) and are gifts for Mum, Angelina and Ma Ma.

## Round 188: take from the gift shop; shop-bought wrapping paper
- Gift shop displays have buttons (`data-gs`, wired in core.js): bonbon case "Have one" / "Box of 4" (that flavour, `packBox(F, 4, {id: 4})`), chocolate shelf and mill shelf "Take one" (`takeBar`, `takeFromStore`), wine corner "Take one" (`takeBottle` → gift item `wb_<shelf id>`, kept in `F.giftshop.bottles`, `registerBottles` in render).
- wrap.js `STORE_PAPER` kraft 1 / red 2 / green 2 / gold 3 → items `gw_<k>` (`wrapPaper: true`, `isPaper`), bought at the gift shop's wrapping table (also ribbon reels and a pack of 4 plain tags for 2: `buyTags`) and at the paperie's wrap panel. A wrap in shop paper is marked `store` and adds 1 coin (handmade adds 2). paper-icons.js COL/WET/STAMP_INK gain kraft, gold, red, green; `gw_*` sheet icons; gold paper sparkles.

## Round 189: pairing boxes packed in the gift shop
Mel: "I'm supposed to be able to pack them and put them in the gift shop". Packing only lived at the Cocoa Room counter,
then needed a walk to the gift shop and "Put out", and Tempranillo bottles never showed (the pairing list used
`wineShelf`, which is only the wines that can be opened for a filling).
- `cocoa.js` `pairShelf(F)`: any bottle on the wine shop's shelf. `packPairing` and the counter's pairing list use it (all bottles, not the first 4).
- `giftshop.js` wine corner: "Pair it" on each bottle opens a 4-bonbon picker (`data-gs` `pair`, `padd`, `psub`, `pfill`, `pgo`, `pcancel`);
  "Pack and put out" packs it and puts it straight on the display. Picker state `gsPk` in `core.js` (cleared on close).
- Test block "round 189".

## Round 190: the address book (contacts round 1)
Mel: "People I meet on travels, can I add them to a contact list... mail them gifts and letters. They then come back
with a thank you note in line with their character". Mel chose: letters free, parcels cost postage; ready-made openings
plus her own words; campervan neighbours can be added too.
- `game/contacts.js`: who can be added (`canAdd`: met on a trip, not `tourist`; Jason and Luca held for the Cinque Terre round),
  `addContact`/`removeContact`, `postTo` (parcels: `POSTAGE` 2 Bellbird/Coast, 4 Tablelands/Lavender, 8 abroad; reply in 1/2/3 days;
  about one in five tucks in their `back` item), `giftKind`, `replyBody`, `bookMail` (into `localMail`), `collectBack`, `bookHTML`.
- Voices: `data/pen-lv.js` (21 Lavender Hills locals), `data/pen-bb.js` (33 Bellbird Valley locals and neighbours). Fields: sign, food,
  drink, made, flower, other, letter, news[2], back, backNote. `back` may be a region good (`b_...`), registered into ITEMS by ronda.js.
  Anyone without a voice yet writes a plain thank-you with a P.S. from their own `lines`.
- UI: the address book sits under Letters in the mail tab (`#bookBox`, `data-bk`); the backpack's gift chooser has "By post…" (`data-bypost`, `data-postto`).
- State: `F.book = {ids: {id: dayAdded}, sent: [...]}`. Test block "round 190".
- Still to do: voices for the Coast Road and Tablelands (round 2), Ronda, Kyoto, Jeju, Cinque Terre (round 3; ask Mel about Jason and Luca).

## Round 191: address book voices for the Coast Road and the Tablelands
- `data/pen-cr.js` (26: Coast Road locals and the eight travelling neighbours) and `data/pen-tl.js` (22 Tablelands locals), merged into `PEN` in contacts.js.
  All 102 campervan locals and neighbours now write back in their own voice (test "round 191" in the round 190 block).
- Still to do (round 3): Ronda, Kyoto, Jeju, Cinque Terre; ask Mel about Jason and Luca first.

## Round 192: address book voices abroad, and Jason and Luca
- `data/pen-rk.js` (21: Ronda, Kyoto), `data/pen-jc.js` (25: Jeju, Cinque Terre), `data/pen-jl.js` (Jason and Luca, written for Mel).
  Every trip local (150) now writes back in their own voice. `HELD` is empty: Mel wants Jason and Luca in the book.
- Jason's letters are long-form (`own: true`): `dear`, one of `open`, his own gift/letter line (no "Thank you for the…" prefix),
  two of `news`, sign, then a `ps`. Mel: "purple prose... semicolons... not pompous... lucid, literary... 'forgive my
  presumption'... dry wit". Keep him joyful; his "departure gate" line is about harbours, never about death.
- `towns.js` `c_jpoem`: a keepsake poem he folds in now and then (no shop, never sold).
- `nm()` keeps place names capitalised ("Cinque Terre white").

## Round 193: bonbon fillings and the stutter
Mel: "Sometimes when I try to add more than 1 filling to a bonbon, I can't select anything else. Then I come out and the game hangs for a bit".
- Fillings: `ccSt.sel` kept a filling that had since run out; it was hidden but still held one of the two places. The `sel` handler in core.js now drops run-out fillings first.
- Stutter: `slotNow` (npcs.js) walked every tour, visit, tasting and class for every villager every frame (about 75% of the frame loop when idle).
  It's now cached per game minute and scene (`clearSlots`, called from `save()` so Mel's own changes show at once).
  `bubbleAt` only re-measures a speech bubble when it's moved or its words changed. Idle frame cost: about 2.6s of 3.5s down to 0.45s.

## Round 194: mint and pear
Mel: "white chocolate... seashell shape and mint and then I wanted to add pear but it wouldn't let me". Round 176's comment
about the heart mould sat mid-line in cocoa.js and swallowed the `POETIC` names, so `bonbonName` threw for about a third of
two-filling pairings: the bonbon table stopped redrawing (and the error mid-render is likely the "hang" too). Fixed, with a
test naming every pairing of every filling in all three shells.

## Round 195: letters breathe
- `notesHTML` (ui/notebook.js) keeps a blank line as one empty ruled line (`p.gap`, 32px), so long letters read in paragraphs.

## Round 196: the gift shop's gallery wall and makers' shelf
Mel: paintings for sale, "the money goes to the person who made it... they could write a letter to say thank you, I'm so
excited about selling my painting"; makers' cut about a fifth, fine.
- `game/gallery.js`: `PAINTERS` (Dad, Juniper, Mr Okada, Mei: works with titles, prices, colours, and their thank-you lines),
  `MAKERS` (Auntie Lin, Bo, Noor, Wren, Hana, Felix) and their `mk_*` items (kind "gift"; icons in icons.js).
  `stockUp` on Mondays (and the first time): painters fill empty frames (one left free while Mel has a sip-and-paint painting),
  makers top up to 3. `sellPainting` (Mel keeps `TOKEN` 10, the letter a week later: `galleryMail` into `localMail`),
  `sellMade` (Mel keeps about a fifth), `buyMade` (Mel pays full price, all to the maker), `hangOwn`/`takeDown` (never for sale).
- giftshop.js: `giftSellMinute` sells a painting now and then (.05 of sale chances) and makers' things (.18); panels `ggallery`, `gmakers`.
- world.js: gift shop `G:[262,150]` (wall, label above via scenes.js) and `H:[446,594]`; scenes.js art `gallerywall`, `makershelf`
  (`G.galleryStock` stocks before drawing). core.js: `data-gg` (hang, down, buy); the wall redraws when something sells while Mel's there.
- Next (round 197): imports from trip friends in the address book.

## Round 197: every painting its own picture; give your own paintings
Mel: "The paintings all look the same". `gallery.js` `paintSVG` draws each work's motif (`works[i][4]`: dusk, vines, jetty, rows, orchard, rain, wisteria, cat, window, well, herons, pine, bridge, jar, dahlia, cosmos, rose; Mel's own: rows, cypress, still), on the wall (scenes.js) and in the panel. `framesNow` gives older frames their motif by title.
Mel: "When I take down the painting, can I gift it?" PAINTINGS (terrace-people.js) gain `to: "family"` and lines; a keepsake with `to` opens the gift chooser (still with Keep it), and `postable` lets it go by post.

## Round 198: from our travels
- contacts.js: `importable(id)` (their PEN `back`, a gift with a price; 50 friends have one). On Mel's third post to someone
  (with the gift shop owned) the reply's P.S. offers a weekly box (`b.offers`, `offerLine`; Jason's own wording). The address
  book shows Yes please / No thanks, then Stop (`acceptOffer`, `declineOffer`, `stopLine`; up to `MAX_LINES` 5).
  `travelTick` (hourly in core's sales loop): a box of `BOX` 4 at `TRADE` 0.8 of the price, paid on arrival; no coins, no box
  that week; only one box however long Mel's away. Stock in `F.giftshop.travel`.
- giftshop.js sells them at the friend's own price (all Mel's). gallery.js `makersPanel` has a "From our travels" section with Take one (`takeTravel`).
- Test block "round 198".

## Round 199: Mel's olive oil in the basket
Mel: "I took four bottles of olive oil... put it in the basket, and it disappeared immediately". Basket oil joined the mill's own bottles (`c.oil`), and Tomi (`inesStep`, 2 to 5:30pm) infuses as soon as there's oil, a free jar and basket herbs; his `craft(..., "basket")` also took oil from Mel's backpack first. Now Mel's oil stays in `basket.oliveoil` ("Your olive oil"); Tomi uses only `c.oil` ("The mill's own olive oil", `unbasket:milloil`); Mel's bench takes backpack, then her basket, then the mill's bottles. Upstairs, a flash says when Tomi starts an infusion.

## Round 200: Tomi only presses
Mel: "I dont want Tomi to do anything upstairs... take the olives from the crate, press it into bottles of olive oil, and then put them into the basket upstairs. Thats it." `inesStep` no longer infuses; his pressing goes into `basket.oliveoil` (old `c.oil` bottles move there too, in `craftState`). Olive oil tastings are Hazel's now (`millSlot`, the tasting panel, core's line), and the weekend one moves to 4:15 (`TASTE.weekend`) so it follows her Saturday workshop. Tomi's intro and a line updated.

## Round 201: beeswax in the basket
Mel: "I need to be able to put beeswax in the basket". `basketable` already allowed it, but the basket tab only listed herbs, goat's milk and olive oil, so there was no button. Added.

## Round 202: the gift basket
Mel: "How do I see what's on the table that I've put out... shouldn't there be a table next to it for gifts?" A new gift shop station `gbasket` (world.js `I:[176,600]`, scenes.js art `giftbasket`: up to six little parcels in each wrap's own paper colour, from `F.paperie.wraps` + paper-icons `COL`). Its panel (giftshop.js `PANEL.gbasket`) lists what's in it (Take it back: `takeWrapped`) and the wrapped gifts in the backpack (Put it in: `putWrapped`), via `data-gs` `wput`/`wback`. The wrapping table now just points to the basket. Test block "round 202".

## Round 203: story recaps, thank-you notes, trousers
Mel: villagers' story chapters read as broken-up speech without context; thank-you notes named the gift twice; the trouser outline was broken. Every story chapter after the first (data/stories.js) now has a `recap` line, shown as the first bubble when the chapter is told (stories.js `tellStory`). core.js `thankNote`: wrapped gifts open "Thank you for the parcel in X paper!", and when the item's own line already names it the note opens "Thank you so much!" (`namesIt`). Trousers: Mel's `.otrouser` legs (index.html) now start at y -25 under the shirt and overlap in the middle, and applyWear shrinks `oHips` in trousers to a small unoutlined patch over the middle (so the centre seam only starts below the crotch), so each side of the trousers is one unbroken line (the unstroked hip block used to break it). Villagers' legs (people.js `personArt`) also reach up under the top. Test block "Stories pick up where they left off (round 203)".

## Round 204: more keepsake shelves; the boat towns plan (approved)
- **Shelves:** six more keepsake spots in companions.js `KEEP_SPOTS`: home3/home4 (under the two windows), room3/room4 (left of Mel's window), office1/office2 (home office left wall; `BUILDING.office`).
- **Boat towns, approved by Mel (round 204).** Build order: round 0 the boat as transport, then four rounds each for Saltwick Harbour, Portovenere, Puffin Isle, then Bali and Santorini (each of those two gets its own full plan for Mel before building).
  - **Boat as transport:** tap the owned boat (goals `boat`): dolphin cruise, or "Sail to…". Party up to 8 including Mel. Fuel only (Saltwick 10, Puffin Isle 14, Portovenere 24; Jeju too, by your own boat, landing at the Jeju harbour pier). Set off 8am to 2pm, home by 7pm (the boat takes you home at 7pm). Not on downpour days. A short crossing scene per route; a mooring in each town.
  - **Saltwick Harbour** (Whitby / Robin Hood's Bay): arrive bottom left. Screens: The Quay (fish market shed, twin pier lights, swing bridge) | East Side (cobbled lane, jet jeweller, pub, chandlery, steps) / West Cliff (whalebone arch, bandstand, beach huts, clifftop picnic) | Abbey Headland. Rooms: fish market hall, chandlery, Copper Kettle tearoom, jet workshop (polish jet), Fisherman's Arms (shanty night). Goods: lobster, **brown crab (instead of clams; Mel agreed)**, sea salt, dulse, sweet onions; jet earrings, oilskin hat, curd tart, Saltwick rock, ship in a bottle. Locals: Nan Storr (fishwife), Tom Hawsker (chandler, restoring a coble), Priya (jet carver). Collection: jet charm bracelet (6 charms, wearable). Acts: Mum tries on earrings, Dad loses his sandwich to gulls, Ma Ma picks a lobster, Gong Gong reads the tide board, Darren walks the pier, Marcus cheers the swing bridge, Angelina spooked by gravestones, Evan crabbing off the quay.
  - **Portovenere:** arrive bottom right. Screens: The Borgo | The Harbour (tower-house wall, Palmaria) / Castle Doria | San Pietro Point (striped church, Byron's Grotto). Rooms: mussel co-op (stuff mussels), marble bottega, Poets' bookshop (write a line), San Pietro (choir), bar on the quay, **plus a seashell ornament shop (Mel, round 204: shell ornaments to take home as keepsakes)**. Goods: mussels, chestnut flour, salted capers, wild fennel seeds; pandolce, portoro coaster, poetry book, magnet. Locals: Rosa (mussels), Ilario (marble), Signora Bianca (bookshop). **Jason and Luca pop over some days** (joyful; never mention his death). Collection: poet's notebook (6 lines). Acts: Mum swims off the rocks, Dad ramparts guidebook, Ma Ma headscarf + nonnas, Gong Gong watches mussel boats, Darren jumps off rocks, Marcus snorkels the grotto, Angelina writes a poem, Evan harbour cats. No pesto/focaccia/lemons/chickpeas (Cinque Terre's).
  - **Puffin Isle** (Skomer / Farnes / Lundy): arrive top left. Screens: North Haven | The Wick (puffin cliffs) / The Old Farm | Lighthouse Point. Rooms: lamp room (polish the lens), keeper's kitchen, warden's hut (bird count), boathouse studio (sea-glass suncatcher), farm tearoom. Goods: sea buckthorn, rock samphire, island thyme honey; knitted puffin, suncatcher, almanac. Puffin postage stamp on letters posted there. Locals: Morwenna (keeper), Finn (warden), Ivy (sea glass). Collection: sea glass you find yourself, 7 colours (red rarest), jar on the windowsill. **Puffins are seasonal (April to early August), seal pups Sep to Dec; the Sail to… panel must say what's on the island before you set off (Mel).** Acts: Mum thrift garland, Dad puffin waddle, Ma Ma forages samphire, Gong Gong polishes brass, Darren coils ropes, Marcus watches seal pups, Angelina sea glass to the light, Evan counts puffins / seal pups.

## Round 205: the boat as transport (boat towns round 0)
- **trips.js:** `by: "boat"`. A town with a `boat` entry (`{fuel, pier, arrive, arriveLine, blurb, sight, sees?(month)}`) can be sailed to in Mel's own boat. `BOAT_SEATS` 8 (Mel + 7 of the family), `BOAT_OUT` 8am to 2pm, `BOAT_HOME` 7pm (`backBy(F, town)` gives the trip's last time home; townTick sails everyone home at 7pm). `fareFor(…, "boat")` is the flat fuel. `buyTrip(…, by, rough)` refuses a full boat, a town without `boat`, or a downpour day (`stormyOn`). `sailPanel` (the boat's panel at the jetty: the dolphin cruise button `data-cruise`, town chips `data-btown`, the town's `sees(month)` line so Mel knows what's on before setting off (Puffin Isle's puffins), the 7-seat picker). `homePanel(…, "boat")`: "Sail home".
- **core.js:** tapping the owned boat opens `railOpen = "boat"` (the cruise is a button there now). `boatRide` uses `ownBoatRideArt(home, sight)` (town-jeju.js) with `BOAT_SIGHTS[town.boat.sight]` on the way out. In a town, tapping `T.boat.pier` on a boat trip opens the boat's home panel; home lands at `VILLAGE.boat.door`.
- **Jeju by boat:** `TOWNS.jeju.boat` (fuel 20, ties up at the ferry pier, sight "jeju": the red and white horse lighthouses).
- **Tests:** block "your own boat sails to towns (round 205)"; "big goals" now opens the boat's panel and taps the cruise.

## Round 206: Saltwick Harbour round 1 (the four screens)
- **Data:** `src/data/saltwick.js` (`SW_TOWNS`, `SW_PLACES`, `SW_BRIDGES`, `SW_ARRIVE`, `SW_BOUNDS`, `SW_OBST`, `SW_NAMES`, `SW_EVAN`), merged in towns.js and core.js like Bellbird's. `by: "boat"` (the station ticket chips now only list `by: "train"` towns). `boat: {fuel: 10, pier: "swboat", arrive: sw_quay [300, 560], sight: "saltwick"}`. Lines, hints, family wander spots; `acts` and `rooms` empty until rounds 207 to 209.
- **Screens** (horseshoe, no ring: the river mouth splits the town): `sw_quay` (arrive, bottom left: pontoon and your boat, fish market shed, Copper Kettle, lobster pots, the pier with its green light, swing bridge east, slope north) | `sw_east` (lane, jet workshop, Fisherman's Arms, chandlery, steps north) / `sw_west` (whalebone arch, bandstand, clifftop lawn, beach huts below the cliff) | `sw_abbey` (ruins, church and gravestones, pond, view).
- **Art:** `src/art/town-saltwick.js` (`saltwickArt`, `SALTWICK_SIGHT` for the crossing). Pantile cottages (`cottage`), swing bridge with December lights, kittiwakes on the pier in summer, a sea fret some autumn and winter mornings (`fretOn`).
- **Music:** audio.js `saltwick` "Sunday on the bandstand".
- **core.js:** the boat pier check now runs before the station check in `townSpot` (the town's `station` is the pier).
- **Tests:** block "Saltwick Harbour by boat (round 206)".

## Rounds 207 to 209: Saltwick Harbour rooms, people, activities, family (Mel: "go with rounds 2 3 and 4")
- **Rooms (207):** `sw_market` (door swmarket, quay), `sw_kettle` (swkettle, quay), `sw_jet`, `sw_pub`, `sw_chandlery` (East Side). Art `src/art/saltwick-rooms.js` (`saltwickRoomArt`), layout `src/data/saltwick-rooms-layout.js` (`SW_ROOM_OBST`, `SW_ROOM_STAND` where the keepers stand, `SW_PUB_SINGERS`, `SW_ROOM_PARTY`). Spots (`data-rdspot`): the shop/menu in each room (its own id), `swpolish`, `swcharms`, `swshanty`; touches `swscales`, `swlantern`, `swyard`, `swwindow`, `swfire` (core.js `SW_TOUCH`). Room music `sw_market`, `sw_chandlery`, `sw_kettle`, `sw_jet`, `sw_pub` (audio.js).
- **Goods (207):** `SW_GOODS` in data/saltwick.js, merged into TOWN_GOODS. Ingredients lobster, crab_brown, onion (kitchen specials `swlobster` 17, `crabcroq` 16, `yorkies` 15, `TOWN_NAME.saltwick`), seasalt and dulse (also scoop.js `INGR`: gelato and bonbon discovery). Gifts sw_hat, sw_rope, sw_curd, sw_rock, sw_tea, sw_jetear, sw_magnet (fridge6 added); keepsakes sw_ship, sw_lantern, sw_jetpend; earned keepsakes sw_song (the shanty) and sw_bracelet.
- **People (208):** `src/data/sw-people.js` (`SW_PEOPLE`, local "saltwick", merged in npcs.js): nanstorr, tomhawsker, priyajet (story tellers: stories.js chapters with recaps, game/stories.js LOCALS and rewards storrhat/kittiwake/jetear), maud, ged, shantybilly and shantyalf (nets on the quay mornings, singing in the pub 2 to 5), visitors swjen, swraven, swlily (tourist). Letters `src/data/pen-sw.js` (`PEN_SW`: nanstorr, tomhawsker, priyajet, maud); contacts.js region "saltwick", postage 2 (only people with a PEN entry go in the book).
- **Activities (208), `src/game/saltwick.js`:** polishing jet with Priya (3 rubs on the stone, 3 buffs on the leather, 8 coins: the anchor charm the first time, then a pendant), the shanty (`SHANTY`, 2 to 5 with Billy there: Sing or HEAVE per line; the song sheet the first time), crabbing off the quay (`swcrab` place on sw_quay, 2 coins: wait three times, pull, 0 to 4 crabs, tip them back). Tearoom `KETTLE` and bar `BAR` treats. Handlers: core.js `data-sw`.
- **Charm bracelet (209):** `CHARMS` anchor (polish), lobster (buy one), lighthouse (`swpiers`), abbey (`swabbey`), gull (sit on `swlawn`), bridge (cross the swing bridge while it's open: `bridgeOpen`, 5 minutes from 10:30, 12:30, 14:30, 16:30). core.js `swCharm`; all six gives `sw_bracelet`. The charm board (`swcharms`) in the jet workshop shows progress.
- **Family acts (209):** Mum `tryon` (sw_east, the jet window), Dad `gulls` (sw_quay), Ma Ma `lobster` (in sw_market), Gong Gong `tide` (sw_quay, by the tide board `swtide`), Darren `pierwalk` (sw_quay, pier end), Marcus `bridgecheer` (sw_east by the bridge), Angellina `spooked` (sw_abbey, gravestones). Props in people.js / npcs.js PROPS / npcs.css. Evan's thing is the crab line (he holds the bucket and counts).

## Rounds 210 to 213: Portovenere (boat towns), all four rounds
- **Data:** `src/data/porto.js` (town `porto`: `PV_TOWNS`, `PV_PLACES`, `PV_BRIDGES`, `PV_ARRIVE`, `PV_BOUNDS`, `PV_OBST`, `PV_NAMES`, `PV_EVAN`), `src/data/porto-goods.js` (`PV_GOODS`), `src/data/pv-people.js` (`PV_PEOPLE`, local "porto"), `src/data/porto-rooms-layout.js` (`PV_ROOM_OBST`, `PV_ROOM_STAND`, `PV_ROOM_PARTY`, `PV_CHOIR`), letters `src/data/pen-pv.js` (`PEN_PV`: pvrosa, ilario, bianca, lia; contacts region "porto", postage 4). Fuel 24, arrive pv_harbour [300, 560] (bottom right).
- **Screens** (a ring): `pv_castle` | `pv_point` / `pv_borgo` | `pv_harbour`. Art `src/art/town-porto.js` (`portoArt`, `PORTO_SIGHT`): the palazzata of tall tower-houses, the castle, striped San Pietro on its rock, Palmaria across the strait, mussel floats, swifts, cormorants; seasonal touches.
- **Rooms:** `pv_mussels`, `pv_bar` (quay), `pv_bottega`, `pv_books`, `pv_shells` (Borgo; Mel's seashell ornament shop, round 204), `pv_church` (point). Art `src/art/porto-rooms.js` (`portoRoomArt`). Room music pv_* and town `porto` (audio.js).
- **Goods:** mussels, chestnutflour, capers, fennelseed (kitchen specials `muscoli` 16, `castagnaccio` 15, `capperi` 15; scoop `INGR` for chestnut flour, capers, fennel); gifts pandolce, poems, bookmark, magnet (fridge7), pebble, shell garland; keepsakes coaster, bowl, and Lia's shell mobile, box, mirror, wreath, boat, frame; earned pv_verse and pv_notebook.
- **People:** pvrosa (Rosa; "rosa" is already a Honeybrook visitor), ilario, bianca (stories, rewards pvshellbox / pvpandolce / pvcoaster / pvpoems), lia, tonio, donpiero, choir1 Giulia, choir2 Matteo, visitors pvsofia and pvhugo (tourist). **Jason and Luca** come over on Tuesdays and Saturdays (npcs.js `dow: [2, 6]` slots first in their routines): the bar at 11, then Jason the bookshop and Luca the point, till 4.
- **Activities** (`src/game/porto.js`, core.js `data-pv`): stuffing mussels with Rosa (open 3, fill the right 4, never chocolate, tie 3; her recipe), a line in the Poets' visitors' book (begin, middle, end: framed the first time), the choir at San Pietro (11 to 12 and 4 to 5 with Don Piero: listen 3, sing the last note). The bar's treats. Touches `PV_TOUCH`. The harbour cats `pvcats` (Evan).
- **The poet's notebook:** six lines (`LINES`): castle (`pvcastle`), swifts (`pvfigs`), grotto (`pvgrotto`), church (the choir), ropes (`pvropes`), strait (`pvpalmaria`); all six gives `pv_notebook`. core.js `pvLine`.
- **Family acts:** Mum `swim` (point), Dad `rampart` (castle), Ma Ma `gossip` (Borgo), Gong Gong `boatwatch` (harbour), Darren `rockjump` (point), Marcus `snorkel` (grotto), Angellina `verse` (poets' bench). Props swimcap, guidebook, headscarf, handsback, splash, snorkelmask, quillpad.
- **Tests:** "Portovenere by boat (rounds 210 to 213)"; the specials count is 34.

### Noted (Mel, after round 217): Hokkaido instead of Santorini
- The last two boat towns are now **Bali and Hokkaido** (Santorini dropped before anything was built). Each still gets a full playbook plan for Mel to approve first.
- Hokkaido must feel unlike Kyoto (already a train town) and unlike the Lavender Hills (lavender is already done), e.g. lean on snow and seasons, the seafood morning market, canals and glassblowing, hot springs, red-crowned cranes.
- **Mel's Hokkaido wishes (for its plan):** four screens: (1) a **hot springs valley** (a whole screen of onsen, steam, the valley), (2) **Niseko** (in winter, snow and **skiing**; other seasons too), (3) the **morning seafood market**, (4) a **flower farm** (rainbow fields) that **ties into Mel's flower farm back home** (e.g. seeds or bulbs to grow there, or a way to send her own flowers). **Sakura trees everywhere in spring** across the town.

### Bali, approved by Mel ("I love it go"), rounds 218 to 221
- Full plan in chat (Ubud / Jatiluwih / Tirta Empul / Sanur). Spec for the build: town `bali`, scenes `ba_beach` (arrive, top right) | `ba_terraces`, `ba_ubud`, `ba_temple`; rooms `ba_warung`, `ba_offer` (canang sari), `ba_gamelan` (play in the orchestra), `ba_silver`, `ba_market`. Ingredients vanilla, lemongrass, kaffir lime leaves, black rice, snake fruit (specials satay lilit, black rice pudding, and a third). Locals bawayan, bamade, baketut (stories). Collection: six offerings at six shrines, a carved Garuda. Acts: Mum flowerear, Dad coconut, Ma Ma headbasket, Gong Gong bale, Darren plant, Marcus monkeyhead, Angellina legong; Evan follows the paddy ducks. Fuel 30. Seasons: dry Apr to Oct, wet Nov to Mar, Galungan penjor some days.

## Rounds 214 to 217: Puffin Isle (boat towns), all four rounds
- **Data:** `src/data/puffin.js` (town `puffin`: `PI_TOWNS`, `PI_PLACES`, `PI_BRIDGES`, `PI_ARRIVE`, `PI_BOUNDS`, `PI_OBST`, `PI_NAMES`, `PI_EVAN`, `puffinSeason(day)` "puffins" Apr to 10 Aug / "late" / "seals" Sep to Dec / "winter" Jan to Mar, `seasonSay(id, day)`), `src/data/puffin-goods.js` (`PI_GOODS`), `src/data/pi-people.js` (`PI_PEOPLE`, local "puffin": morwenna, pifinn, piivy ("finn" and "ivy" are taken), bryn, dai, visitors pibirder, pibirder2, pihiker), `src/data/puffin-rooms-layout.js`, letters `src/data/pen-pi.js` (postage 2). Fuel 14; arrive pi_haven top left. **The boat's panel says what's on the island this month before Mel sets off** (`boat.sees`), as Mel asked.
- **Screens** (a ring): `pi_haven` | `pi_wick` / `pi_farm` | `pi_point`. Art `src/art/town-puffin.js` (`puffinArt`, `PUFFIN_SIGHT`): puffins in season, seal pups Sep to Dec, winter seas, bluebells and thrift in their months, rabbits.
- **Rooms:** `pi_warden`, `pi_lamp`, `pi_kitchen`, `pi_studio`, `pi_tearoom` (`src/art/puffin-rooms.js`; the warden's chart changes with the season). Music `puffin` and pi_* (audio.js).
- **Activities** (`src/game/puffin.js`, core.js `data-pi`): the bird count at Finn's window (the season's bird: puffins, seal pups or gannets), polishing the lens with Morwenna (four panels, three turns of the clockwork), a suncatcher at Ivy's bench (five pieces, 6 coins, keepsake), tearoom and kitchen treats. **Sea glass** on the cove (`piglass`): three finds a day, weighted (red 2%); one of every colour gives `pi_glassjar`. Touches `PI_TOUCH`.
- **Kitchen:** seabuckthorn, samphire, pi_honey; specials `buckthorn` 15, `samphirefritters` 15, `honeycake` 16 (37 trip specials in all). Scoop INGR sea buckthorn and thyme honey.
- **Family acts:** Mum `garland`, Dad `waddle`, Ma Ma `forage`, Gong Gong `brass`, Darren `coilrope`, Marcus `sealwatch`, Angellina `seaglass`; Evan clicks Finn's counter.
- **Tests:** "Puffin Isle by boat (rounds 214 to 217)"; specials count 37.

## Rounds 218 to 221: Bali (boat towns), all four rounds
- **Data:** `src/data/bali.js` (town `bali`: `BA_TOWNS`, `BA_PLACES`, `BA_BRIDGES`, `BA_ARRIVE`, `BA_BOUNDS`, `BA_OBST`, `BA_NAMES`, `BA_EVAN`; `baliSeason(day)` dry Apr to Oct / wet; `baHarvest` Aug to Oct (gold terraces), `baKites` Jul to Sep, `baNyepi` March, `galunganOn(day)` penjor poles), `src/data/bali-goods.js` (`BA_GOODS`), `src/data/ba-people.js` (`BA_PEOPLE`, local "bali": bawayan, bamade, baketut, banyoman, bakomang, players baplayer1 Wira and baplayer2 Agus, visitors basurfer Jess and bayogi Lars), `src/data/bali-rooms-layout.js` (with `BA_PLAYERS`), letters `src/data/pen-ba.js` (postage 8). Fuel 30, the longest sail; arrive ba_beach top right.
- **Screens** (a ring): `ba_terraces` | `ba_beach` / `ba_temple` | `ba_ubud`. Art `src/art/town-bali.js` (`baliArt`, `BALI_SIGHT`).
- **Rooms:** `ba_warung` (beach), `ba_offer`, `ba_silver`, `ba_market` (Ubud), `ba_gamelan` (temple). Art `src/art/bali-rooms.js`. Music `bali` and ba_* (audio.js).
- **Activities** (`src/game/bali.js`, core.js `data-ba`): a canang sari on Ibu Wayan's mat (fold 3, white east, red south, yellow west, blue north, rice and incense; 2 coins), carried to a shrine. **Six shrines** (`SHRINES`: bashrine1 to 4, babanyan, bamonkeys): an offering at all six gives the carved Garuda `ba_garuda`. The gamelan with Made (9 to 12 and 3 to 6.30, Made must be there: strike, rest, gong). The warung's treats. Touches `BA_TOUCH`. Kites in season (`bakites`), the harvest (`bapaddy`), Evan marches with the paddy ducks (`baducks`).
- **Kitchen:** ba_vanilla (home already has `vanilla`), lemongrass, kaffir, blackrice, salak; specials `satay` 16, `blackricepud` 15, `salakfritters` 15 (40 trip specials in all). Scoop INGR Bali vanilla, lemongrass, kaffir lime, snake fruit. Fridge magnet spot `fridge8`.
- **Family acts:** Mum `flowerear` (temple), Dad `coconut` (beach), Ma Ma `headbasket` (Ubud), Gong Gong `bale` (pavilion), Darren `plant` (paddy), Marcus `monkeyhead` (Ubud), Angellina `legong` (temple).
- **Tests:** "Bali by boat (rounds 218 to 221)"; specials count 40.

## Rounds 222 to 225: Hokkaido (boat towns), all four rounds (Mel: "Go for Hokkaido")
- **Data:** `src/data/hokkaido.js` (town `hokkaido`, music `hokkaido`; `hkSeason(day)` winter Dec to Mar / spring 1 to 19 Apr / sakura 20 Apr to 31 May / summer Jun to Sep / autumn Oct, Nov; `snowOn`, `sakuraOn`, `stripesOn`), `src/data/hokkaido-goods.js` (`HK_GOODS`), `src/data/hk-people.js` (hkharuko, hkkenta, hksato (stories), hkkumiko, hkben, hktakeshi, visitors hkskier, hkcyclist), `src/data/hokkaido-rooms-layout.js`, letters `src/data/pen-hk.js` (postage 8). Fuel 30; arrive hk_market bottom left [180, 470].
- **Screens** (a ring): `hk_niseko` | `hk_flowers` / `hk_market` | `hk_onsen`. Art `src/art/town-hokkaido.js`: sakura on all four screens late April and May, snow and dancing cranes in winter, flower stripes in summer, gold birches in autumn.
- **Rooms:** `hk_hall`, `hk_glass` (market), `hk_ryokan` (onsen), `hk_lodge` (Niseko), `hk_cafe` (flowers; the sign says Hana Farm). `src/art/hokkaido-rooms.js` (windows follow the season).
- **Activities** (`src/game/hokkaido.js`, core.js `data-hk`): a seafood bowl at Haruko's counter (three toppings, wasabi or not; 7), a glass float with Kenta (gather 2, blow 3, colour, turn 2; 12; keepsake `hk_myfloat`, once; Kenta must be there), the onsen properly (wash, rinse, soak 3, tea; 6), skiing Dec to Mar at the lodge (hire 8, a three-step lesson unlocks the red run that day) or a walk with Ben the rest of the year, café treats, onsen eggs (`hkeggs`), the foot bath, seasonal lines (stripes, cranes, lift, birches), Evan sledging and snow angels (`hksled`, `hkhill`). Touches `HK_TOUCH`.
- **The seasons scroll** (core.js `hkScroll`): a visit in spring (or sakura), summer, autumn and winter (marked on arrival), a ski run and a bath; all six gives `hk_scroll`.
- **Home flower farm link:** Kumiko's seed rack (`hkseeds`, 12 each) unlocks poppies, lupins, salvia and marigolds (`data/orchard.js` `unlock: "hokkaido"`, `flowerOpen`; `noscoop` keeps them off the gelato list; lupins and salvia draw as spires). Her rainbow rows (`game/orchard.js` `rainbowRow`): four different flowers along one row of beds, none faded: one extra stem a picking.
- **Kitchen:** hk_milk, hk_melon, kingcrab, unikura, kombu; specials `crabhotpot` 17, `kaisendon` 18, `misobuttercorn` 15 (43 trip specials). Scoop INGR Hokkaido milk, Yubari melon (hk_milk is not a bonbon filling). Fridge magnet `fridge9`.
- **Family acts:** Mum `footbath`, Dad `crableg`, Ma Ma `unitray`, Gong Gong `onseneggs`, Darren `skis`, Marcus `softserve`, Angellina `musicbox`.
- **Tests:** "Hokkaido by boat (rounds 222 to 225)"; specials count 43.

## Round 226: the boat towns by ferry too (Mel)
- `data/towns.js` (end): Saltwick, Portovenere, Puffin Isle, Bali and Hokkaido get `ferry: {fare, pier (= boat.pier), arrive (= boat.arrive), arriveLine, blurb, sees}`; fares a person (Evan free): Saltwick 12, Puffin Isle 16, Portovenere 28, Bali 45, Hokkaido 45 (dearer than your own boat's fuel for a family). Boat-town hours (out 8 to 2, last ferry home 7pm).
- `game/trips.js` `ferryTowns()`; the ferry ticket panel has a chip per ferry town (`data-ftown`, core.js `ferryTown`) and shows `sees(month)` (Puffin Isle's seal pups / puffins) before you buy.
- core.js townSpot: the ferry pier check comes before the station check, but in a boat town only on a ferry trip (the pier is also the boat's mooring). The Hokkaido scroll marks the season on a ferry arrival too.
- Test "The boat towns by ferry (round 226)". (The auto seeder sows from seeds in the backpack; it never buys any.)

## Round 227 (Mel): bigger press, Tomi bottles everything, the chocolate line keeps going
- `game/mill.js` PRESS_MAX 4 to 12 (press buttons: 1, 4, all you can). `millcraft.js` `inesStep`: Tomi (at the mill 10 to 5, Mon to Sat) bottles EVERY finished pressing, Mel's too, into the upstairs basket, and presses up to PRESS_MAX from the olive crate.
- `game/cocoa.js` `cocoaTick`: the kitchen line (`handStep`: temper, grind, roast, mould) runs on Mateo's shifts AND whenever the shop's open (Amara, 11 to 8, Tue to Sun; Mondays too with the assistant), so evening pots don't sit at the grinder.
- Test "The press and the chocolate line keep going (round 227)".

## Round 228 (Mel: "Tomo cycles across buildings and even water")
- core.js `bikeRow(bounds)`: Tomo's ride-by picks the row nearest just below Mel with a clear stretch at least 280 wide (checked at y, y-14, y+4 against `rideBlocked`), and rides only along that stretch (npcs.js `rideBy(..., xr)`, fading in and out when it stops short of the screen edge); no clear row, no ride-by.
- paths.js `rideBlocked`: the walking obstacles plus bike-only ones for screens without walking obstacles (`RIDE.bay`: the sea, the deck, the Scoop Shack, the shopfront under renovation, the trees). On the foreshore the walkable bounds keep him off the sea.
- Test: in "the ice cream trolley, and the delivery bike's orders", shore and bay checks.

## Round 229 (Mel: "I'm stuck here on mobile", Mel above the gift shop's back wall)
- core.js `unstick()` (every frame, indoor rooms with an INNER arrive point only; not while sitting or paddling): if Mel is well outside the room's walkable bounds (30px sideways/below, 40px above), she's put back at the room's arrive point by the door. Covers a stale saved spot (F.where) or a sync from another device.
- Test "Never stuck outside a room (round 229)" (opens with resume on).

## Round 230 (Mel: still stuck, on the home screen, with the map shifted)
- The real cause: Mel's position could become NaN (a tap worked out while the map had no size, or a spot with no data-x/y). NaN froze her at the SVG origin and made `cam.x` NaN, which broke the world transform, so every later tap was NaN too.
- core.js: `walkTo` ignores non-finite targets; `unstick()` (every frame, ANY screen) resets a non-finite Mel/target/camera (to the room's arrive point, or the bottom middle of the screen's bounds) and a non-finite Evan; `updateCam` never feeds NaN into the camera; `save()` never stores a non-finite F.where; resume skips one. Dev hook `window.__mapleBreak()` (tests only).
- cocoa.js `handStep`: the line only roasts, buys sacks and grinds when something's wanted (a bonbon shelf under target, or a kind under the wall's 40 counting tempered and coming pots); before, with the longer hours from round 227, it kept buying sacks into a full shop (about 500 coins a week of beans for nothing). A week's takings are unchanged (about 800).
- Tests in "Never stuck outside a room (round 229)".
- Round 230 too (Mel: "Tomo is still paddling across the water"): paths.js `RIDE` also has Honeybrook Woods' river, the stream down the left of the vineyard and the lane, and the lane's cottage roofs. Rendered every Honeybrook outdoor screen with the chosen row to check.

## Rounds 231 to 234: Formentera (ferry and boat; Mel: "Go for Formentera")
- **Data:** `src/data/formentera.js` (town `formentera`, music `formentera`; `flamingosOn` Sep to Apr, `marketOn` Wed and Sun May to Oct, `saltOn` Jul to Sep, `fmSeason`), `src/data/formentera-goods.js` (`FM_GOODS`), `src/data/fm-people.js` (fmtoni, fmmargalida, fmrainbow (stories), fmjoan, fmmarina, fmpep, visitors fmdiver, fmcyclist2; Rainbow at La Mola Wed and Sun all year, routines can't do months), `src/data/formentera-rooms-layout.js`, letters `src/data/pen-fm.js`. Boat fuel 28; ferry 30 a person (towns.js FERRY_FARE). Arrive fm_illetes [190, 470].
- **Screens** (ring): `fm_salines` | `fm_mola` / `fm_illetes` | `fm_village`. Art `src/art/town-formentera.js`. Rooms `fm_bar`, `fm_salt`, `fm_bakery`, `fm_light`, `fm_bikes` (`src/art/formentera-rooms.js`).
- **Activities** (`src/game/formentera.js`, core.js `data-fm`): raking salt with Toni Jul to Sep (`fmpans`; rake 4, skim 2; two flordesal a day; the first time `fm_myflor` to keep), snorkelling the seagrass (`fmsnorkel`; once a day, three sightings, fish card of 8), bikes at Joan's (3 a bike, Evan free) then the Green Route to La Mola (setScene), the market (`fmmarket`, market days), three lighthouse stamps (`fmharbourlight`, `fmbarbaria`, `stamp:mola` in the lighthouse) for `fm_lighthouse`, the bar's and bakery's treats, flamingos, Evan's crabs. Touches `FM_TOUCH`.
- **Kitchen:** flordesal, peixsec, fm_fig, fm_cheese; specials `ensaladapayesa` 16, `flao` 15, `figbread` 15 (46 trip specials). Scoop INGR flor de sal (salted caramel) and figs. Fridge `fridge10`.
- **Family acts:** Mum `sandals`, Dad `bikebell`, Ma Ma `figpick`, Gong Gong `flamingos`, Darren `stonestack`, Marcus `maskup`, Angellina `shorepose`.
- **Tests:** "Formentera by ferry (rounds 231 to 234)"; specials 46.

## Round 235 (Mel: "the people on the Friday store are standing on their stands" and "I'm now able to walk on the sea, and so is Evan")
- **Friday market keepers:** core.js `stallFronts` now also adds the three Friday stalls' counters (`bayStallFront` in art/friday.js) among the people, sorted by y like the night market's, so the keeper at [x + 3, y - 9] is hidden from the waist down behind the counter. The awning sits higher (y - 80) so heads clear it.
- **No walking on the bay's sea:** paths.js `WATER.bay` (the sea left of about x 154, with the deck at x 104 to 248, y 308 to 428 left open) is added to `OBST`, and `offWater(scene, x, y)` moves a tap or Evan's target out on the water to the water's edge (walkTo, evanWalk). The bay never had walking obstacles before (only Tomo's `RIDE`). The woods' river and the streams aren't in it, because the river taxi stops stand in the water there.
- **Tests:** in "the ice cream trolley, and the delivery bike's orders": a tap on the bay's sea stops Mel at the edge.
- **Terrace bookings book (Mel: "Why can't I click my bookings anymore"):** Maple's always-on speech bubble sat right over the lectern when Mel stepped out onto the terrace, and a tap on a bubble only reached people under it. Now a tap on any speech bubble closes it and also reaches the place or thing under it (core.js `UNDER`: data-spot, data-tspot, data-rdspot, data-place, exits, pets, vines, trees and so on). Test in "The terrace and the Sunday long lunch (round 146)".

## Round 236: the holiday cottages (Mel: "a mini landlord game in itself")
- **The deal:** Elena's letter (`letsMail`, the first day after this round) puts **Fig Tree** up for sale at 2,000. **Bluebell** (3,000) goes on sale once Fig Tree has had its first guests (a second letter). A FOR SALE board stands by a cottage that's for sale on the lane, and a little heart by one Mel owns (art/hlane.js `letSign`). Tapping a cottage on the lane: the sale panel, or (owned) in through the front door, unless guests are staying.
- **Files:** `src/data/cottages.js` (COTTAGES, six STYLES with palettes, PIECES with three tiers each and their positions, ACCESSORIES, SPOTS, TASKS, the housekeeper Hattie, check-in 3pm, check-out 10am, deliveries 9:17), `src/game/lets.js` (all the logic, state in `F.lets`), `src/game/letpanels.js` (panels and `wireLets`), `src/art/cottages.js` (`cottageArt(scene, st)`). core.js: `coView`, `coArt`, `coDoor`, `coSpot`, `coTask`, `letsTick` (in the 1s interval).
- **Screens:** `figtree_down` / `_up` / `_bath` / `_garden` and the same for Bluebell (`coOf(scene)` -> {c, f}). Downstairs: sitting room and kitchen, the stairs up (side-on, like the mill's), the back door to the garden, the wall calendar, the guest book and catalogue on the console by the door, the fridge, the fruit basket on the table, the broom cupboard. Upstairs: bed, bedsides, wardrobe, window seat, rug, dressing table, and a door on the left wall into the bathroom. Round 237 (Mel): the bathroom is its own room (`_bath`): bath, basin, bath mat; towels, robes, a fern and soaps as extras; a door back to the bedroom. Garden: hot tub, table, festoon lights, flower beds, hammock, fire pit. Taps are `data-cospot` (`data-x`/`data-y` = where Mel stands).
- **Catalogue:** every piece has three tiers (tier 0 = a faint dashed outline to tap); accessories are one-offs. Orders go on the next morning's 9:15 train (`DELIVERY`), and Tomo sets them up. The look can be changed later for 120 (`REPAINT`).
- **Opening:** needs a look plus the basics (sofa, kitchen, dining table, bed). Listing stars 2 to 5 from comfort (tiers, the bed and hot tub count double, accessories one each). Rate a night = base (Fig Tree 34, Bluebell 44) x (0.7 + 0.1 x stars). Occupancy 30 to 85 in a hundred a day, from stars and reviews.
- **Bookings:** `extend` fills 28 days ahead, starting no sooner than the day after tomorrow; stays 2 to 4 nights, two guests from `GUESTS` (the tourists). A buffer of 0 to 3 days between guests (0 = a same-day changeover). Blocking a week (or changing the buffer) cancels the bookings it touches (not ones already checked in) and lets the calendar refill round it.
- **Changeover:** at check-out the cottage needs beds, bathroom, tidy (and the hot tub if it has one); guests arriving to an unready cottage leave a lower review. The fruit basket (3 fruit) and welcome fridge (2 of milk, eggs, honey, cheese) come out of the backpack and are extras that lift reviews. Hattie (14 a changeover, taken from the pay) does the cleaning part.
- **Scale and layout (round 237, Mel: "proportionate to me, placed like an interior designer would"):** furniture is drawn to Mel's size (she's about 65px tall in game; free-standing pieces at 1.2x real size) and spread through each room in zones, not lined up on the back wall. `BOUNDS` is per floor: downstairs and the garden are full size, the bedroom a little narrower, the bathroom a snug room in the middle of the screen with the cottage's thick walls and the landing round it (core.js `bounds()` takes either form).
- **Porch guests:** tours.js `letGuests` takes the owned cottages' guests from `porchGuests` (set by core.js `setLetsGuests`).
- **Tests:** "The holiday cottages: Elena sells Fig Tree, the catalogue, the train, bookings and changeovers (round 236)".

## Round 238 (Mel: the second grinder; and art for the dips and toppings "like the presents")
- **Second grinder:** it always worked (cocoa.js `slots`), but the grinder panel only described the busy one, so a free second grinder with no roasted beans looked missing. The panel now lists both grinders ("Free: ready for a sack of roasted beans"), says why it can't start (no roasted beans, a sack in the roaster, or no beans), and has a Roast a sack button right there.
- **The cone at the dip bar:** scoop.js `coneArt(col, fmt, dip, top)` draws the cone or waffle, the scoop in the flavour's colour, the dip's shell with drips, and the topping (each drawn its own way: sprinkles, coconut flakes, hazelnut pieces, mini marshmallows, caramel drizzle with salt, strawberry bits, gula melaka drizzle, popping candy with sparkles), clipped to the shell. It redraws as the chips change.
- **Tests:** in "Scoop Shack upgrades" (the picture) and "The Cocoa Room's vending machine (round 182)" (the grinder panel).

## Round 239 (Mel: "rain should be an hour at most")
- art/village-extras.js: `rainDay(day)` is the old daily roll (0 dry, 1 light, 2 downpour; same odds as before). `showerAt(day)` gives the day's one shower between 9am and 8pm: 45 to 60 minutes for a downpour, 20 to 40 for a light one. `rainLevel(day, hm = now)`, `rainyOn` and `stormyOn` are true only during the shower, so the rain overlay, brollies, rain fish, mushrooms, hot chocolate and honey all follow the hour.
- Sailing your own boat still checks the day (`rainDay(day) === 2`): a downpour day keeps the sea rough all day. Bee time (hfarm.js `beeTime`) only loses the downpour's shower, not the whole day.
- core.js `skyKey` includes the rain level, so an outdoor screen redraws when the shower starts or stops. Maple's line says it won't last long.
- Test: "rainy days" checks every shower in two years lasts 60 minutes or less, and it's dry either side.

## Round 240 (Mel: "check that nobody stands on tables or market stalls")
- millcraft.js: Hazel stood at [410, 508], the middle of the soap workshop table; she now teaches from the open floor at its left end, [346, 508], facing the table. Test in "Mulled wine, and the mill workshop and shop (round 153)".
- Checked by screenshot, with people in place: the mill's tasting table and workshop, the Sunday market, the night market, the Christmas market, the terrace long lunch, the wine shop, the Cocoa Room and disco night at the cellar. Stall keepers are behind their counters (stallFronts), diners are seated, nobody else is on a table.

## Round 241 (Mel: "nobody actually came up and bought stuff from my campervan pop-up")
- The crate sold quietly (a coin flash, about one sale every 25 minutes) and nobody was seen buying. Now `VAN_CRATE` is `{p: .05, here: .5}`: a sale about every 20 minutes while Mel is anywhere at the stop, and (round 242, Mel asked) about every 2 minutes while she is on the van's screen (`vanSellMinute(F, here)`).
- On the van's screen each sale is a passer-by (npcs.js `shopperVisit(look, at, onArrive)`, one of the regions' locals or a tourist): they stroll in from the side, stop at the crate, say something short ("I'll take one!"), the coins arrive, and they wander off. Sales made while Mel was elsewhere are added up quietly as before.
- Test: "Passers-by walk up to the campervan pop-up (round 241)".

## Round 243 (Mel: no exit mat in the cellar; "I thought I'd get extra space for stocking wines that I don't want to put on shelves yet and extra barrels")
- The cellar has no exit mat: its door on the east wall (`data-exit`, labelled "Wine shop") is the way back up (art/scenes.js `roomArt`).
- **The cellar store** (vineyard.js `cellarPanel`, opened from the wine wall, `vyView = "cellar"`): every bottled wine waits in the cellar; "Keep it here" sets `hold` so Celeste's stocking skips it (`sellTick` filters `!c.hold`), "To the shelves" stocks it, and "Back down" (`unstock`) brings a shelf wine back down (kept). It also shows the barrel racks (12 down here once the cellar door's open, beside the shed's 6) with a button for another barrel.
- Test in "The terrace and the Sunday long lunch (round 146)".
- **Fix (round 246, Mel: "can't click to the shelves or keep it here"; "no option to buy extra barrels for the cellar")**: core.js only ran `wireVine` for the vineyard and wine shop, so none of the cellar's panel buttons (wine wall, barrel racks) did anything; the cellar is now included. `barrelPanel` also has the "Another barrel for the cellar" button. Browser test: "The cellar's wine wall and barrel racks buttons work".

## Round 244: the secret passage and Tomás's wine cave (Mel: "what if the cellar had a secret passageway that needed to be discovered"; "wine cave with all four, a few days of clues, except it leads to the bay")
- **The story** (Mel's backstory: the Scoop Shack used to be a monastery): the monks of a little priory by the bay, where the Scoop Shack stands now, dug a wine cave and passage up under the vineyard to bring their wine down. Tomás Ruiz (the railwayman of 1912, Ines's great-great-grandfather) found it, bricked up the cellar end and hid the key; his own bottles sleep in a niche. His initials are already carved in the mill's beam (art/mill.js "T.R. 1912").
- **The trail** (game/secret.js, `F.secret.step`; at most one new clue a day, and it waits if Mel misses days):
  1. walking into the cellar (once the cellar door's built): the candle on the high table leans, Maple noses the racks (`cellarEnter`);
  2. a later day, tap the barrel racks: old bricks behind them, one scratched T.R. 1912 (`racksTap`);
  3. a later day, the old photograph at the mill: on the back, "Where the stone turns, the key sleeps" (`photoTap`);
  4. straight after, the millstone: the iron key (`stoneTap`);
  5. the bricks in the cellar: a keyhole, and a narrow door opens (`brickTap`).
  On a new day mid-trail, Maple gives a gentle nudge when Mel walks into the cellar.
- **The cave** (scene `winecave`, INNER under `cellar`; art/winecave.js `caveArt`, `cellarSecretArt(step)`, `kitchenSecretArt`; Mel asked for the doors to look secret: a floor-coloured panel on the cellar's west wall mirroring the real door, and ordinary-looking shelves in the gelato kitchen, each with only a hairline of lantern light and no label): ageing alcoves (`layDown`/`bringUp`: up to 24 bottles; +10% of the style's price a week, up to 80% (Mel asked for it to scale with the wine); `c.aged` counts weeks and rides on the cellar entry, and vineyard `stock()` adds `agedCoins(type, weeks)` to the shelf price), three forgotten bottles (`OLD`: a 1923 red, a 1958 sparkling, a 1931 white; keep one as a family gift or open it there), Monday candlelit suppers 7 to 9pm for four villagers (`supperSlot`, in npcs `slotAt` once the cave is found; Mel hosts once a night for 88), the old press, and a rusty gate that comes out behind a shelf panel in the Scoop Shack's gelato kitchen (`F.secret.through`; the panel is the way back in).
- Icons `oldred`, `oldfizz`, `oldwhite` (icons.js). core.js: `caveView`, `wireCave`, `data-secret` and `data-cavespot` taps.
- Test: "The secret passage under the cellar, and Tomás's wine cave (round 244)".

## Round 245 (Mel: "I love your backstory, let's make it part of the game. Hazel tells the story")
- data/stories.js `STORIES.hazel`: five chapters, the first gated on `cave` (stories.js `gateOk`: the passage found, `F.secret.step >= 5`). The priory and its monks digging the passage to the bay; the fishermen's boathouse; Tomás finding and bricking up the cave in 1912 (and Ines, his great-great-granddaughter); the post-war beach café where Hazel had her first knickerbocker glory; empty years, then Mel's Scoop Shack, "full circle". Told like every villager's story (a chapter a day, on a quest day, two tellers a day).
- The Scoop Shack end of the passage only exists once Mel has come through the cave's gate (`F.secret.through`).
- Test in "The secret passage under the cellar, and Tomás's wine cave (round 244)".

## Round 247: the Ohayo house, launched (Mel: "now that it's launched, the Ohayo Founder Desk looks more like Chord")
- **Feed:** the Village feeds routine (trig_01FNvkV73ExnoXTpVsTYT6Bv, 7:05am SGT) now counts Ohayo's real customers into `stats.ohayo.users` (label "customers": the lane's user garden, wins and milestones) and writes a new `ohayo-desk` doc from the Founder Desk's dash-data: `customers` {n, new7, new30, paying, cancelling, mrr, currency, free/solo/studio, latest [{plan, at}]}, `visits` {views7, starts7, days}, `hellos` {the old ohayo-hellos fields}, `reactions`, `feedback` (a count). Counts only, no names; Mel's own test account ("Melody", business "Test") is left out, and its share of MRR taken off. It no longer writes `ohayo-hellos`; feeds.js `ohayoDesk()` falls back to it until the first `ohayo-desk` lands.
- **The house:** like the Chord workshop. The reactions board became the **Customer wall** (station `customers`, art `custwall`: a pinned card per customer, paying ones in sunrise orange; panel `customersPanel`: customers, new this week, paying, money a month, plans, latest sign-ups, reactions pinned up, feedback count) and the hello chart became the **Numbers board** (station `numbers`, art `numboard`: the fortnight's site visits as bars; panel `numbersPanel`: visits, Start taps, conversion, then the hellos tiles and funnel). The sofa also takes customer and support quests.
- Test: "Luna and Ohayo on Makers' Lane".

## Round 248: tapping your boat in the boat towns (Mel: "I can't seem to click the boat easily to go home when I am in a boat town")
- Every boat town drew your boat with `pointer-events="none"`, so only the small hover ellipse (often well away from the boat: Saltwick's was 90px off) caught a tap. Each town's art file now has `boatHit(x, y)`, a transparent tap area over the drawn boat, inside the boat's `data-place` group (Saltwick, Portovenere, Puffin Isle, Bali, Formentera, Hokkaido; Jeju's ferry pier gets the same over the ferry). Saltwick's also covers the pontoon and label, and Portovenere's the label, since both boats sit at the screen's bottom edge by the chat and zoom buttons.
- The quest marker ("!", `#qmarkWrap`) that points to the way home sat over Portovenere's boat and swallowed taps (it has no action of its own); it now lets taps through (`pointer-events="none"`).
- Test: "Tapping your boat in the boat towns" (a phone, zoomed out; most of each boat must reach its place, which fails on the old build in all seven towns).

## Round 249: a clearer clue trail, Mum's foot bath, and letters written fresh
- **The trail** (Mel: "the story is not super clear... I don't know what to do after looking at the barrel racks"): the bricks' line now says Tomás carved the same initials at the old mill and to look round the mill tomorrow; the cellar nudge says "the mill?"; the bricks themselves point to the photograph by the mill door (or say tomorrow, on the day the bricks were found); the photograph, tapped too early, says come back tomorrow instead of nothing; and a new `millEnter` (secret.js, from core's setScene) has Maple lead Mel to the photograph (step 2) or the millstone (step 3) on a new day. The photograph's own clue now names the millstone by the press.
- **Mum's foot bath in Hokkaido** (Mel: "she is moving together with the bench... afterwards everything moves very slowly"): the bench (`.soakseat`) is hidden while she walks, like the water; and nothing animates inside the figure's wobble filter any more (legs and head hold a pose, the heart stays still; the steam and ripples, the only moving parts, now draw outside the filter, as does the onsen-egg pool). Test: "Mum's foot bath in Hokkaido: the bench stays put".
- **Letters written fresh** (Mel: "Jason's letters repeat themselves... write it instead of it being like a template. You know Jason's voice"; and the family's thank-you notes "need to be a bit more varied"): every pen pal's reply (contacts.js `writePenReplies`, `penPrompt`; `e.reply = {body, ps}`) and every family thank-you (core.js `writeThanks`, `FAM_WHO`; `t.text`) is written by Claude through the page's sample capability, in that person's voice, knowing the gift, Mel's own words and their last few letters (so nothing repeats). Jason's and Luca's voices are in pen-jl.js (`voice`); everyone else's comes from their intro and lines. Dashes are cleaned out; British spelling; joyful. Written within 30 seconds of posting (`writeLetters` on the 30-second tick); the template lines are the fallback if Claude can't be reached, and old letters keep theirs. Dev stub answers both prompts. Test in "The address book".

## Round 250: out of the wine cave, the X buttons, and the hidden doors (Mel's screenshot: "Cannot read properties of undefined (reading 'door')")
- **The crash:** `go()` only stepped out of one inner room, and the wine cave is a room inside a room (winecave, cellar, wine shop). Walking from the cave to anywhere outside sent Mel to the cellar and then looked up `VILLAGE.cellar.door`, which doesn't exist. `go()` now builds the target's chain of rooms (`tChain`), steps out room by room until Mel is on that chain, crosses outside if needed, then goes in room by room. Dev hook `window.__mapleGo(id, x, y)` for tests.
- **The X** (Mel: "some of the X to close don't work"): the panel's X (`closePanel`) and the panels' own Close buttons cleared different lists; the X missed the cottages (`coView`), the wine cave (`caveView`), the paperie (`ppView`), the gift shop pick (`gsPk`), the Bellbird van (`bvView`) and more. Close buttons now call `closePanel`, which clears them all. The crash card's X is finger-sized.
- **Hidden doors** (Mel: "the tap area for the door on the left very small, same for scoop shack"): the cellar's secret door and the Scoop Shack kitchen's shelf door keep their thin, secret look but have an invisible finger-sized tap area (winecave.js `hit`).
- Test: "Out of the wine cave, room by room".

## Round 251: wine and rum in the Scoop Shack (Mel: "Can wine be an ingredient in ice cream"; "Or maybe rum as an item in a shop somewhere in a town"; "build the ice cream. And the rum. Where do I get raisin")
- **Wine:** the cellar's wine wall has "A bottle for the ice cream" on every wine (vineyard.js `toKitchen`, `KITCHEN_WINE`): one bottle becomes a backpack ingredient (`wine_red` for red, Pinot and Tempranillo; `wine_rose`; `wine_white` for white and Chardonnay; `wine_sparkling`). The ids match the Cocoa Room's wine fillings, so they work as bonbon fillings too.
- **Rum:** "Sailors' dark rum" (18, sells back 10) at Tom's chandlery in Saltwick (data/saltwick.js `SW_GOODS.rum`); Saltwick is reachable by the ferry from the foreshore jetty as well as your own boat. As a gelato ingredient it's also a bonbon filling automatically (a rum truffle).
- **Raisins:** a new "raisin tray" in the drying loft (loft.js `LOFT.tray`): 2 bunches of your grapes, 2 days, 2 bags of raisins; needs Signor Bruno's raisin lesson, like the racks.
- **The flavours** (scoop.js): `INGR` has the four wines, rum and raisins. `CLASSIC` keeps the classics' proper names (Rum & Raisin, Red Wine & Chocolate, Sparkling Lemon, White Peach & Wine, Cherry & Red Wine). Anything with wine or rum (`ADULT`, `isAdult`) is a grown-up special: it sells for the special's extra, isn't giftable to Evan, and when Mel has one with Evan there, Sofia gives him a plain milk scoop instead.
- Test: "Wine and rum in the Scoop Shack (round 251)".

## Round 252: cherries out of season (Mel: "Where do I get cherries?"; the orchard's cherry tree only fruits in spring)
- **Dried cherries** all year at Ronda's mercado (towns.js `dried_cherry`, 5, sells back 2).
- **Hokkaido cherries** at Haruko's market hall, June to August only (hokkaido-goods.js `hk_cherry` with `months: [6, 7, 8]`; hokkaido.js `goods()` hides seasonal goods out of their months).
- Both are gelato ingredients (scoop.js `INGR`, word "Cherry") and so bonbon fillings too. `CLASSIC` names: any cherry with red wine is "Cherry & Red Wine"; any cherry with chocolate is "Black Forest". Test in "Wine and rum in the Scoop Shack".

## Round 253: windows glow at night, till 11pm (Mel: "I want the windows of buildings to have the same light, the glow of the light that we have in our home until 11pm")
- Window glass on outdoor buildings carries `class="wglow"` (tagged in 21 art files, mostly inside each file's window or house helper: scenes.js `house()` except home, buildings.js, hlane, bay, vineyard, field (Santa's grotto only when shut), hwoods, terrace, lavender, coast, bellbird-vines `shed`, tablelands, and every town-*.js). Kyoto's machiya have no glass to tag (lattice fronts), so Kyoto stays dark.
- core.js `nightLights()` (already copying lamp glows above the dusk wash) clones each `.wglow` pane from 7pm to 11pm, filled warm yellow at 70% (so bottles, chocolates and the odd cat behind shop glass still show) with a soft 18% halo; steady, not pulsing, since Portovenere and Cinque Terre have 60 to 90 panes. Home's own windows are unchanged (duskArt).
- Test: "Windows glow at night, till 11pm (round 253)".

## Round 254: the cottage fruit basket, and raspberries at the mill
- Mel: "I can't click the fruit basket. When I click, the dining table catalogue shows up": the bowl's drawing ignored taps and its little hover ellipse sat inside the table's area. cottages.js `fruitBowl()` now has a finger-sized transparent tap area (44 x 32) over the bowl, above the table.
- She had raspberries and the basket didn't take them: data/cottages.js `FRUIT` now takes raspberries, blackberries, bananas, Hokkaido cherries and melon, Formentera figs, hallabong and snake fruit too.
- Mel: "how come I can't use raspberries for the mill stuff too": millcraft.js `HERB.raspberry` now goes into soaps, lotions, balms and lip oils (it was soaps and lip oils only); not infused oils (Mel: "not raspberry, that's just odd"). Lemon already infuses oil.
- Tests in the cottage block ("inside Fig Tree").

## Round 255: lemons all year, and the bin
- **Lemons** (Mel: lemon-infused oil, with Ma Ma's lemon tree out of season): Signora Franca's lemon shop in Monterosso sells a "Bag of Monterosso lemons" (6) all year (towns.js `ct_lemons`); a town good with `gives: [id, n]` hands over that item instead (ronda.js `buyGood`), so it's three ordinary `lemon`s for oils, soaps, lotions, limoncino and gelato. Test in the Cinque Terre block.
- **The bin** (Mel: "throw away items in my backpack... into the bin that I can retrieve things from... 24 hours, then disappear"): game/bin.js (`throwAway`, `takeBack`, `purgeBin`, `binLeft`; `F.bin = [{id, n, at}]`). In the backpack, "Throw things away" turns on a mode where a tap bins one (every item, seeds too, shows a "throw one away" chip); "The bin (n)" lists what's in it with the time left and "Take it back". Anything a day old is purged whenever the backpack opens. Test: "The bin (round 255)".
- Out-of-season trees and flowers already fade at the season's turn, and a faded spot takes anything in season straight away (orchard.js `plant`), so no digging up is needed.

## Round 256: bonbon trays that "don't respond" (Mel: "when I click make another tray of bonbons, it doesn't respond")
- With Mel's own save, "Another tray" did work (0 to 12), but the new tray's card shows at the top of the panel while she was scrolled down at the list (the flash was easy to miss), and 37 of her 61 bonbons were greyed out for want of a filling, with nothing to say so.
- Now a made tray gets a speech line and the panel scrolls back to the top (core.js); a bonbon that can't be made says what it needs on its button ("Needs hazelnuts", "Needs fig and roses", "Needs milk chocolate"), on the list and on the main button (cocoa.js `shortBy`). Test: "Bonbon trays say what they need (round 256)".

## Round 257: wine bottles on the fillings shelf (Mel: "when I put a bottle of wine into the chocolate fillings shelf, it becomes one filling, whereas Open a bottle gives four")
- `stockPantry` in cocoa.js: a WINE_FILL bottle stocked from the backpack now adds `WINE_FILLS` (4) fillings per bottle, the same as opening a wine shop bottle at the shelf. `unstockPantry` already refuses wine, so a bottle can't be turned into 4 and taken back as 4.
- Test in "the Scoop Shack" block.

## Round 258: cottage guests wait for check-in (Mel: guests due today, nobody there yet; then "make them wait until after check-in")
- `porchGuests(F, day, hm)` in lets.js: with a time, a stay that starts today is left out before CHECKIN (3pm), so arriving guests aren't on the porch at 7:30 or in the woods at 10 before they've arrived. `letGuests(day, hm)`/`letSlot` in tours.js pass the time through; core.js's setter takes `(day, hm)`. Called without a time (tapping the cottage on the lane) it still lists the week's guests.
- `letGuests` also drops Mel's own guests from Elena's tourist pair for the other cottage (a guest could be drawn for both, and showed up as Bluebell's before Fig Tree's check-in).
- Test at the end of the cottages unit block.

## Round 259: content calendar from the Command Centre only, with Chico (Mel: "all the routines write to command center now... colour coded according to Ambidextrous, Chord or Chico")
- feeds.js: BRANDS gains `chico`; colours per Mel: Chord sage, Ambidextrous lavender (#C9B6E4), Chico pale blue (--sky) and DOCS `content-chico`; the brand filter's first chip says "All".
- Village feeds routine (trig_01FNvkV73ExnoXTpVsTYT6Bv) section 2 rewritten: reads only the Content Command Centre (RNDmVDv8eJagnZFUS7QTui), writes content-chord / content-ambidextrous / content-chico, no fallback to the old planner pages. The 23 Oct 7:05 run had failed on the usage limit; fired by hand after the change.

## Round 260: no shadow under the car (Mel's screenshot: "Car is floating. Remove the shadow")
- The "shadow" was the room spot's tap highlight (`.hov` ellipse, rx 62, a little below the spot), which stays visible after a tap on a phone. scenes.js room-spot loop leaves it out for `carbay`, so the car sits on its wheels. Test in "big goals".

## Round 261: the lower vineyard (Mel: "There's not enough vines for the variety we have... I need another 6", option 2, and "I want the game to become a 4 by 4 screen eventually")
- The outdoor screens already form a 4 by 4 grid with an empty bottom row. Rows, top to bottom, west to east: bay, hfarm, hlane, hwoods / shore, field, village, lane / flowers, orchard, base, vineyard / Lighthouse Point, the Stables, Honeybrook Green, the lower vineyard. `SOUTH` in world.js lists the new bottom-row screens (core.js uses it for Evan, bounds and walking to places).
- `lowervine` (art/lowervine.js): south of the vineyard, path down from a vine arch at the vineyard's bottom-right (`toLowerV`, `toVineD`). Four more trellis rows (rows 3 to 6 of F.vine.rows; `ROWS = 7` in vineyard.js, old saves are padded), the stream down the left, the old stone press (`vpress`) and the valley bench (`vbench`) above a misty valley along the bottom edge.
- art/vineyard.js: `rowY`, `vineScene`, `LOW_ROWS`, `UPPER`; `rowArt` exported. The vineyard shows rows 0 to 2; the lower vineyard rows 3 to 6. The stall's trellis fills the first bare row, so the 4th trellis goes down the hill ("A new trellis row on the lower vineyard..."). Marco and Ines's picking and watering already cover every row.
- Tests: "The lower vineyard (round 261)".

## Rounds 262 to 265: the rest of the bottom row (Mel: "lighthouse point and the stables and the village green and the lower vineyard", the coast as "just a strip", "change some of the villagers' schedules")
- Art by helper agents, wiring by hand: art/green.js (`greenArt`), art/stables.js (`stablesArt`), art/lighthouse.js (`lighthouseArt(night)`, lamp lit 7pm to 6am). `SOUTH` = lighthouse, stables, green, lowervine.
- Paths (world.js BRIDGES/ARRIVE): base `toGreenB` (bottom, left of the firepit) <-> green `toBaseG`; green `toVineG` <-> lowervine `toGreenV` (a footbridge over its stream); green `toStablesG` <-> stables `toGreenS`; orchard `toStablesO` <-> stables `toOrchardS`; stables `toLightS` <-> lighthouse `toStablesL`; flowers `toLightF` <-> lighthouse `toFlowersL`.
- The flower farm gets a strip of sand and sea down its west edge (orchard.js `coast`), joining the foreshore to Lighthouse Point; its bench moved to the east side.
- game/south.js, all calm and none of it a money-maker:
  - Green: feed the ducks (1 coin, once a day, not at night); the brass band on Sundays 2 to 4; cricket on Saturdays 2 to 5; the allotment swap crate (one free vegetable a day).
  - Stables: Biscuit (chestnut, loves apples) and Pebble (dapple grey, loves carrots); a treat and a brush each a day build trust (max 10); at 3 trust Pebble gives Evan a ride round the ring (15 coins, once a day, Evan must be with Mel). Paddock panel (`woodsView = "paddock"`, `data-pony`).
  - Lighthouse: climb it (the view by day, the lamp room at night); rock pools at low tide (6 to 11am, 5 to 8pm); fish and chips (9 coins); the beach huts are scenery for now.
  - `southSlot` (npcs.js, just before each villager's routine): six villagers at the Sunday band, six at Saturday cricket, Gong Gong at his allotment Tue/Thu mornings, Mei on Saturdays, Lila at the stables weekday mornings, Ines and Marco on the lower vines in the afternoon, walkers at the lighthouse at weekends and most evenings.
- core.js: `SOUTH_SPOTS` and `southSpot`; scene names; places for walking to by name.
- Tests: "The green, the Stables and Lighthouse Point (rounds 262 to 264)".

## Round 266: the sea along the bottom row, and the home river in the vineyard (Mel: "that little water that's flowing east in the lighthouse screen... carry over on the stables and village green and lower vineyard too", "make sure the river in the home screen also shows a little in the vineyard")
- art/southshore.js `southShore()`: the same strip of sand (from y 554) and sea (from y 592 at both edges) along the bottom of the Stables, the green and the lower vineyard, meeting Lighthouse Point's bottom edge. Walk obstacles [0, 596, 520, 640] on those three.
- The lower vineyard's misty valley is now the sea; its stream runs across the sand into it; the "valley bench" is the "sea bench" (walking to "valley bench" still works).
- The Stables' paddock sits 26 higher (door [214,394], obstacle [230,354,500,574]) so its fence stays on the sand; gate labels drawn after it. The green's bottom trees moved up off the beach.
- The vineyard: the wide river from home shows at the top left (x 0 to 34, y 44 to 98), meeting the stream down its left edge.

## Round 267: bike hire and a paddleboard jetty on the bottom row (Mel: "one or some of the new screens need the bike hire. And a paddleboard jetty too at the lighthouse screen")
- transport.js `transportArt`: bike racks `bikesgreen` (green, by the pond path) and `bikeslight` (Lighthouse Point, mid-screen); same bike panel as the others.
- `supJetty()` at Lighthouse Point (`lsup`): a jetty out into the bottom sea and a board rack. Its jetty panel (goals.js `jettyPanel("lighthouse")`) paddles to the foreshore or home; the foreshore's panel gains "Paddle to Lighthouse Point". `JETTY.lighthouse`, and `paddleTo` lines for the coast.

## Round 268: the river fork in the vineyard (Mel: "The overlap between the wide river and the little stream is weird. That's not how nature would work")
- art/vineyard.js: the separate river blob is gone. One shape at the top left: the stream from Makers' Lane widens into the river, which leaves by the west edge (y 44 to 98, meeting home's river), and a narrower branch carries on down the left side. Continuous banks, no overlap, and long gentle curves where it widens and narrows (Mel: "not at right angles but more of natural curves").

## Round 269: the lighthouse glow (Mel: "Add the lighthouse glow")
- art/lighthouse.js: at night (7pm to 6am) the lamp, a soft double halo and the two beams are one `nglow` group, which core.js `nightLights` copies above the evening darkening, so it shines instead of going dim. The fish and chip hatch's window is `wglow` (lit 7 to 11pm, like the other windows).

## Round 270: a pony of your own, Bram the lighthouse keeper, mackerel off the rocks (Mel: "Yes to pony, lighthouse keeper villager and mackerel fishing off the rocks")
- south.js `MY_PONY` (1,200 coins, keep included), `buyPony`, `ponyIds`, `stablePanel`: tap the stable block (7am to 7pm) to buy a bay and white pony and name her; she joins Biscuit and Pebble in the paddock (stables.js `stablesArt(mine)` draws her), same treat and brush, likes apples. `data-ponybuy`, `#ponyName`.
- npcs.js `bram`: the keeper. Walks the point by day, lunch on the bench, by his door in the evening, fishes off the rocks on Sunday evenings. `TALES` / `keeperTale`: climb the lighthouse while he's there and he tells one tale a day, in turn.
- fishing.js spot `rocks` (Lighthouse Point, `fishrocks`, art "Mackerel rocks"): mackerel and sardines as at the sea, plus pollack (any time) and sea bass (dusk), both new.
- Tests in the bottom-row block.

## Round 271: the car boot sale and the lamp lighting (Mel: "Car boot sale and lamp lighting")
- Car boot sale: Sundays 8 to 12 on the green (south.js `BOOT`, `bootNow`, `bootFinds`, `buyFind`, `bootPanel`; art/southshore.js `carBootArt`, two cars and a trestle, place `gboot`, panel `woodsView = "boot"`, `data-boot`). Four curios a week from 12 (data/carboot.js `CARBOOT`, keepsakes 5 to 18 coins, their own file so icons.js can read them without a module cycle), each bought once. Five villagers browse.
- Lamp lighting: Mondays 6:30 to 7:30pm at Lighthouse Point (`LAMP`, `lampNow`, `lampLighting`): seven villagers gather (`eventSlotSouth`, checked first in `southSlot`); tap the lighthouse to watch Bram light it (before 7, waiting; after, the beam and a cheer).
- Tests in the bottom-row block.

## Rounds 272 to 275: the bottom row in the villagers' stories (Mel: "how can these new screens tie in more closely with the villagers' stories and overall arc", chose 1, 2, 3 and 5)
- New chapters are appended in data/stories.js (`STORIES.x.push`), plus Bram's own three. New gates in game/stories.js: `lowertrellis`, `pebble5`, `flask`, `tin`/`seal`/`railkey`/`notebook` (F.south.finds). New rewards: `priory`, `seacave`, `ponypoem`. Story keepsakes in data/stall-goods.js (`s_ponypoem`, `s_flask`, `s_tin`, `s_seal`, `s_railkey`, `s_notebook`, `s_priorybottle`).
- 1, the priory vine: Marco ch6 (needs the cave, hazel:3, a trellis on the lower vineyard) finds the monks' root behind the old press: three cuttings of a new grape, Priory Red (`STYLES.priory`, 13h, 30 coins a bottle; wired through grapeKinds, names, colours, icons, the kitchen, gelato, fillings, mulled wine, loft, the cave's labels). Hazel ch6 names it: Vinum Prioris.
- 2, the flask and the sea cave: once the cave's found and Bram's told his second chapter, the rock pools at low tide give the priory flask (south.js `rockPools`). Hazel ch7 (flask) says the passage went on to the sea; Ines ch7 reads Tomás's notes about a sea door; Bram ch3 gives directions (flag `seacave`). Then the rock pools at low tide open the sea cave (`seaCavePanel`, `woodsView = "seacave"`, `data-sea`): the carving, the old steps up, and the niche with the last priory bottle (once).
- 3, Pebble and Juniper: Theo ch6 needs Pebble's trust at 5: Juniper's poem "The Grey Pony" (keepsake). Juniper ch6: Pebble was her pony as a girl.
- 5, story finds at the car boot sale (`STORY_FINDS`, `storyFind`): one at a time, once each, on the table until bought, when that villager has told enough: Celeste's Marchand & Fille tin (celeste:2), Hazel's priory seal (hazel:7), Tomás's railway key for Ines (ines:7), Juniper's childhood notebook (juniper:6). Each opens a bonus chapter (Celeste, Hazel ch8, Ines ch8, Juniper ch7).
- Tests: "The bottom row in the stories (rounds 272 to 275)".

## Rounds 276 and 277: Mel's fixes to the bottom row, and the allotments screen
- Paddleboard jetty moved to the west beach, beside the beach huts, out into the west sea (transport.js `supJetty`, `lsup` door [118,236], `JETTY.lighthouse`, paddle start in the west sea).
- Ducks (Mel: "what do they eat?"): peas or sweetcorn from the backpack, free; otherwise a coin's scoop. Bread's bad for them (the line says so).
- Dot's fish and chip hatch opens a menu (south.js `CHIP_MENU`, `eatChips`, `chipsPanel`, `woodsView = "chips"`, `data-chips`) and buys fish for the fryer (`sellCatch`, `data-chipsell`): fish 3, the others at their usual `sell`, up to six a day.
- The lighthouse sits 36 higher (door [140,488]); the "Mackerel rocks" label moved below the post. The old press on the lower vineyard sits 120 higher, clear of the footbridge (door [110,258]); a tree moved.
- The allotments (art/allotment.js, scene `allotment`): through the gate on the green. Six neighbours' plots (Gong Gong, Mei, Theo, Juniper, Bo, Felix; `PLOTS`, `PLOT_LINES`, `data-aspot`; a line from them if they're there, a description if not), the potting shed, a bench, and the swap crate. Gong Gong (Tue/Thu mornings) and Mei (Saturdays) garden in here now. The gate (`data-exit="green"`) goes back to the green.

## Round 278: the river mouth on the lower vineyard, and beachcombing (Mel: "the same as how we did it for the bay, where it widens and enters the sea. Also random seashells, clams and mussels along the beach that I can pick")
- art/lowervine.js `mouth`: the stream crosses the sand and fans out into a little river mouth into the sea (white dashed bank, like the foreshore's); a tree moved off it.
- Beachcombing (south.js `BEACH_SPOTS`, `beachFinds`, `pickBeach`; art/southshore.js `beachArt`; `data-shell`): two finds a day on each bottom-row beach, in spots that change daily; seashells (keepsakes), the odd spiral conch (rare keepsake), clams and mussels (Dot buys them, added to `CHIP_BUYS`). Items in data/carboot.js `BEACH`. Picked ones are gone till tomorrow.
- Fix (Mel: "I thought there were clams as part of the dish"): beach clams and mussels are the kitchen's own `clams` (clams with garlic and lemon, 4) and `mussels` (stuffed mussels, 2), not new items; a clam find gives two. The kitchen's "where to get it" hints now mention the beach. Dot still buys both.

## Round 279: the river mouth blends into the sea; ice cream off Hana's shelf
- Mel: "The colour of the stream changes too abruptly into the sea". art/lowervine.js `mouth` is filled with a gradient (`lvMouth`, userSpaceOnUse) from `--water` to `--sea`, and the fan runs on under the surf line, so the two waters merge. Screenshot: screens-bottom-row/lowervine-mouth.png.
- Mel: "remove the ice cream from Hana's market now that we have our scoop shack". `icecream` in data/items.js lost its `tab`, so no shop lists it; the item stays so a scoop already in the backpack can still be given to Evan. The family gifts test buys and gives a storybook instead, and checks that ice cream is off the shelf.

## Round 280: the river mouth grows out of the stream (Mel: "What's with this part? It doesn't look smooth")
- The flat-topped fan met the narrow stream in a step, and the stream's banks showed through it. Now the stream is clipped at y 480 (`lvStream`) and the fan starts at the stream's own banks (x 11 and 26, y 474), flaring west to the edge and east down a long curve, with the stream's thin bank lines carried on round it; the white surf dashes start only where it meets the sand. Gradient fully opaque.

## Round 281: the lower vineyard's gate out from under the tracker (Mel: "Gate covered by tracker")
- The path up to the vineyard sat in the top right corner, under the tracker column. It moves 66 in (`translate(-66 0)`, door [430,30], arrive [430,80]) and the path curves up to it. The vineyard's own bottom gate stays where it is: nothing covers it there, and moving it put it on the seesaw.

## Round 282: the lower vineyard is Bram's, and you buy it from him (Mel: "Make it such that the lower vineyard is actually Bram's and he's been looking to sell. So I buy from him")
- vineyard.js: `LOWER` (2,500 coins), `lowerOwned`, `buyLower`, `lowerSalePanel` (Bram's note pinned under the sign: his father planted the rows; he's up the light all night and they've gone to grass). `F.vine.lower` is the day bought; `vineState` sets it to "before" on any save that already has a trellis down there, else false.
- Until bought: the stall's trellis only fills the three top rows ("the rows down the hill are Bram's"), the trellis button reads owned once those are full, and tapping a lower row says it's Bram's. Buying gives row 4 his father's old trellis free.
- art/lowervine.js: a FOR SALE board ("ask Bram") by the path (`vsale`, world.js, a SOUTH_SPOTS spot opening `woodsView = "lvsale"`); gone once it's yours. `data-lvbuy` in core.js.
- south.js `southSlot(id, day, t, F)`: Marco and Ines only work the lower rows once they're yours (npcs.js passes `api.F()`).
- Screens: screens-bottom-row/sale-sign.png, sale-note.png.

## Round 283: riding your pony, and Bram's cottage (Mel: "Riding pony, Bram's cottage", then "Ok")
- Riding (south.js `TACK` 150, `buyTack`, `saddleUp`, `unsaddle`, `riding`, `canter`, `tackPanel`; state `s.tack`, `s.hack` = {until, day, beach}. Note `s.ride` is Evan's sand-ring ride day, so Mel's ride is `hack`). Once you own a pony the tack room (`stack`, now a SOUTH_SPOTS spot, `woodsView = "tack"`) sells her tack, then "Saddle up" gives an hour's ride, once a day, 7am to 7pm (cut short at 7), once she's at `RIDE_TRUST` hearts. goals.js `ride()` returns "pony" while `hack.until > now()` (speed 1.4), everywhere at home outdoors; core.js toggles `#mel.riding` (pony drawn under her, `.ridePony`) and carries Evan up in front (`.ponyEvan`) while moving, like the bike. On a bottom-row beach screen, once a day, a canter line (low tide) or a walk in the shallows (high), +1 heart. "Bring her home" ends it early.
- Bram's cottage (art/bramcot.js `bramCottageOut` on Lighthouse Point at x 272-340, y 364-434, place `lbram`; `bramCottageArt(home)` the room, scene `bramcot`, `data-bspot`, exit back to the point). Open 7am to 10pm. south.js `bramSpot`: tea with Bram once a day when he's in (his routine now has a cup at home 15:00 to 16:30, in his armchair), mentioning the lower rows once you've bought them and a biscuit for Evan; `LOGBOOK`, a page of his father's keeper's log a day (the vines below the press, the cross and vine in the rock, the priory boat); the ship in a bottle, the round window, the fire (lit when he's in).
- Tests: block "Riding your pony and Bram's cottage (round 283)". Screens: screens-bottom-row/lh-cottage.png, bram-inside.png, ride-move.png.

## Round 284: weddings really buy sparkling by the case (Mel: "it says they buy sparkling by the case, does that really happen? I've been keeping a bunch of cases of sparkling in the cellar")
- Before, wedding guests only bought bottle by bottle off the shop shelves (sparkling six times as likely), so held cellar stock never sold. Now occasions.js `weddingCases(day)` gives each couple an order of two to four cases; the bookings book note says "N cases of sparkling ordered from your cellar". vineyard.js `sellTick`: once the wedding's on (`v.wedCases` = the day), that many bottles (6 a case) come straight out of the cellar's sparkling lots, kept-back ones included but not anything on the riddling rack, paid at the shelf price (`bottlePrice`, shared with `stock`); short of the order, they take what there is, and the guests still buy off the shelves as before. The day's report says how many were the couple's cases (`today.cases`).
- Tests: in "The terrace's week" block.

## Round 285: Bram's cottage moves above the beach huts (Mel: "Why isn't Bram's cottage above the beach huts instead")
- art/bramcot.js `bramCottageOut` is wrapped in `translate(130 -290)`, label above the roof; world.js `lbram` door [436,156]; paths.js obstacle [398,72,476,144]; leaving the cottage puts you at [436,158]. PORT-BOTTOM-ROW.md now also covers the wedding cases (round 284).

## Round 286: paddle home to Lighthouse Point; boarding on the water; fish and chips to take away (Mel)
- goals.js `jettyPanel("base")`: the home jetty now has "Paddle to Lighthouse Point" too.
- core.js `paddleTo`: from Lighthouse Point you board at [36,264] (Evan [18,290]), out on the water below the west-beach jetty, not on its planks.
- Dot's takeaway: south.js `TAKEAWAY` (9), `takeaway(F)` adds `chips_out` to the bag; a "To take away" row in `chipsPanel` (`data-chipsout`). items.js `chips_out`: a gift for any of the family (to "family", no shop tab), with a line for each; icon in icons.js.
- Tests: in the round 283 block.

## Round 287: seagulls at Lighthouse Point, and the river taxi stops at its jetty (Mel)
- art/lighthouse.js `gulls`: herring gulls perched on the jetty end, a beach hut roof, the lighthouse rocks and Dot's roof, and three gliding slowly over the point by day (`.gullfly`, 16s, off for reduced motion, none at night). The one on Dot's roof is a spot (`lgull`, world.js; south.js `gullLine`, which notices a takeaway in your bag).
- transport.js `STOPS.taxilight` (Lighthouse Point, stepping off at the west-beach jetty); no separate stop sign: the jetty panel (goals.js) has "Take the river taxi", like home's. The taxi tests now count five stops.

## Round 288: messages in bottles; the perched gulls move (Mel: "can I occasionally get messages floating in a glass bottle in the sea? ... All have dates. Will the seagulls move?")
- data/bottles.js `BOTTLES`: 30 dated messages (poems, kind words, letters from strangers, 1947 to 2024), plus `BOTTLE_AFTER` for Mel's thought after one. south.js `bottleToday` (about one day in three, on one of the four bottom-row beaches, evenly spread), `pickBottle` (the next unread one, never repeated; `F.south.bottles.found` [{i, at}]), `bottlePanel` (the note on paper, `.bottlenote`), `bottleMail` (found ones in the mailbox, marked read when found so Penny doesn't announce them). art/southshore.js `bottleArt`: a green glass bottle with a rolled note, bobbing in the shallows (`.bottlebob`), shown 6am to 8pm; core.js `bottleNow`, `data-bottle`, `woodsView = "bottle"`.
- Gulls: the perched ones now tilt their heads every few seconds, staggered (`.gullperch`); the flying ones already glided. Both off for reduced motion.
- Tests: in the round 283 block. Screen: screens-bottom-row/bottle-note.png.

## Round 289: gulls flap off and come back (Mel: "Will gulls occasionally flap and fly off")
- art/lighthouse.js `perched(x, y, flip, d, fly)`: with `fly = [seconds, delay]` the gull is wrapped in `.gulloff` and gets spread wings (`.gwup`, flapping `.gwflap`) that swap with the folded wing (`.gwdown`) on the same timing: about three-quarters of the way through each cycle it hops, flaps up and away over the sea, fades, and glides back to land. The jetty gull every 52s and the hut-roof gull every 67s; the rocks and Dot's roof gulls stay put. Off for reduced motion (folded wings, no flight).

## Round 290: gulls all along the foreshore and the beaches (Mel: "can we then have gulls all along the foreshore and beach")
- New art/gulls.js: `perched` and `flying` moved out of lighthouse.js (which imports them), plus `coastGulls(scene, night)` for the foreshore (on the Jeju jetty, the sand by the dolphin bench and the boat mooring, and up by the bay; three gliding over the sea) and the Stables, green and lower vineyard beaches (two on the sand each, one of them taking off now and then; one or two gliding low over the water). Gliders rest at night (7pm to 6am). core.js appends it after `transportArt`.
- Bram's For Sale sign on the lower vineyard nudged down-left (translate(-40 24), door [290,174]), clear of the gate label and quest marker.

## Round 291: the priory ruins; the lower vineyard only after the mill (Mel: "Yes build the ruins, and gate it after the mill. Can I just have sage and lavender for the herbs though, the rest I can get at home")
- vineyard.js `buyLower`: Bram won't sell until `F.goals.mill` (`LOWER.notYet`); his note gets an added line and the button stays disabled till then. Saves that already own it are unaffected.
- The priory ruins behind the old press on the lower vineyard (art/lowervine.js `lowerVineArt(v, ruin)`; place `vruins`, a SOUTH_SPOTS spot, `woodsView = "ruins"`; paths obstacle [40,30,212,130]; one tree moved to make room). Only usable once the lower vineyard is yours. south.js `RUIN_STEPS` (clear the brambles 40, rebuild the wall 250, hang a gate 120, plant sage and lavender 60; one a day), `ruinState` (F.south.ruins {step, day, picked}), `ruinStep`, `pickHerbs` (3 sage and 2 lavender a day once restored), `ruinSit` (the low sun through the arch 5 to 8pm), `ruinsPanel`; `data-ruin` in core.js. Art by stage: brambles, tumbled stones, the dry-stone wall, the oak gate, rows of sage and lavender; the arch with the cross and vine carved in it throughout.
- New item `sage` (items.js, with the greenhouse herbs), a mill herb for oils and soaps (millcraft.js HERB, ADD_NOTE), icon. Lavender is Ma Ma's `bq_lavender`.
- Tests: the mill gate in the round 261 block; the ruins in the round 283 block. Screens: screens-bottom-row/ruins-0.png, ruins-4.png.

## Round 292: the mill gates the ruins, not the land (Mel: "I thought you can get the vineyard without the mill")
- Round 291 misread "gate it after the mill": it meant the ruins. `buyLower` and Bram's note are back as they were (no mill needed). south.js `millGoing`, `RUIN_WAIT`: the ruins' steps wait for `F.goals.mill`, and the panel says so instead of showing the step button.

## Round 293: Mel's morning book digests in the library (Mel: "They come every morning as my skill but I don't get to read it. I want to be able to go to the library to read my digests")
- Her book-digest skill files each digest in the Book Digests database in Notion (data source 21f2e1e3-6461-48c3-a2fb-1c3cab6dc9af); the game's library only showed the `library` doc, which the skill never writes. New game/bookdigests.js: `loadMyDigests` (two notion-search queries over that data source, merged, newest edited first, 10-minute cache), `parseDigest` (properties Book/Author/Category/Type/Date; the five H3 insights; "Your one move today"; the "## Highlights" list), `openMyDigest` (notion-fetch). Errors in plain words (not reachable / reconnect / switched off).
- Juniper's shelf (core.js `shelfOpen`): "Your morning digests" at the top, today's marked, no hourly ration, each opening in the notebook (`openDigest`, meta "your morning digest, from Notion", "Your one move", "Open in Notion"). Juniper's own picks follow, still rationed.
- dev/claude-stub.js: with ?notion=1, Book Digests search and fetch answers. Test block "Morning digests in the library (round 293)". Uses the page's existing Notion capability (notion-search, notion-fetch); no new capability.

## Round 296: the Bakehouse shelved; Dot's hatch opens (Mel: "Actually just remove the bakehouse, I don't want it yet"; "Can the hatch be open with someone inside when the fish and chip shop is open")
- Rounds 294 and 295 reverted (commits 6df85a1, 7293241, 3f5ae67 stay in history to bring back later). core.js `migrate()` gives the 1,200 coins (and anything in the honesty tin) back if she'd bought it in v232, and clears `bk_*` bakes and butter from the backpack.
- Dot's hours: south.js `CHIP_HOURS` 11:30 to 20:30, `chipsOpen(hm)`; `chipsPanel(F, day, hm)` shows the shutter note when closed (no hm: always open, for the unit tests). art/lighthouse.js `lighthouseArt(night, chipsOpen)`: open, the shutter rolled up, the warm inside, Dot in her blue-striped apron (round 296b, Mel: "Why does the lady inside look like a man": curls framing her face, a pink hairband, rosy cheeks, a pink smile and pearl earrings, and only a thin outline, as the thick one read as a beard), a fryer basket and a cone of chips on the ledge (`hatchOpen`); shut, a slatted roller shutter with a note. Screens: screens-bottom-row/chips-12.png, chips-21.png.

## Round 297: inside the lighthouse, three floors (Mel: "Need three interior screens for lighthouse ... please suggest"; then "Treats only, just be nice to fill, skip the radio")
- Scenes `lhtower1` (The lighthouse: ground floor), `lhtower2` (The watch room), `lhtower3` (The lamp room); art/lhtower.js `towerArt(floor, {night, curios, bottles, logDays, bram})`: round rooms from above, whitewashed wall ring with deep windows (all glass in the lamp room), a spiral stair of wedge steps round a newel (`stair`, up light / down dark). Spots are `data-lhspot`; core.js `towerSpot` with walk-to points `TOWER_AT`; paths.js walls for each. Tapping the lighthouse on the point (`llight`) now goes in (the old climb line moved to the gallery, `SO.climb`, keeping its first-climb xp).
- game/lhtower.js (state F.tower): ground floor: the wreck case (12 `CURIOS`, item `cu_<id>`, kind "curio": `poolFind` at the rock pools at low tide, about one day in three, once each; `placeCurio`; the case also shows how many bottles she's found), the visitor book (`signBook`, once a day, a line from `VISITORS`), the tide board, oilskins (rainy-day line), the fog bell. Watch room: the telescope (`lookOut`, 14 `SIGHTS` by time, rain and weekday, the whale rare; the spotting list panel via the chart), the weather log (`writeLog`, once a day, seven running = Bram's parkin `lh_parkin`), Bram's armchair (his tales, `SO.keeperTale`; Bram sits up here 16:30 to 17:30, npcs.js). Lamp room: polish the lens (`polishLens`, once a day by day, every third time parkin or a mackerel, never coins), the beam turning after dark (`.lhspin`, npcs.css, 10 s, off for reduced motion), Monday lamp-lighting from up here (`SO.lampLighting`), the gallery (`galleryView`: night, rain, car boot, cricket, band, Evan). Panels `woodsView` "twcase"/"twlist" (`towerPanel`). No radio, no completion rewards.
- Tests: block "Inside the lighthouse (round 297)". Screens: screens-bottom-row/lhtower1-14.png, lhtower2-14.png, lhtower3-21.png, lh-case.png.
- Round 297b, the dolphin cruise (Mel: "Should be no restriction on time of setting off. That's the whole point of having my own boat isn't it?" and "Some dolphin animations are jumping onto the beach"): core.js `startCruise` sets off at any hour (after dark it's a moonlit cruise, Evan in pyjamas under a blanket, dolphins glowing green in the water). art/shore.js: the two dolphins alongside the cruising boat were on its beach side, leaping towards the sand (and the boat drifts 34 right as it sails); now one ahead and one behind on the seaward side (24,470 and 64,542 flipped). Sailing to towns in her own boat still sets off 8am to 2pm and is home by 7 (trips.js BOAT_OUT/BOAT_HOME); asked Mel whether to lift that too.
- Round 297c (Mel: "Yes lift it, leave any time"): her own boat to towns has no hours. trips.js `canLeave(..., "boat")` is always true (`BOAT_OUT` gone), `BOAT_HOME` is midnight (party slots run all evening), and the call back aboard is `timeToGo`: by her own boat only between 1:45 and 2am, just before the game day turns over (`BOAT_LATE`); trains and ferries keep their last-departure times. The sail panel, the arrival line and the six boat towns' boat lines say "whenever you're ready".

## Round 298: the wine shop's window and the green's lamps (Mel: "Why is the window overlapping the door"; "The lampposts in the village green aren't lit")
- art/vineyard.js `shopArt`: the left pane ran to x 378 over the door's edge (376), and at night core.js draws each "wglow" pane's lit copy with a 7px halo on top of everything, so the glow lay over the door. Panes are now 330 to 368 and 412 to 448 (awnings to match), so the halos stop short of the door; at most six bottles in the window.
- art/green.js `lamp`: the two lamp posts carry `lampGlow` (and `lampDefs` in `greenArt`), so core.js lights them after dark like the village's street lamps. Screens: screens-bottom-row/night-green.png, night-vineyard.png.

## Round 299: seashells, one at a time, and the chocolate steps (Mel: "Seashells need to sell for 1 coin each and be giftable also"; "Need to be able to put in items from backpack to larder and other places one by one, not just all at once"; "Can I have a clearer flow for the chocolate making? ... everything hinges on the roasting of the beans so it's the bottleneck")
- data/carboot.js `BEACH`: the seashell sells for 1 at Hana's (the rarer conch for 2), and both are keepsakes with `to: "family"` and a `say`, so the backpack offers them to give (core.js bag label "give to the family").
- One at a time: the larder (kitchen.js: a card brings in one, "All N" under it; `sendToKitchen(F, id, n)`), the wine shop's fruit crate (vineyard.js `stockFruit(F, id, n)`), the mill's basket (`basket:<id>:<n>`) and the mulled-wine spice rack (`rack:<id>:<n>`). The fillings shelf, gelato fridge, storage, gift shop and Christmas stall already had "Add 1" and "All".
- The Cocoa Room: the roaster takes up to `ROAST_MAX` 4 sacks at once (`startRoast(F, n)` returns how many; `c.roast.n`; Mateo roasts a batch too), still ten minutes. Every kitchen station shows the five steps (`STEPS`, `flow`: Beans, Roast, Grind, Temper, Mould, each with what it holds), the next one highlighted with a "Next:" line and a "Go there" button (`nextStep(c)`; core.js `data-cc="go"`).
- Tests: block "Seashells, one at a time, and the chocolate steps (round 299)", plus changed checks in "the Cocoa Room", "Ma Ma's orchard" (the fruit crate) and "flowers, eggs and Ma Ma's tomato and egg" (the larder). Screens: screens-bottom-row/cc-flow.png, larder-one.png.
- Round 299b (Mel: "the current text 'beans roasted' etc is one block of text so it'll be better if it's like clearly illustrated stages and how many are in each stage"): cocoa.js `flow` draws the five steps as a row of little pictures (`PIC`: a bean sack, the roaster with steam while roasting, the grinder filled with the chocolate's colour, the marble slab with a pot poured out, a bar mould), each with its count (sacks; roasting and minutes left, or roasted; grinding and time left, or pot ready; pot to temper; pieces to mould with a by-flavour breakdown), the next one lit, and the bonbon shelf and bar wall written out by flavour underneath (`.ccpipe`, `.ccstep`, `.cckinds`, `.ccres` in game-ui.css). The old line of counts is gone.

## Round 300: the lit windows on moved buildings (Mel: "there's a bug with the positioning of the light for chord cottage")
- core.js night windows (`.wglow`): each pane's lit copy is drawn into `.nightcopy` with `mtx(w)`, but the `stroke` and `transform` lines had slipped onto the end of a comment, so the solid pane copies drew at their untransformed local coordinates while the halos (which carry `mtx`) sat right. Any building drawn inside a translated group (Chord at translate(60 0), Chico, and others in the towns) had warm squares floating beside its windows. The two statements are code again. Screen: screens-bottom-row/chord-night.png.

## Round 301: the paperie's steps drawn (Mel: "the paperie ... all the process of like soaking, drying, whatever it is not very clear either. Do you think we could make it a bit like the beans?")
- game/paperie.js: the old text strip (`STEPS`, `stepNow`, `.ppstrip`/`.ppstep`) and the single batch picture under it are replaced by `strip(F, t, here)`: six stages drawn in a row, the same cards as the Cocoa Room's (`.ccpipe.six`, `.ccstep`, `.ccpic`; an idle stage's picture fades): Scraps (bundles), Soak (soaking and minutes left, or soft), Pulp (the colour and any add-in), Press (wet sheets, pressing and minutes left, or pressed), Dry (sheets on the line, how many dry), Shelves (sheets on the shelves), using the batch icons that change at each step. `nextPaper(F, t)` lights the next stage, with a "Next:" line and a "Go there" button (`data-pp="go"`); tapping a card goes to that station. `batchIcon` stays (tests, art).
- Tests: "The paperie in Montrose (round 183)" now checks the six stages and that Soak is lit after tearing scraps. Screen: screens-bottom-row/pp-flow.png.

## Round 302: more trivia (Mel: "Can I have more variety of trivia questions? Right now how many are there")
- There were 50 (five rounds of ten, four picked from each a night). The bank now lives in `src/data/trivia.js` (`QUIZ_ROUNDS`): eleven rounds of twenty, 220 questions: General knowledge, Food and wine, Around the world, Animals, Music, Books and films, Science and nature, Sport and games, Words and language, Gardens and flowers, and Honeybrook (always last; ten new questions from the bottom row and the shops). occasions.js `nightRounds(day)` picks four of the ten by the date, then Honeybrook; four questions from each. The date hash goes through `mix` first (the shared string hash barely changed between dates, so neighbouring weeks were getting the same rounds); over a year of Wednesdays 217 of the 220 come up, and the right answer sits first, second or third about equally.
- Test: in "The terrace's week" block.

## Round 303: happenings, part one (Mel: "I need more random events and setbacks in the game. Now have bought everything and am bored ... I don't want [fast seasons]"; she picked "Storm night, the wine, food critic, coach party, big orders with deadlines, upkeep")
- New `src/game/happen.js` (state `F.hap`). `hapDaily(F, day, own, {stormy, away, harvest, birds, rnd})` rolls once a morning (never on the first morning or while on a trip); each happening writes a note to the mailbox (`hapMail`, from the postie, merged into core's mail list; the mail cache key counts them). core's `hapNow()` runs every 15 seconds from the tick: it builds `own` (scoop, cocoa, wine, boat, awning), `stormy` from last night's weather (`stormyOn(prev, h*60)` at 3, 9, 15, 21), then `judge()` for the critic, and flashes.
- **Storm night** (60% after a stormy night): breaks one of the boat's rail (60 coins; no boat trips or cruises until mended), a vineyard trellis (40; that row can't be picked, `row.down`), the Scoop Shack awning (30; the deck sells at ×0.85), or the bandstand bunting (10). `REPAIR`, `repairAt`, `broken`, `mend`. core's `hapMarks()` puts a tappable "Storm damage: mend" tape label (`data-mend`) on the scene; Mel walks over and pays.
- **The wine** (vineyard.js): every twelfth bottling (the 8th, 20th, ...) the barrel has turned to vinegar: six bottles of `vinegar` (food, sells for 2) instead of wine. In harvest week, without **bird netting** (new in the vineyard shop, 80), starlings strip 1 to 3 ripe vines (50% a morning; `birdsTake`).
- **The food critic** (1 in 20 a morning, 14 days apart): a hint in the mail names the shop and the hour. At that hour, if the shop holds `WELL` (scoop 20 scoops, cocoa 20 bars and pieces, wine 12 bottles on the shelf), a good review: that shop sells ×1.3 for the next 7 days. Otherwise a lukewarm write-up, no harm.
- **Coach party** (1 in 10 a morning, 5 days apart): the bay (Scoop Shack and Cocoa Room) or the vineyard (wine shop) sells ×3 for two hours from 11 or 2.
- `boost(F, shop, day, hm)` is applied in scoop.js `saleMinute`, cocoa.js `busy`, and the wine shop's factor.
- Tests: the "Happenings: storms, the wine, the critic and coach parties (round 303)" block (20 checks).
- Part two still to come: big orders with deadlines, and upkeep.

## Round 304: happenings, part two (big orders with deadlines, and upkeep)
- **Big orders** (happen.js `ORDER`, `order`, `deliver`, `lapse`, `orderAt`, `ORDER_AT`): 1 in 8 a morning, one at a time, at least 6 days apart. Someone in the village (the cricket club, the school, the golf club...) wants 20 to 30 scoops, 12 to 18 bars or 10 to 16 bottles, due in 2 or 3 days at 5pm. Paid at the shop's own price (4 a scoop, 6 a bar, 15 a bottle) plus a tenth as a thank-you. An "Order: deliver" tape label (`data-order`) sits on the shop (Scoop Shack and Cocoa Room on the bay, the wine shop on the vineyard); tapping it walks Mel over and delivers from the shop (core `orderStock`, `orderTake`: the tubs, the bar wall, the shop shelves), or says how many are short. Missed: a note ("went elsewhere"), nothing lost, and no order for about a fortnight.
- **Upkeep** (`REPAIR.up_scoop` 80, `up_cocoa` 100, `up_wine` 60; `upkeep`, `isUpkeep`): for each shop she owns, the clock starts the first morning; after 21 days, 1 in 14 a morning, a bill comes in (a mail note and an "Upkeep: pay" label). Until it's paid that shop sells ×0.8 (`boost`). Paying uses the same `data-mend`/`mend` path and restarts the clock.
- Tests: "Happenings: big orders and upkeep (round 304)" (17 checks).

## Round 305: festival chocolates you can see and give (Mel: the Deepavali chocolates "seem to be very underwhelming ... it says it needs cardamom ... and a bit of chili, but I didn't know where to get the chili ... it was only words. I didn't get to see the bonbon. I didn't get to take the bonbon and give it to friends")
- cocoa.js: the `SPECIALS` lines no longer read like a shopping list (no chilli); the card says plainly "All it needs is 12 pieces of ... chocolate (you have N): everything else is in the kitchen".
- `specialPic(id, w)`: a drawn picture of each special (the Deepavali box of six chocolate diyas with gold flames on a marigold box, the red box of gold coins, the yule log, the mooncakes), big on the bonbon table's festival card, with how many are made and waiting.
- "Take one to give" (`data-cc="takesp"`) on that card as well as at the counter. The Deepavali box goes to family or any friend (`to: "family"`).
- icons.js: `sp_spiced` (an open box of diyas) and `sp_coins` (gold coins) get their own icons for the backpack; scenes.js draws any specials in stock standing on the Cocoa Room counter.
- core.js: the "made" line's plural is right ("6 spiced chocolate boxes").
- Test: "Festival chocolates you can see and give (round 305)".

## Round 306: more rain, shorter showers (Mel: "it's not raining often enough. I would like it to rain more often and for shorter periods, so maybe 3 hours at the most, 1 hour at the minimum, and it has to happen like maybe once every 2 to 3 days")
- village-extras.js `rainDay`: the days go in fives (from the epoch), with a shower on the first and on the third or fourth (`mixr` picks), so there's always rain two or three days after the last: 146 days a year. Half are downpours in the wet season (Nov to Jan), a quarter otherwise. `showerAt`: 60 to 180 minutes, starting 7am to 7pm.
- happen.js storm night now follows a downpour day (`rainDay(prev) === 2`, in core's `hapNow`), at 40% (was 60%, since downpours are commoner).
- Test: the "rainy days" block's first check (gaps of two or three days, 1 to 3 hours), now on 2026-10-09.
- Rough seas: `roughSea(day, hm)` in village-extras.js, from half an hour before a downpour until two hours after it (it was the whole of a downpour day, which would now lose a sailing day most weeks). Used by core's boat panel and `buyTrip`; trips.js says "Too rough to sail just now". The round 205 boat test checks 6:30pm on 2026-10-16.

## Round 307: Valentine's and Mother's Day chocolates (Mel: "And a mother's day and valentines'?")
- cocoa.js `SPECIALS.valentine` (`sp_hearts`, a box of six dark chocolate hearts, dark so Marcus can have one) and `SPECIALS.mothersday` (`sp_roses`, a posy of white chocolate roses), 12 pieces make 6, 12 coins each. They aren't village festivals, so `specialOn(day)` gives them the week before the day (7 to 14 February; the 7 days up to the second Sunday in May), checked before the festivals because Chinese New Year often runs across Valentine's week.
- Pictures in `specialPic`, icons in icons.js, gift items in stall-goods.js (hearts to family and friends; roses to the family but not Marcus, as they're white chocolate), and on the counter in scenes.js.
- Test: two checks in "Festival chocolates you can see and give (round 305)".

## Round 308: the barrel shed and the drying loft as rooms; more raisin trays and raisin wine (Mel: "I'm thinking of building a proper room view for the barrel shed and the drying loft. Right now it's just a list"; then "I need more trays for raisins too and you need to relook at the raisin wine because it also dries raisins but seems to take longer. I need to be able to make more raisin wine as well, it's very little at the moment")
- New `src/art/vshed.js`: `shedArt(o)` and `loftArt(o)`, two front-view rooms (scenes `vshed` and `vloft`), drawn custom like the lighthouse floors, with tappable `data-vsspot` spots.
  - The barrel shed: up to six barrels on cradles (`SHED_SLOTS`), each with its style's stamp and a tag (Empty, hours to go, Ready!, Bubbles next); slots not bought yet are dashed outlines. The grape crates by the door (bunches drawn by count), the bottling table (bottles for what's in the cellar), Marco's bench under the window, two lanterns (lit at night), and the ladder up (once the loft is open, after Cinque Terre).
  - The drying loft: sloping beams and a round window, two cane racks of bunches that shrink and darken to raisins as they dry, a cask beside each, three raisin trays on a trestle, the steeping shelf (limoncino bottles turning yellow), the salting crock, the mortar table, a sleepy cat on a sack, a "List view" tape (the old list), and the hatch down.
- core.js: `shedNow()`/`loftNow()` build what the art needs; `VS_AT` (where Mel stands) and `vsSpot(k)`: in the shed every spot opens the barrels list (a fermenting barrel just says how long), and the list's ladder button now goes up to the loft room; in the loft, a tap starts an empty job, collects a finished one, or says what's missing or how long to go. `loftAct(a, k)` is shared by the list and the room. The vineyard's barrel shed place now walks you into `vshed`; panels and `wireVine` accept `vshed`. Walls in paths.js; names; Evan and Maple come in. Marco spends 4:30 to 6 at his bench (`npcs.js`).
- loft.js: two racks (`rack`, `rack2`), each filling its own cask (`cask`, `cask2`, via `LOFT[k].then`); racks dry in 2 days (was 3, now the same as the trays); a cask gives 6 bottles of raisin wine (was 3); three raisin trays (`tray`, `tray2`, `tray3`). The list shows them all.
- Tests: "The barrel shed and the drying loft as rooms (round 308)"; the vineyard, round 132 loft and Cinque Terre checks now walk into the shed first (and out again); the raisin wine check is 2 days and 6 bottles.

- Round 308b (Mel: "Shed cat is ok, no need for the old list also"; "What if I buy extra barrels in the cellar?"): the loft's "List view" tape is gone (the room does everything; the round 132 check now taps the rack and reads "You need ... more bunches"). The cellar's barrel racks (scenes.js `barrelrack`) now draw the barrels bought for the cellar (the 7th to 18th): twelve barrel ends, each stamped in its wine's colour, dark gaps for ones not bought, a green dot on a ready one, and a "N ready" tag over the racks; tapping the racks still opens the barrels list. Check in the round 308 block.

## Round 309: wine vinegar, drawn and useful (Mel: "What can I do with wine vinegar? And why doesn't it have a drawing")
- icons.js `I.vinegar`: a tall rosy-amber bottle with a cork and a label (it had no art, so it showed blank).
- kitchen.js: `vinegar` is a kitchen good (the larder takes it); a small plate `insalata` (tomato salad with your own vinegar: 2 tomatoes, 1 vinegar, 4 plates at 6) and an all-year tapa `encurtidos` (pickled vegetables: a carrot, a pepper, a vinegar, at 8); the ingredient hint says where it comes from. Hana still buys it at 2. The barrel's "turned to vinegar" line and the item's `what` say so.
- Test: a check in the round 303 block.

## Round 310: no crash at the bottom of the shed or loft (Mel's screenshot: "Cannot read properties of undefined (reading 'door') at frameNow")
- In core.js `frameNow`, walking past y 592 in a room with no INNER entry sent Mel out by `VILLAGE[scene].door`; the barrel shed and the drying loft have no village door (they leave by their own "Out to the vines" and "Down the ladder" spots), so it threw. The rule now also needs `VILLAGE[scene]`. Two checks in the round 308 block walk to the bottom of each room.

## Round 311: Lise makes paper too (Mel: "Liz in the paper shop doesn't help me with the process... she should be helping me to make paper as well, at every stage. She can choose the add-ins and the colours, and she can vary it up")
- paperie.js: `liseStep` runs inside `paperTick` while Lise is in (10 to 5, not Mondays): hang, press, choose an add-in or plain, pull, beat in a colour, tear scraps, one step a minute, each waiting 5 minutes (`LISE_WAIT`) after the batch was last touched (`p.touched`, stamped by every step) so Mel gets first go. `liseColour`/`liseAdd` pick with seasonal leanings, only what the till can afford, never her last combination. She pays from Mel's coins, never uses the backpack or buys scraps. `liseToday` on the till panel; `out.lise` lines flash in core's `paperNow`, and her away note counts new sheets.
- `beat` lets natural (free) through even when coins are below zero (Lise's wage can take the till negative).
- Mel asked how many sheets the line holds: still 4 batches of 6, 24 sheets.
- Test: "Lise makes paper too: every stage, her own colours and add-ins (round 311)". Port doc section 19.

## Round 312: a drying line for eight batches (Mel: "yeah need maybe 8 batches")
- paperie.js `LINE` 4 to 8 (48 sheets). art/paperie-room.js draws two strings, four batches each, the second 50 lower. The round 311 test checks LINE 8 and a full line with the next batch waiting pressed.

## Build v243 (rounds 311 and 312) published without a fully green run, at Mel's say-so
- This session's container was about five times slower than usual, and the older timing-based checks (breathing cues, vineyard, wine club, goats, the kitchen's leftover tapas) failed at random. The v242 build failed the same way on that container. Mel chose to publish with the round 311 block passing. Next session on a normal machine: run the full suite once to confirm green.
- `TEST_SLOW` in test/smoke.mjs (off by default) stretches pauses and timeouts, but it breaks checks that time something (a breath cue every half minute), so it isn't a fix. Every reload now waits 700 ms for the save to reach the stub cloud copy.

## Round 313: raisins dry while the casks age, the loft redraws at once, and the shed's panel split in two
- Mel: "I should be able to dry some while some are in the cask"; "Things don't appear immediately eg grapes on the racks or raisins in the tray"; "The current list of wines and grapes and up the ladder to drying loft is too confusing. It should be one modal for grapes. One modal for the wines."
- loft.js: racks start while casks age; a dry rack fills its own cask, else the other free one, else waits (`{wait: true}`). core.js: loft taps `render(true)`, `[data-lf]` buttons `drawScene()`. vineyard.js: `grapePanel` (crates, `vyView "grapes"`) and `barrelPanel` ("The wines"), no ladder button. Port doc section 18 has the details.

## Build v244 (round 313) published at Mel's say-so without a fully green run
- Run 259 on the slow container: all the round 313 checks passed; it failed on the wine club (also red in run 254, before round 313) and the Kyoto ticket button (disabled once; the Cinque Terre block hit the same and passed twice on rerun). Still to do on a normal-speed machine: one full green run.

## Round 314: a bigger churner (Mel: "Can I get a bigger churner/mixer for ice cream as an upgrade. Can churn more at once")
- scoop.js: upgrade `bigchurn` (900 coins): `churnCap(s)` 4 instead of 2; messages and `churnLine` use the cap. Tests: six upgrades in "Scoop Shack upgrades", and unit checks before the round 2278 scoop block. Port doc section 20.

## Build v245 (round 314) published at Mel's say-so without a fully green run
- Run 260 on the slow container stopped in "the Scoop Shack" block at a reload; the block passed twice on its own and failed once at a different early step. A full green run on a normal-speed machine is still owed.

## Round 315: a dish for red mullet (Mel: "red mullet seems to have no use")
- It had uses (the Friday bonfire grill, the chip shop in the south, selling to Sal) but no kitchen dish. kitchen.js: `salmonetes` (red mullet and a lemon, 12 coins, all year), `mullet` in GOODS and SOURCE; fishing.js: its backpack line lists all its uses. Local tapas count 33 to 34. Port doc section 21.

## Build v246 (round 315) published at Mel's say-so without a full run (slow container); the round 315 checks and the kitchen block passed.

## Round 316: the tomato salad was an empty plate (Mel: "bug. the tomato salad with vinegar is just an empty plate")
- wine.js `dishArt` had no `insalata` drawing, so it fell back to the bare plate. Drawn now; encurtidos and salmonetes get cazuela colours. A unit check makes sure every DISHES entry has its own drawing. Many trip specials still use the default cazuela colours (drawn, not empty). Port doc section 22. Picture: screens-bottom-row/round316-dishes.png.

## Build v247 (round 316) published at Mel's say-so without a full run (slow container); the round 316 unit check passed.

## Round 317: the coach party you can see, and Tomo's bike (Mel: "When the coach ... comes in, do I get a lot more people? On the terrace as well because not enough room in the winery itself"; "Tomo cycles with his hands swinging. Also he cycles across the room when I'm in a building"; "don't build the cruise part yet. Just coach")
- art/coachcrowd.js draws the coach's visitors: the wine shop fills first (12), then the terrace (12 seated), or 6 waiting by the door with no terrace; at the bay, the Scoop Shack (13), the Cocoa Room (12, if owned) and a queue and deck outside (10). In over 12 minutes, out over the last 15. The coach parks by the vineyard stall. happen.js `coachToday`; core.js `coachCrowdNow`, drawScene and hapNow redraws. Pictures: screens-bottom-row/round317-coach-*.png.
- Tomo: `.rideby` arms still on the handlebars (npcs.css); setScene removes the ride so it never shows indoors.
- Cruise ship: planned, not built (Mel asked to wait).
- Follow-up (Mel: "Some people are under the counter in the shop"): the Scoop Shack and Cocoa Room queues now start a step back (y 404 and 454), clear of the counter.

## Build v248 (round 317) published at Mel's say-so without a full run (slow container); the round 317 browser block and unit checks passed.

## Round 318: one coach party, every shop at once (Mel: "I thought it would be for all at once")
- happen.js `coach()`: boosts every owned shop (bay and vineyard) for the same two hours at `COACH_X` 2.5 (was 3, one place at random). `coachToday` -> `{places, place, hm}`; core.js `coachCrowdNow` merges the rooms of every place. The round 303 check now expects 2.5 everywhere; the round 317 block checks the Scoop Shack and the wine shop full together. Port doc section 23.
- Follow-up (Mel: "how come they don't talk or do stuff... They should be moving around talking"; "Gift shop also gets more tourists"): the crowd bobs, talks with its hands, sips, hops, a few stroll; a chatter bubble every 3 seconds (coachcrowd.js CHAT, core.js crowdChatter); CSS at the end of npcs.css. The gift shop joins the coach (10 browsing; sales boosted via giftSellMinute's o.boost). Pictures: screens-bottom-row/round318-lively-*.png.

## Build v249 (round 318) published at Mel's say-so without a full run (slow container); the round 303 and 317/318 blocks and unit checks passed.

## Round 319: calmer strollers, glasses stay in hand (Mel: "some are walking too much ... swinging their arms while there's a glass of wine floating next to them. I don't mind if they just occasionally move a few steps")
- coachcrowd.js: `.holds` on visitors with a wineglass or cone (the prop isn't inside the arm, so moving that arm left it floating); fewer strollers, no `.walk`. npcs.css: holders talk with the left hand; strollers take a few steps twice in a 16-second cycle, legs only. Test: the "lively" check in the round 317 block. Picture: screens-bottom-row/round319-glasses.png.

## Round 320: no coach on Sundays or wedding days, and no tourist on a villager (Mel: "Tours must never clash with a wedding or a Sunday lunch"; "Pilar is sitting on someone")
- happen.js `noCoachOn(day)` (Sunday or a wedding day; imports `weddingOn` from occasions.js); core passes `noCoach` to `hapDaily`. coachcrowd.js: the wine shop's second row moves from the tasting tables to the bottom of the room; the deck seat and the spot by the wine shop door move off the regulars and Marco. A unit check compares every crowd spot with the villagers' spots in data/npcs.js. Picture: screens-bottom-row/round320-tables-clear.png.

## Build v250 (rounds 319 and 320) published at Mel's say-so without a full run (slow container); the round 303 and 317 blocks and unit checks passed.

## Round 321: the cottages' fruit bowl and fridge open up, the broom cupboard is a checklist, Hattie can be let go (Mel: "can the bowl or fridge open up into a modal so I can see what's there, add stuff or take away stuff. Also the tap area for the bowl must be bigger. Also ... the broom cupboard is tappable and opens a checklist that is then checked off if I clean the relevant item. Also I must be able to stop hiring Hattie")
- lets.js putIn/takeOut/holds/filled (SPACE 6); letpanels.js boxPanel and the new todoPanel checklist with a Hattie row (Hire her / Let her go); core.js coSpot opens them; cottages.js fruitBowl bigger with a count. Port doc section 24. Pictures: screens-bottom-row/round321-*.png.

## Build v251 (round 321) published at Mel's say-so without a full run (slow container); the cottages block (33 checks) passed.

## Round 322: every item has a picture, and Christmas in the village (Mel: "Fix the items that don't have any icons"; "Add more Christmas decor in the village town")
- icons.js I.treehouse, I.tapas_dish; ico on treehouse, dlv_bonbons (box9), dlv_tapas; core.js render fills ico = id where missing (42 items showed sparkles in the shops, storage and gift basket). village-extras.js xmasDecorOn / xmasDecor (20 Nov to 26 Dec): big tree, wreaths, eaves lights, lamp bows, market garland, snowman; scenes.js village. Port doc section 25. Picture: screens-bottom-row/round322-village-christmas.png.
- Follow-ups: the village tree moved behind the Good News board (xmasTree before the places, VILLAGE_TREE). XMAS_DRESS / xmasDress: wreaths and eaves lights on the Scoop Shack, the Cocoa Room and the wine shop once they're Mel's, and on home, the four lane cottages and the four app houses (core.js drawScene). Mel saw sparkles at the Christmas market: every stall's goods, Mel's stall goods (all 30 stallGood items) and the grotto's gifts draw real icons, even in v251 on a fresh save; asked her for a screenshot. Pictures: screens-bottom-row/round322-xmas-*.png.

## Build v252 (round 322) published at Mel's say-so without a full run (slow container); the round 322 unit checks passed and every decorated scene was checked in pictures.
- Then (Mel: the tree behind the Good News board "looks odd, remove that"): no tree in the town square; scenes.js no longer draws xmasTree. The rest of the decorations stay.

## Build v253 published: the town square tree removed (Mel asked). Section 25 sent to the public session.

## Round 323: snow in December, snowbanks for a day, winter clothes (Mel: "add snow to the village in December"; "snowbanks ... for about 24 hours after the snow"; "If it's snowing, everyone should be wearing jackets, some scarves, some hats, and some earmuffs")
- village-extras.js snowingOn / snowLying / DRIFTS / snowDrifts; #snow layer and .map .snow CSS; core.js drawScene and dressRain (Mel and Evan's hats and scarves); people.js snowGearFor / winterArt and the jacket in personArt; npcs.js snow gear in December. Port doc section 26. Pictures: screens-bottom-row/round323-*.png.
- Mel asked why the seasons hadn't changed since September: they do (trees and grass via body.season-* CSS, crops by season lists), but September to November is all autumn; winter starts on 1 December.

## Build v254 (round 323) published at Mel's say-so without a full run; the round 322 and 323 unit checks passed and every snowy scene was checked in pictures. Section 26 sent to the public session.

## Round 324: Bobbins & Bolts, the haberdashery at the Old Bridge (Mel: "Can I have more cloth/fabric/velvet options for the ribbon. Like a haberdasher in the country somewhere ... I want a big range"; "Old Bridge, and do 1, 2 and 5")
- data/fabrics.js (30 fabrics, six families), game/haber.js (buy by the metre, cut into bows, pinking shears, sachets, patchwork, three panels), wrap.js (fabric ribbons and fabric wraps), paper-icons.js and icons.js (fabric, reel, bundle, sachet, cushion, quilt), lavender data/art/rooms (the shop on the riverbank, Mireille, the room with three spots), core.js routing. Port doc section 27. Pictures: screens-bottom-row/round324-*.png.

## Build v255 (round 324) published at Mel's say-so without a full run; the round 324 unit checks and the Bobbins & Bolts browser block passed. Section 27 sent to the public session.
