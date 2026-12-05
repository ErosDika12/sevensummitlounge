> Note (v10, December 2026): the admin, database and booking form described below were removed. Content now lives in content/*.json; see README.md.

# Assets brief: photos, menu and motion

Status 29 Nov 2026. Instagram (@sevensummits.lounge) needs a login to show posts, reels and highlights, and the Google Maps place panel does not load without a session, so no photos or menu were collected automatically.

## 1. What to drop in the repo folder

| Folder | What |
|---|---|
| `/assets/photos/raw` | Every photo and video the owner published: Instagram posts, reels, highlights (the cupcake one, "Food", "Peak Beats"), and the owner's own uploads on the Google Maps listing. **Not** customer uploads. Original files, no screenshots if possible. |
| `/assets/menu` | Menu photos (Instagram posts or highlights, Google Maps "Menu" tab) or the PDF. |
| `/assets/video` | The Higgsfield clips from section 3, MP4, original quality. |
| `/assets/logo` | Vector logo (SVG, AI or PDF). |

When these arrive, the plan is:
1. Menu: transcribe into the admin in both languages. Anything not readable with 100% certainty gets `[CHECK]` in the name. Prices are entered only when legible; otherwise left empty.
2. Photos: crop and straighten, colour-correct, sharpen, AI upscale to at least 2400 px wide (Real-ESRGAN), export AVIF and WebP in responsive sizes. Content is never changed: no added food, people, objects or backgrounds.
3. Hero, story, gallery and dish photos are filled from the best shots.

## 2. Shot list (gaps to shoot or get from the owner)

Shoot in daylight, horizontal (3:2 or 16:9) unless noted, phone on 1x lens, no filters.

1. **Hero:** the riverside terrace from the river side, tables and water in frame, late afternoon. Also one vertical (4:5) version.
2. **Interior:** wide shot of the room with the climbing equipment on the walls; then 3 to 4 close-ups of individual pieces (ice axe, crampons, flags, summit photos).
3. **Story:** Mrika and Arianit's own expedition photos, ideally Mrika on a summit (Everest, 15 August 2019 if available). Ask for permission and photographer credit.
4. **Winter:** the warm inside room in winter, with guests' permission or empty.
5. **Dishes (4:5, top-down or 45°):** risotto, poached eggs with avocado, French toast, granola with Greek yogurt, llokuma, pizza, pasta arrabbiata, chicken salad, chicken with rice and peppers, mushroom fried rice.
6. **Drinks:** Peja draught beer being poured at the tap, strawberry mojito, coffee with visible steam.
7. **Evenings:** a Peak Beats night (DJ booth, lights), with permission of anyone recognisable.
8. **Team:** owners and staff together (only with their consent).

## 3. Higgsfield prompts (image-to-video, on our real photos only)

Settings for every clip: image-to-video from the real photo, 5 seconds, 1080p, 24 fps, motion strength low, camera static unless stated, no sound. Export MP4, then I convert to a looping MP4 and WebM under 3 MB with a poster frame.

Negative prompt for every clip:
`no new objects, no people appearing, no added food, no text, no logos, no morphing, no warping of furniture or faces, no camera shake, no lens flare, no color shift, no fast motion, no zoom`

**Clip 1: Hero, river behind the terrace** (source: hero terrace photo)
`The river behind the terrace flows gently from left to right, small natural ripples catching soft daylight. Leaves on the trees move slightly in a light breeze. Everything else in the frame stays completely still: tables, chairs, umbrellas and buildings do not move. Locked-off tripod shot, realistic, subtle, seamless loop.`

**Clip 2: Steam from coffee** (source: close-up of a coffee cup on a table)
`Thin wisps of steam rise slowly from the coffee cup and drift upward, then fade. The cup, saucer, table and background stay perfectly still. Static macro shot, natural window light, realistic, calm, seamless loop.`

**Clip 3: Light moving across the interior** (source: wide interior with climbing equipment)
`Soft afternoon sunlight shifts very slowly across the wall and the climbing equipment, as if a cloud passes outside. No objects move. The room stays exactly the same; only the light changes gently. Locked-off shot, realistic, seamless loop.`

**Clip 4: Slow drift over a dish** (source: 45° photo of the risotto or another real dish)
`A very slow, smooth camera push-in of a few centimetres toward the plate. The food does not change shape, no garnish is added, no steam is invented unless it is visible in the photo. Shallow depth of field stays as in the original. Realistic, calm, 5 seconds.`

**Clip 5: Draught beer at the tap** (source: photo of the Peja tap and a glass)
`Gentle movement of the foam settling in the glass of beer, tiny bubbles rising. The tap, bar and background stay still. Static shot, realistic bar lighting, seamless loop.`

Rule: if a clip shows anything that is not in the real photo (extra objects, changed faces, invented food), it is rejected.

## 4. How the hero video behaves

- The poster photo always renders first (fast loading).
- The muted loop is added on top only if the visitor has not asked for reduced motion and is not using data saver or a 2G connection.
- Upload in Admin > Foto ose video kryesore: MP4 and WebM, each under 3 MB.
