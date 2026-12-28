# Images

## README portal SVGs

Minimal vector portal banners embedded in `README.md` (Chinese default) and
`README.en.md` (English), generated deterministically from `site/content.mjs`
by `npm run generate:readme-svg` (check freshness with
`node scripts/generate-readme-svg.mjs --check`):

| File | Subject |
| --- | --- |
| [readme-portal-zh-light.svg](readme-portal-zh-light.svg) / [dark](readme-portal-zh-dark.svg) | MFCP web portal entry card (Chinese) |
| [readme-portal-en-light.svg](readme-portal-en-light.svg) / [dark](readme-portal-en-dark.svg) | MFCP web portal entry card (English) |
| [readme-tasks-zh-light.svg](readme-tasks-zh-light.svg) / [dark](readme-tasks-zh-dark.svg) | MFCP Task Plaza schematic card (Chinese) |
| [readme-tasks-en-light.svg](readme-tasks-en-light.svg) / [dark](readme-tasks-en-dark.svg) | MFCP Task Plaza schematic card (English) |

## Project illustrations

The English and Chinese READMEs share these named project illustrations:

| File | Subject |
| --- | --- |
| [zephyr.png](zephyr.png) | Zephyr development board with a project title |
| [linux.png](linux.png) | Linux kernel development |
| [yocto.png](yocto.png) | Yocto Project mountain landscape and embedded computer |
| [humanize.png](humanize.png) | Humanize coding, review and verification workflow |
| [qemu.png](qemu.png) | QEMU system emulation with a virtual development board and peripherals |

Created with the built-in image generation tool: Zephyr, Linux and Yocto Project
on 2026-10-21; Humanize on 2026-10-30; QEMU on 2026-11-06. These images illustrate learning topics
and contain no official project logos.

## References and prompts

Zephyr uses the [nRF52840 DK photograph from the Zephyr repository](https://github.com/zephyrproject-rtos/zephyr/blob/main/boards/nordic/nrf52840dk/doc/img/nrf52840dk_nrf52840.jpg).
Yocto Project uses the [official project overview](https://www.yoctoproject.org/about/project-overview/)
and its [blue mountain panorama](https://yocto.dev-lfprojects3.linuxfoundation.org/wp-content/uploads/sites/32/2023/10/hero-blue.jpg).
Both illustrations also use the project's soft 3D artwork as a style reference.

### Zephyr

> Create an editorial project card using image 1 as the real hardware reference
> from Zephyr community documentation (nRF52840 DK) and image 2 as the style
> reference. Title exactly "Zephyr", large bold dark-purple sans-serif at upper
> left, with 7% safe margins. Illustrate the actual reference board shape: wide
> blue rectangular PCB, long black pin headers, central ICs, four buttons toward
> the lower right, USB connectors. Preserve recognizable board proportions,
> simplify fine silkscreen rather than invent labels. Soft studio 3D
> illustration, pale ivory background and subtle purple accent ribbons; board
> in lower right with space around title. 3:2 landscape. No other text, no extra
> logos or watermarks.

### Linux

> Edit this project illustration to include the exact title "Linux". Preserve
> the existing 3D subject, ivory background, palette, lighting, and landscape
> 3:2 proportions. Make room in the upper left by subtly reducing and
> repositioning the illustration if needed. Add "Linux" in large bold clean
> sans-serif typography in dark navy blue, aligned upper left with generous
> 7% edge margins. Title must be easily readable at 400px image width. Keep
> all artwork clear of the title. No additional text, no official logos, no
> watermark. Consistent editorial project card style.

### Yocto Project

> Create an editorial project card using image 1, the Yocto Project official
> website blue mountain panorama, as the visual reference and image 2 only for
> the soft 3D illustration quality. Title exactly "Yocto Project", large bold
> dark-navy sans-serif at upper left with 7% margins, clearly legible at 400px
> width. Feature layered blue mountain silhouettes fading into a pale
> ivory-blue sky, echoing the reference. In the lower right foreground place a
> modest embedded computer with a few translucent blue modular software tiles,
> harmoniously integrated and smaller than the landscape. Restrained blue and
> teal palette. Polished soft illustrated rendering, 3:2 landscape, generous
> breathing room. No other text, no official logo, no watermark.

### Humanize

The [official Humanize overview](https://humanfia.ai/projects/humanize) supplies
the coding, review and verification theme. The illustration shares the existing
project cards' soft 3D style and 3:2 landscape proportions.

> Use case: stylized-concept. Asset type: project illustration for an open-source
> contributor program README, matching a series of polished soft 3D editorial
> project cards. Create a landscape 3:2 image, 1536 by 1024 pixels. Pale ivory
> studio background, soft diffuse lighting, gentle realistic shadows, restrained
> teal, sage and lime-green accents, dark navy details. In the lower-right and
> center, show a compact sculpted terminal console with two translucent rounded
> software panels: one contains abstract code lines, the other contains review
> marks. A small verification tile with a checkmark sits nearby, connected by a
> subtle curved translucent ribbon suggesting coordinated coding agents. Keep
> the subject cohesive and spacious, like a premium product illustration, not a
> technical diagram. Add the exact title "Humanize" in large bold clean dark-navy
> sans-serif type at the upper left, with generous 7% edge margins, clearly
> readable at 400px image width. Keep the illustration clear of the title. No
> other readable text, no official logos, no mascots, no watermark. Opaque
> background.

### QEMU

The [Process Mission QEMU repository](https://github.com/processmission/qemu)
supplies the board and SoC modeling theme. The illustration uses the same
soft 3D style and 3:2 landscape proportions as the other project cards.

> Use case: stylized-concept. Asset type: editorial project illustration for an
> open-source contributor program README, matching a series of soft 3D editorial
> project cards. Create one new landscape 3:2 bitmap image, 1536 by 1024 pixels.
> Pale ivory studio background, soft diffuse lighting, gentle realistic shadows,
> restrained warm orange and muted blue accents, dark navy details. In the
> lower-right and center show a small sculpted computer displaying a simple
> miniature virtual development board inside its screen, with a few neatly
> arranged processor and peripheral components beside the computer. Convey
> system emulation and board/SoC modeling as a cohesive premium product
> illustration. This is illustrative artwork, not a diagram: no arrows, no
> labeled architecture, no flowchart. Place the exact title "QEMU" in large bold
> clean dark-navy sans-serif type at the upper left, with generous 7% edge margins,
> readable at 400px image width. Keep the illustration clear of the title. No
> other readable text, no official logos, no mascots, no watermark. Opaque
> background.
