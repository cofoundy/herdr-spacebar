# herdr-spacebar

The spaces list of the sidebar with folders and an icon per space: each space
shows the face of its project (a picked icon, the repo's `.herdr/icon.svg` or
favicon, the GitHub photo of the repo's owner, its folder's icon, or Herdr's
letter), and spaces sit in colored folders that fold away.

![herdr-spacebar](assets/banner-dark.png)

## What you see

- A header row (31 px): "Spaces", a new-folder button (`folder-plus.svg`) and a new-space `+`.
- Folders in the order the person set: an 18 px tile (the folder's color with a white
  `folder.svg`, or its icon; the dark version while the theme is dark), its name, `+`, a
  count, a chevron. Folded, it still shows a spinner or a dot when an agent inside works,
  is done or blocked.
- Under a folder, indented 18 px, its spaces; then the spaces in no folder. A machine other
  than this computer gets a header (26 px) unless a folder on this computer takes it in.
- A space row (30 px, 28 for a worktree): an 18 px avatar, the name (max 150 px), then only
  what's unusual: the repo name, the branch unless main/master, `↑n` green, `↓n` red.
  Worktrees nest under their checkout with `branch.svg`.
- Avatar: a repo or picked icon on a white 18 px tile (tile color choosable), the owner's
  photo full-bleed with 5 px corners, the folder's icon, or the colored letter.

## How it behaves

- Click a space: `space.select`. Drag a space onto a folder to file it, onto a space to move
  it there and into its folder, below the list to take it out. Drag folders to reorder.
- Right-click a space: Rename, Change icon…, worktree items, Close. Change icon… lists up to
  12 icons found in the project plus the owner's photo, Automatic, Letter, Choose file…, a
  background row and the "Use the GitHub photo" checkbox.
- Right-click a folder: color swatches, New space here, Edit folder… (name, start folder,
  rules, icon, dark icon, show on its spaces), Delete folder.
- `spacebar.next` / `spacebar.prev` step through the list as shown, past folded folders.
- A space made from the one in front lands under it, in its folder.

## Built from

- `mods/spacebar/main.js`: Herdr's `spaces` mod (0.1.10) with the folders of
  herdr-space-folders; folders kept per machine in `~/.config/herdr-space-folders.json`
  (`{ list, of, at }`, mirrored in shared `spacebar.folders`), new-space intent in
  shared `spacebar.new`.
- `mods/spacebar/icons.js`: the icon look-up (bounded `sh` scan of web roots, `.herdr/` first,
  `sips` for .ico and sizes, `base64` copy from other machines, `curl` once per owner for
  `https://github.com/<owner>.png`). Cache in `data/spacebar/`.
- `mods/spacebar/picker.js`: the space menu and the icon dialog as overlays of this mod
  (`props.mode`); choices in shared `spacebar.choice` / `spacebar.tile`, falling back to
  `spaces-icons.choice` / `.tile`. Photos off: shared `spacebar.avatars = false` or block
  prop `avatars: false`. Icons shared as `space.icons`.
- `mods/spacebar/live.js`: live avatars. Reads `data/spacebar/live.json` every second
  (`{ space id or name: { icon, motion, badge, alert, tooltip, until } }`), copies each face
  into `data/spacebar/` (again every 15 s), asks the system's reduce-motion once a minute.
  `row()` wraps the avatar in `liveAvatar()`: `loop()` for the motion, a ring in `t.blocked`
  for an alert, a corner badge with its symbol, `tooltip()`. Folded folders and the narrow
  rail show a `!` for an alert inside.
- `mods/spacebar/lib.js`: pure helpers (folder rules, GitHub owner from a remote URL, icon
  score, the icon order, the live.json contract), tested by `tests/`.

## Watch out

- Images draw only from under the app home: every icon is copied into `data/spacebar/`.
- GitHub sends JPEG or PNG under `.png`: the file's magic bytes decide its extension.
- Dark is read from the theme's `chrome` color, not the app's appearance: a layout can
  bring a light theme to a dark app.
- Only one mod can own the spaces block of a layout.

## Done when

- `herdr-app check mods/spacebar` passes and `npm test` passes.
- A repo with `.herdr/icon.svg` shows it; a GitHub repo without icons shows its owner's
  photo; a folder that isn't a repo shows the letter.
- The folders from `~/.config/herdr-space-folders.json` appear unchanged.
