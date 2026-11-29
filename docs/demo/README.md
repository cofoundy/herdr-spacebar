# Demo media: how it was made and how to make it again

- `story.md`: the beats and the captions (the words of the video).
- `scripts/demo.sh up|down <empty folder>`: the demo fixture (three projects, one "Example" folder).
- Takes: `herdr-app shot` of the window while the fixture is up, cropped to the spaces block
  (`magick <shot> -crop 560x370+0+110`, 2x pixels). Four takes: `letters` (put
  `{"atlas-web": false, "hello": false}` in `mods/spacebar/icons.json`), `icons`, `folded`
  (fold "Example"; keep only the top 145 px and pad with the panel color so nothing below shows),
  `light` (a layout clone with `"theme": "paper"`).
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

Not in yet: the licensed catalog of `/media-use` needs a HeyGen sign-in. When a track is added,
write its title, source and license here and in NOTICE.
