<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
  <img alt="herdr-spacebar: folders and project icons for the Herdr spaces list" src="assets/banner-light.png">
</picture>

# herdr-spacebar

Folders and project icons for the spaces list of the [Herdr](https://herdr.dev) desktop app, in one mod.

<sub>Built by <a href="https://cofoundy.dev/?utm_source=github&utm_medium=readme&utm_campaign=herdr-spacebar">Cofoundy</a>, the agency that open-sources its own tools.</sub>

<!-- VIDEO: drop demo/video/renders/spacebar-demo.mp4 into GitHub's editor here; it becomes a user-attachments URL. -->

![A sidebar of ten lettered spaces turns into three folders, Acme Inc, Freelance and Personal, each project with its own icon](assets/demo.gif)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/sidebar-dark.png">
  <img alt="The spaces sidebar with three folders, a company, freelance clients and personal projects, each space with its own icon" src="assets/sidebar-light.png" width="420">
</picture>

With ten spaces open, a column of colored letters stops telling you anything: is that "B" the bakery's shop or your blog? herdr-spacebar gives each space the face of its project and puts the spaces in folders you can fold away.

## What you get

- **Each space shows its project.** The icon is the first of these that exists:
  1. the icon you picked (right-click a space → **Change icon…**),
  2. a file in the repo: `.herdr/icon.svg` first, then the project's favicon, app icon or logo,
  3. the GitHub photo of the repo's owner, the org or the person in `origin`,
  4. its folder's icon, if the folder is set to show it on its spaces,
  5. Herdr's colored letter.
- **Folders.** Drag spaces into colored folders, fold the ones you're not working on, start a new space inside a folder, and let a folder collect the spaces of a path by itself (`~/code/client-*`). A folder can carry an icon, with its own version for dark themes.
- **Everything Herdr's spaces list does.** Worktrees under their repo, branch and ahead/behind, machines, drag to reorder, the right-click menu.
- **Spaces on other machines too.** Icons are read on the machine the space runs on and copied here.

## Add an icon to your repo

Commit a square SVG at `.herdr/icon.svg` (or `.herdr/icon.png`). Every space opened in that repo, on any machine, shows it. It wins over the favicon, so a project can choose its own mark for the sidebar.

## Install

Ask the agent you run in Herdr:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/cofoundy/herdr-spacebar
```

Or by hand:

```sh
git clone https://github.com/cofoundy/herdr-spacebar.git
cp -R herdr-spacebar/mods/spacebar ~/.config/herdr-app/mods/
cp herdr-spacebar/layouts/main-spacebar.json ~/.config/herdr-app/layouts/
herdr-app check ~/.config/herdr-app/mods/spacebar
herdr-app do layout.switch --name main-spacebar
```

`main-spacebar` is Herdr's `main` layout with the spaces block pointed at this mod. In a layout of your own, change the spaces block to `"content": { "mod": "spacebar" }`. Add the `layout:main-spacebar` section of `keys.json` to yours (renamed after your layout) so `alt-up` and `alt-down` follow the list as it shows, folders and all. `ctrl-shift-l` switches back to any other layout.

### Coming from herdr-space-folders or herdr-space-icons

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

- **Runs** `git` (status, rev-parse, remote) in each space's folder, `sh` with fixed scripts (`stat`, `test`, `mkdir`, `cp`, `mv`, `rm`, `base64` for other machines), `sips` on macOS to convert `.ico` files and read image sizes, `osascript` for the file picker, `curl` for the photos, and `hc machine ls`.
- **Reads** the folders file, the icon candidates in a fixed list of web roots and theme folders (never the whole project, never your home folder itself), and its own `icons.json`.
- **Writes** the folders file and copies of icons and photos under `~/.config/herdr-app/data/spacebar/`.
- **Shares** the icons as `space.icons` in Herdr's shared state, so other mods can draw them.

## Set icons by hand

`~/.config/herdr-app/mods/spacebar/icons.json`, keyed by space name:

```json
{ "my-shop": "web/themes/custom/shop/logo.svg", "dotfiles": false }
```

A path is relative to the project (or absolute); `false` keeps the letter. A choice made in **Change icon…** wins over this file.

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
