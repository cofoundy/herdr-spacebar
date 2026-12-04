<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
  <img alt="herdr-spacebar: folders and project icons for the Herdr spaces list" src="assets/banner-light.png">
</picture>

# herdr-spacebar

**Ten spaces open, ten colored letters. Which "B" was the client's shop?**

herdr-spacebar puts each project's own icon in the [Herdr](https://herdr.dev) sidebar and lets you file spaces into folders. It finds the icons in your repos by itself.

<sub>Built by <a href="https://cofoundy.dev/?utm_source=github&utm_medium=readme&utm_campaign=herdr-spacebar">Cofoundy</a>, the agency that open-sources its own tools.</sub>

<!-- VIDEO -->

https://github.com/user-attachments/assets/702e4f53-403a-4113-a305-f82cf8f6650d


## Made for

🏢 **Your company.** Give the company folder its logo. Every repo in it without an icon of its own wears it.

🤝 **Your clients.** Each client's repo shows the client's own favicon. You set nothing.

🌱 **Your own things.** Your blog, your notes, your dotfiles. A repo with no icon shows its GitHub owner's photo, and one with nothing at all keeps Herdr's letter.

Fold the folders you're not working on, and the list is short again.

## Install

Ask the agent you run in Herdr:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/cofoundy/herdr-spacebar
```

Already on herdr-space-folders or herdr-space-icons? Your folders and icons carry over as they are ([details](#coming-from-herdr-space-folders-or-herdr-space-icons)).

## How it picks an icon

The first of these that exists:

1. the icon you picked (right-click a space → **Change icon…**),
2. a file in the repo (never the default icon of create-next-app, Vite or create-react-app): `.herdr/icon.svg` (or `.png`) first, then the favicon, app icon, logo or logo mark, in the root's web folders or one folder down (`frontend/public`, `apps/web/public`),
3. the GitHub photo of the repo's owner (org or person),
4. its folder's icon, when the folder is set to show it on its spaces,
5. Herdr's colored letter.

**Want your project to look right for everyone?** Commit a square SVG at `.herdr/icon.svg`, or a symlink to the logo the app already ships (`ln -s ../frontend/public/logo.svg .herdr/icon.svg`). It wins over the favicon on every machine.

## Everything else it does

- **Folders** take spaces by drag and drop, fold away, start new spaces inside, and can collect the spaces of a path by themselves (`~/code/client-*`). A folder's icon can have a dark-theme version.
- **All of Herdr's spaces list stays:** worktrees under their repo, branch and ahead/behind, machines, drag to reorder, the right-click menu.
- **Spaces on other machines** get their icons read there and copied here.

## Install by hand

```sh
git clone https://github.com/cofoundy/herdr-spacebar.git
cp -R herdr-spacebar/mods/spacebar ~/.config/herdr-app/mods/
cp herdr-spacebar/layouts/main-spacebar.json ~/.config/herdr-app/layouts/
herdr-app check ~/.config/herdr-app/mods/spacebar
herdr-app do layout.switch --name main-spacebar
```

`main-spacebar` is Herdr's `main` layout with the spaces block pointed at this mod. In a layout of your own, change the spaces block to `"content": { "mod": "spacebar" }`. Add the `layout:main-spacebar` section of `keys.json` to yours (renamed after your layout) so `alt-up` and `alt-down` follow the list as it shows, folders and all. `ctrl-shift-l` switches back to any other layout.

## Coming from herdr-space-folders or herdr-space-icons

Nothing to migrate. herdr-spacebar reads and writes the same folders file (`~/.config/herdr-space-folders.json`), so your folders, their icons and which space is in which are there the first time it draws. Icons you picked in herdr-space-icons and its `icons.json` are read too. Only one mod can own the spaces block of a layout, so this one replaces both; switching back keeps everything.

## The one network call

The owner's photo is the only thing that reaches the network. The first time a repo with a GitHub remote has no icon of its own, the mod downloads `https://github.com/<owner>.png` once (`curl`, 5 second timeout) into `~/.config/herdr-app/data/spacebar/avatars/` and never asks again. An owner without a photo is asked again after a week. Delete that folder to fetch the photos again.

To turn it off before any request is made, give the block a prop:

```json
{ "id": "spaces", "type": "block", "content": { "mod": "spacebar", "props": { "avatars": false } } }
```

or untick **Use the GitHub photo of a repo's owner** in **Change icon…**.

## What it runs and writes

Herdr mods are trusted code, so here is all of it:

