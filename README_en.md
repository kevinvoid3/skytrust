# Sky Tools

English | [繁體中文](./README.md)

A small collection of tools for **Sky: Children of the Light** players: spirit tree calculators (new and classic trees), a friend tree planner, and a height calculator. Everything is a static web page, and your progress stays in your own browser.

[Website](https://kevinvoid3.github.io/skytrust) | [GitHub repository](https://github.com/kevinvoid3/skytrust)

## ✨ Features

### 🕯️ New Spirit Trees (`spirit.html`)

- **Complete spirit trees**: season spirits, guides, regular spirits and elders, grouped by season and realm, laid out the way the game shows them
- **Progress tracking**: click an item to mark it unlocked; season candles still needed, plus current affection and level, are calculated automatically
- **Affection thresholds**: each tier shows the affection needed to reach it, and a segmented bar on the left shows which tier you are in
- **Days remaining**: estimated from your daily candle income and starting candles
- **Status at a glance**: icons use the in-game colours: cream for owned, light blue for available, dimmed when you need more affection
- **Season Pass marker**: Pass-only items carry a season pendant badge in the top-left corner of the icon
- **Hide season-limited items**: tuck away graduation gifts, season pendants and other items that can no longer be bought; they are left out of the totals
- **Cross-group search**: type an item, spirit or season name to jump to that cell and highlight it
- **Share links**: pack the current group's progress into a URL; the recipient sees a read-only view and can choose to apply it
- **Single-file offline version** (💾 Offline): the data is embedded in one HTML file you can open by double-clicking, no server needed; icons still load from the network, so only they go missing when you are offline
- **Multiple profiles**: keep separate progress for different characters, with export / import for backups
- **Sorting**: game data order, number of items, or your own order by dragging; guides stay on the left (movable in custom order)
- **Season background**: seasons with artwork show it behind the trees; resize it or turn it off (also on the classic page)
- **Display options**: show only icons and prices, or hide the prices of owned items (shared by all three tree pages)
- **Compact mode**: on by default on phones, cells about 30% shorter
- **Save as image**: export the whole group or a single spirit as a PNG that matches what is on screen, season background included
- **Switch to classic trees**: tabs at the top open the classic page on the same season, with a note when a season still has spirits there

### 📜 Classic Spirit Trees (`classic.html`)

The game is gradually converting its old spirit trees to the new affection-tier layout. Past-season and event spirits that have not been converted yet are on this page.

- **Full trees**: branches and links laid out the way the game shows them; check off what you own to see how much of each currency is left
- **Two checking modes**: "From scratch" requires the previous node first; "Open all" lets you check any node directly, for items you already own
- **Event spirits**: choose which events to show; each is labelled with its usual month
- **Sorting**: game data order, tree length, event month, or your own order by dragging
- **Exclude pass items**, **display options**, **compact mode** and **save as image**
- **Shared progress**: uses the same profiles as New Spirit Trees. Your ticks carry over when a spirit moves to the new layout, and backups are exported together from New Spirit Trees

### 🤝 Friend Tree Planner (`friend.html`)

- Track several friends, each with their own unlock record
- Set a target level to see the candles and affection threshold needed, checked against your candle stock
- Laid out and coloured like the in-game friend tree, with a path on the left showing which tier your affection has reached
- Show only icons and prices, or hide the prices of unlocked items
- Full-unlock preview, reset, export / import

### 👤 Height Calculator (`height.html`)

- Upload, drag in or paste a screenshot of your outfit QR code, or paste the Base64 string or share link directly
- Shows your current height and the tallest and shortest this account can be
- The QR code is decoded in your browser; the image is never uploaded

### Shared across pages

- **Three languages**: Traditional Chinese / Simplified Chinese / English, one language setting for every page
- **Dark / light theme**: dark by default, one setting for every page. In the light theme the spirit and friend trees keep the dark in-game look
- **Fully static**: no backend; works on GitHub Pages or any static host

## 📁 Project Structure

```
.
├── index.html          # Home page: links to each tool
├── spirit.html         # New Spirit Trees
├── classic.html        # Classic Spirit Trees
├── friend.html         # Friend Tree Planner
├── height.html         # Height Calculator
├── about.html          # About this site
├── site.css            # Shared styles: colours, header, controls, item states
├── site.js             # Shared script: theme (dark by default) and display options
├── tree-sort.js        # Custom sorting, shared by spirit.html and classic.html
├── export-image.js     # Image export, shared by spirit.html and classic.html
├── favicon.*, apple-touch-icon.png   # Site icons
├── data/
│   ├── spirits.data.json    # New spirit tree data (generated by the build script)
│   ├── spirits.i18n.json    # Display strings in three languages
│   ├── spirits.images.json  # Icon URL lookup
│   ├── classic.*.json       # Classic trees: the same data / i18n / images trio
│   ├── source.json          # Game version and date of the data
│   └── friend_tree.json     # Friend tree data (used by the Friend Tree Planner)
├── LICENSE
├── README.md
└── README_en.md
```

## 📄 Data Files

The `spirits.*.json` and `classic.*.json` files are generated from game data by a build script in a separate private repository. **Do not edit them here** — the next update overwrites them entirely. If a translation or image is wrong, please open an issue.

**spirits.data.json**: the new trees, grouped

```json
{
  "_meta": { "build": "2026-11-17a", "generated": "2026-11-19T11:09:06+08:00" },
  "season_32": {
    "spirits": {
      "questap32": {
        "kind": "guide",
        "tier": 4,
        "tiers": { "2": 400, "3": 800, "4": 1200 },
        "items": [
          { "k": "quest", "cst": 0, "ctyp": "season_candle", "exp": 200,
            "level": 1, "pass": false, "src": "quest_ap32_fetch_01",
            "row": 0, "col": 0 }
        ]
      }
    }
  }
}
```

| Field | Description |
|-------|-------------|
| Top-level keys | Groups: `season_N` (season), `elders`, `realm_*` (regular spirits by realm) |
| `partial` | Codes of this season's spirits still on the classic page (omitted when there are none) |
| `kind` | `guide` = guide, `tree` = regular spirit tree |
| `tier` / `tiers` | Highest reachable level / cumulative affection required for each level |
| `k` | Item category; the display name is looked up in `spirits.i18n.json` |
| `cst` / `ctyp` | Price and currency (season candles, hearts, season hearts, …) |
| `exp` | Affection granted when unlocked |
| `level` | The level the item sits on |
| `pass` | Whether the item is Season Pass only |
| `src` | The game's item code; also the key for images and saved progress |
| `row` / `col` | Grid position: row (counted from the bottom) and column (0–2). `hrow` / `hcol` are the positions used when season-limited items are hidden; guides only |
| `rw` | `1` = season-limited item, hidden by "Hide season-limited items" |
| `tn` | Colour applied to white line-art icons |

**classic.data.json**: the classic trees, grouped. They have no affection or levels, so the shape is stored as coordinates

```json
"season_24": {
  "spirits": {
    "ap24_home": {
      "kind": "classic",
      "box": { "x0": -1, "x1": 0, "y1": 7.07 },
      "cost": { "season_candle": 101 },
      "items": [
        { "k": "lootbox", "cst": 6, "ctyp": "season_candle", "pass": false,
          "src": "lootbox_epic_ap24_home_01", "x": 0, "y": 0.0, "p": -1 }
      ]
    }
  }
}
```

| Field | Description |
|-------|-------------|
| Top-level keys | `season_N` (season), `events` (event spirits) |
| `box` | Extent of the tree, used to size the card |
| `cost` | Total cost per currency |
| `evn` | The event it belongs to; event spirits only |
| `x` / `y` | Coordinates; the root is at (0, 0) and `y` increases upwards |
| `p` | Index of the previous item in `items`; `-1` for the root |

The remaining fields match `spirits.data.json`.

**spirits.i18n.json**, **classic.i18n.json**: `{ "zh-hant": {…}, "zh": {…}, "en": {…} }`, keyed by group, spirit code and item category.

**spirits.images.json**, **classic.images.json**: `{ item code: image URL }`; looping emotes use an array of URLs. `item.*` keys are shared category icons and `cur.*` keys are currency icons. Images come from [skyinfo-image](https://skyinfo-image.pages.dev).

**friend_tree.json**: the data behind the Friend Tree Planner (`friend.html`). It defines every level of every friendship action on the friend tree: which tier it sits on, how many candles it costs and which icon it uses. There is one copy per language with the same structure; only `nm` (the display name) differs.

```json
{
  "zh-hant": {
    "FriendTree": {
      "items": [
        { "actionId": "duetbow", "nm": "雙人鞠躬", "level": 2, "tier": 3,
          "order": 8, "cst": 5, "exp": "10", "image": "https://skyinfo-image.pages.dev/image/…" }
      ]
    }
  },
  "zh": { "FriendTree": { "items": [ … ] } },
  "en": { "FriendTree": { "items": [ … ] } }
}
```

| Field | Description |
|-------|-------------|
| `actionId` | Friendship action code, shared by every level of the same action |
| `nm` | Display name (per language) |
| `level` | Which level of the action this is (1–4); the previous level must be unlocked first |
| `tier` | Which tier of the friend tree it sits on (1–7), which sets the affection needed to unlock it. Tier thresholds live in `TIER_REQ_EXP` in `friend.html` |
| `order` | Left-to-right order within the tier |
| `cst` | Candles needed to unlock |
| `exp` | Affection value; not currently used by the page |
| `image` | Icon URL, always from [skyinfo-image](https://skyinfo-image.pages.dev) |

> Progress is identified by `actionId` + `level`. Changing either field breaks the ticks players have already saved, so keep them stable when adding or adjusting items.

## 🚀 Deployment

1. Deploy the whole folder to a static host (GitHub Pages, Cloudflare Pages, etc.)
2. The pages load `data/` with `fetch`, so **opening the HTML files by double-clicking will not work**. To preview locally, run this in the folder:
   ```bash
   python -m http.server 8000
   ```
   then open `http://localhost:8000/`
3. For offline use on your own machine, press "💾 Offline" under More in New Spirit Trees to get a single HTML file

## 🔒 Privacy

- All progress, profiles and settings are stored only in your browser's `localStorage` and are never uploaded
- Share links keep the progress after the `#` in the URL, a part that is never sent to the server
- Clearing browser data clears your progress too — export a backup before switching devices or reinstalling

## ⚠️ Disclaimer

- This site is not affiliated with thatgamecompany (TGC) or NetEase; it is a fan-made third-party tool
- The game's name, images and related assets belong to their respective owners
- Data may differ from the game after an update; the game itself is always authoritative

## 🐛 Feedback

For questions, suggestions or bug reports, please open an issue on [GitHub](https://github.com/kevinvoid3/skytrust/issues), or email [adam810027@gmail.com](mailto:adam810027@gmail.com).

## 📜 License

The code is released under the [MIT License](./LICENSE). Game assets are not covered by this license.