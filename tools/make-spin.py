"""
Make 360° spin frames for the cultchick site.

From turntable photos (a folder of JPG/PNG shot in order, one full turn):
    python tools/make-spin.py serum --photos "C:/shoot/serum"

From a video of one full turn (turntable clip, or a 360° orbit made in Google Flow):
    python tools/make-spin.py serum --video serum-360.mp4
    python tools/make-spin.py serum --video serum-360.mp4 --start 0.5 --end 8.2   # trim to exactly one turn

Writes img/spin/<product>/01.webp … NN.webp (default 36 frames, 1000 px).
Product must be one of: cleanser, serum, spf. Needs Pillow; --video also needs ffmpeg on PATH.
"""
import argparse, glob, os, shutil, subprocess, sys, tempfile
from PIL import Image, ImageChops, ImageOps

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('product', choices=['cleanser', 'serum', 'spf'])
src = ap.add_mutually_exclusive_group(required=True)
src.add_argument('--photos', help='folder of photos, in shooting order')
src.add_argument('--video', help='video of exactly one full turn')
ap.add_argument('--frames', type=int, default=36, help='frames to export (24–72, default 36)')
ap.add_argument('--size', type=int, default=1000, help='output height and width in px (default 1000)')
ap.add_argument('--start', type=float, help='video: second where the turn starts')
ap.add_argument('--end', type=float, help='video: second where the turn ends')
ap.add_argument('--reverse', action='store_true', help='flip the turning direction')
ap.add_argument('--no-whiten', action='store_true', help='keep the original background instead of making it pure white')
ap.add_argument('--quality', type=int, default=82, help='WebP quality (default 82)')
a = ap.parse_args()

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, 'img', 'spin', a.product)
tmp = None

if a.video:
    if not shutil.which('ffmpeg'):
        sys.exit('ffmpeg was not found on PATH. Install it, or export the video as photos and use --photos.')
    if not os.path.isfile(a.video):
        sys.exit(f'Video not found: {a.video}')
    tmp = tempfile.mkdtemp(prefix='spin-')
    cmd = ['ffmpeg', '-loglevel', 'error']
    if a.start is not None: cmd += ['-ss', str(a.start)]
    cmd += ['-i', a.video]
    if a.end is not None: cmd += ['-t', str(a.end - (a.start or 0))]
    target = os.path.join(tmp, 'f%05d.png')
    # newer ffmpeg uses -fps_mode, older builds only know -vsync
    if subprocess.run(cmd + ['-fps_mode', 'passthrough', target]).returncode != 0:
        if subprocess.run(cmd + ['-vsync', '0', target]).returncode != 0:
            sys.exit('ffmpeg could not read that video.')
    files = sorted(glob.glob(os.path.join(tmp, '*.png')))
else:
    files = sorted(f for f in glob.glob(os.path.join(a.photos, '*')) if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff')))

if len(files) < a.frames:
    sys.exit(f'Only {len(files)} images found; need at least {a.frames}. Lower --frames or shoot more angles.')
# pick evenly spaced frames across one turn (the last frame is skipped because it equals the first)
step = len(files) / a.frames
pick = [files[int(i * step)] for i in range(a.frames)]
if a.reverse: pick = pick[:1] + pick[1:][::-1]

imgs = [ImageOps.exif_transpose(Image.open(f)).convert('RGB') for f in pick]
bg = imgs[0].getpixel((4, 4))

# one crop box for every frame, so the product never jumps: union of all product areas, squared, with padding
box = None
for im in imgs:
    diff = ImageChops.difference(im, Image.new('RGB', im.size, bg)).convert('L').point(lambda v: 255 if v > 28 else 0)
    b = diff.getbbox()
    if b: box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
W, H = imgs[0].size
if box is None: box = (0, 0, W, H)
cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
side = max(box[2] - box[0], box[3] - box[1]) * 1.12
crop = (int(cx - side / 2), int(cy - side / 2), int(cx + side / 2), int(cy + side / 2))

def whiten(im):
    # divide by the background colour so the studio backdrop becomes pure white (blends into the site)
    r, g, b = [max(1, c) for c in bg]
    return Image.merge('RGB', [ch.point(lambda v, k=k: min(255, int(v * 255 / k))) for ch, k in zip(im.split(), (r, g, b))])

os.makedirs(out, exist_ok=True)
for old in glob.glob(os.path.join(out, '*.webp')): os.remove(old)
for i, im in enumerate(imgs):
    fr = Image.new('RGB', (crop[2] - crop[0], crop[3] - crop[1]), bg)
    fr.paste(im, (-crop[0], -crop[1]))
    if not a.no_whiten: fr = whiten(fr)
    fr = fr.resize((a.size, a.size), Image.LANCZOS)
    fr.save(os.path.join(out, f'{i + 1:02d}.webp'), 'WEBP', quality=a.quality, method=6)
if tmp: shutil.rmtree(tmp, ignore_errors=True)

kb = sum(os.path.getsize(f) for f in glob.glob(os.path.join(out, '*.webp'))) // 1024
print(f'Wrote {a.frames} frames to img/spin/{a.product}/ ({kb} KB total).')
if a.frames != 36:
    print(f'Now set  {a.product}:{{n:{a.frames}}}  in js/spin.js')