- **Runs** `git` (status, rev-parse, remote) in each space's folder, `sh` with fixed scripts (`stat`, `test`, `cksum` and `awk` to skip the default icons of create-next-app, create-vite and create-react-app, `mkdir`, `cp`, `mv`, `rm`, `base64` for other machines), `sips` on macOS to convert `.ico` files and read image sizes, `defaults` (macOS) or `gsettings` (GNOME) once a minute to see if the system asks for less motion, `osascript` for the file picker, `curl` for the photos, and `hc machine ls`.
- **Reads** the folders file, the icon candidates in a fixed list of web roots and theme folders (never the whole project, never your home folder itself), its own `icons.json`, `data/spacebar/live.json` and the faces it names.
- **Writes** the folders file and copies of icons and photos under `~/.config/herdr-app/data/spacebar/`.
- **Shares** the icons as `space.icons` in Herdr's shared state, so other mods can draw them.

## Set icons by hand

`~/.config/herdr-app/mods/spacebar/icons.json`, keyed by space name:

```json
{ "my-shop": "web/themes/custom/shop/logo.svg", "dotfiles": false }
```

A path is relative to the project (or absolute); `false` keeps the letter. A choice made in **Change icon…** wins over this file.

## Live avatars: let your agents show their state

Any program (an agent's hook, a script, a watcher) can give a space a face and a state by writing one file, `~/.config/herdr-app/data/spacebar/live.json` (under `$HERDR_APP_HOME` if you set it). The mod reads it every second and draws it; what the states mean is up to whoever writes it.

<!-- live-example -->
```json
{
  "api": {
    "icon": "~/faces/robot.svg",
    "motion": "breathe",
    "tooltip": "Running the test suite"
  },
  "docs-writer": {
    "icon": "~/faces/owl.svg",
    "badge": "?",
    "alert": true,
    "tooltip": "Which tone should the changelog use?",
    "label": "your turn",
    "tone": "attention",
    "until": "2026-12-01T18:00:00Z",
    "shape": "silhouette"
  }
}
```

Keys are a space's id or its name (the id wins). Every field is optional:

- `icon`: an `.svg` or `.png`, absolute, from `~`, or relative to the app's folder. Shown full size in place of the space's icon. Without one, the usual icon gets the state.
- `motion`: `none` (default), `breathe`, `look`, `bounce` or `pulse`. All small and slow; nothing moves without an entry.
- `badge`: `"?"`, `"!"` or `"✓"`, drawn on the avatar's corner. The symbol is always there, so color never carries the meaning alone.
- `alert`: `true` puts a pulsing ring in the theme's attention color around the avatar, and a `!` on its folder when the folder is folded. It is the only thing meant to catch your eye.
- `tooltip`: what hovering the avatar says (cut at 240 characters).
- `label`: a word or two drawn as a chip at the end of the row, in place of the branch (cut at 16 characters). Use it for the one thing that must be read, not a log line.
- `tone`: the chip's color, from the theme: `quiet` (default, plain dim text), `info`, `attention`, `warning` or `done`.
- `until`: an ISO time; after it the entry is ignored.
- `frames` and `every`: a face that moves by turning pictures. `frames` is a list of `.svg` or `.png` (up to 240), shown in order, `every` ms each (40 to 2000, default 100), round and round. Each space starts at its own frame, so faces don't move in step. They win over `motion`; `icon` stays the still face, shown when the system asks for less motion. Frames under the app's folder are drawn from where they are, not copied: name each by its content, so a changed frame gets a new name.
- `shape`: `tile` (default) draws the icon as an 18 px square with rounded corners, like every icon in the list. `silhouette` is for a face that draws its own outline on a transparent background (a character, a mascot): it is not clipped and gets 24 px, overflowing its slot by 3 px a side so the names stay aligned.

An entry that is expired, has a field of the wrong type or a value not listed here, or a file that isn't valid JSON, leaves the space as it was, with no error. When the system asks for less motion (macOS **Reduce motion**, GNOME's animations switch), nothing loops and an alert's ring stays lit, still. Write the file whole (to a temp file, then `mv`) so the mod never reads half of it; delete an entry, or the file, to go back to normal.

## Limits

- `.ico` files need `sips` (macOS). On Linux they're skipped and the next candidate is used.
- **Choose file…** uses the macOS file dialog and works for spaces on this computer.
- Owner photos come from GitHub only.
- It's a copy of Herdr's spaces mod with folders and icons added, so Herdr's later changes to that mod don't reach it by themselves. `RECIPE.md` describes how to build it again on a newer version.

## Credits

herdr-spacebar joins two mods into one and keeps their work and their names:
[herdr-space-folders](https://github.com/jankeesvw/herdr-space-folders) by Jankees van Woezik (folders, MIT) and
[herdr-space-icons](https://github.com/sockiplastsmurfen/herdr-space-icons) by sockiplastsmurfen (project icons, Apache-2.0),
both built on Herdr's own spaces mod (Apache-2.0). See [NOTICE](NOTICE).

## License

Apache License 2.0 (`LICENSE`), with the notices in `NOTICE`. Made by [Cofoundy](https://cofoundy.dev/?utm_source=github&utm_medium=readme&utm_campaign=herdr-spacebar).
