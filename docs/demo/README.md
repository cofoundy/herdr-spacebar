# Demo media: how it was made and how to make it again

- `story.md`: the beats and the captions (the words of the video).
- `scripts/demo.sh up|loose|down <empty folder>`: the demo fixture (ten projects in three folders: a company, freelance clients, personal). `loose` takes the folders out and shows letters, for the "before" take.
- Takes: `herdr-app shot` of the window in a layout clone whose spaces block has the sidebar's
  whole height, cropped to the spaces block (`magick <shot> -crop 560x1015+0+110`, 2x pixels).
  Four takes: `before` (`demo.sh loose`; the header and the ten rows spliced, the folders of the
  machine left out), `after`, `folded` (fold Freelance and Personal; crop above whatever follows
  and pad with the panel color), `light` (the clone with `"theme": "paper"`).
- `demo/video/`: the HyperFrames composition (`index.html`, takes in `assets/`). The pointer is drawn.
  `npx hyperframes check`, then `npx hyperframes render -o renders/spacebar-demo.mp4`.
  Set `HYPERFRAMES_NO_TELEMETRY=1` to keep the CLI from reporting usage.
- `demo/banner-dark/`, `demo/banner-light/`: the 1280x640 banners, from `banner.template.html`
  (`npx hyperframes snapshot --at 0` in each) → `assets/banner-*.png`.
- GIF: `ffmpeg -i spacebar-demo.mp4 -vf "fps=15,scale=700:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" assets/demo.gif`.
- `contact-sheet.jpg`: one frame every 1.5 s, for review.

## Watch out

- `herdr-app shot` returns the last frame the window drew. A hidden or covered window draws
  nothing new: show it, then shoot until the frame shows the state you set (compare a pixel).
- Folder changes written to the folders file reach the sidebar on its next 15 s read.
- The takes must show only the demo folder: fold or crop away everything else.

## Music

"Chill Lofi Melody Loop 95 BPM" by holizna, https://freesound.org/people/holizna/sounds/629147/,
Creative Commons 0 (license read on that page on 2026-11-28; also in NOTICE). Found through the
Openverse API (`license=cc0`), no account; the page's HQ preview is the file used. It plays from frame 0
behind a lowpass at 350 Hz that creeps to 900 Hz (suspense) and opens to full range as the icons
sweep in at 6.4 s, with a lift under the end card and a 2.2 s fade out (`data-fx-chain` +
`data-automation` on the `<audio>`). About -19 LUFS muffled, -16 LUFS open.
