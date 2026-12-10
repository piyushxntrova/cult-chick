# 360° product spin: how to add the frames

The site already has the 360° viewer built in. Click a bottle in "Tap a bottle" on the home page, use **Meet the serum · 360°**, or use **View in 360°** on a product page. Until a product's frames are added, the viewer shows the normal product photo with a drag-to-tilt effect.

## 1. Shoot (one afternoon)

- **Turntable:** a manual or motorised one. A lazy Susan with 36 marks, one every 10°, also works.
- **Camera:** on a tripod, at the bottle's label height. Lock focus, exposure and white balance.
- **Background:** plain white or light grey sweep. Use soft, even light from both sides and avoid hard reflections on the glass.
- **Placement:** put the bottle exactly in the centre of the turntable so it doesn't wobble as it turns.
- **Shots:** 36 photos, one every 10°, a full turn. Use 24 for a lighter page or 72 for extra-smooth spins.
- **Products:** shoot the cleanser, serum and sunscreen. The box is optional.

You can also use a video instead of photos: film one slow full turn, or generate a 360° orbit video in Google Flow. Check that any AI video keeps the label text sharp and correct.

## 2. Make the frames

From the project folder:

```
python tools/make-spin.py serum    --photos "C:/shoot/serum"
python tools/make-spin.py cleanser --photos "C:/shoot/cleanser"
python tools/make-spin.py spf      --video  "C:/shoot/spf-360.mp4" --start 0.4 --end 8.0
```

The script picks 36 evenly spaced frames and crops them all the same way, so the bottle never jumps. It makes the background pure white so it blends into the site, and saves `img/spin/<product>/01.webp … 36.webp`. That's roughly 1–2 MB per product.

Options: `--frames 24`, `--size 800`, `--reverse` if it turns the wrong way, `--no-whiten`. If you export a number other than 36, change `n` for that product at the top of `js/spin.js`.

## 3. Done

Reload the site. The viewer finds the frames automatically, shows a loading ring while they download, then spins on its own until the visitor drags it.
