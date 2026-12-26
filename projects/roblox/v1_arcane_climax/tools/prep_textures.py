"""Convert black-background JPG VFX images into clean alpha-transparent PNGs."""
import numpy as np
from PIL import Image
import os

os.makedirs("projects/roblox/v1_arcane_climax/assets/tex", exist_ok=True)

def black_to_alpha(src_path, dst_path, low=18, high=210, boost_sat=1.0, tint=None):
    im = Image.open(src_path).convert("RGB")
    arr = np.asarray(im, dtype=np.float32)
    lum = np.max(arr, axis=2)
    alpha = np.clip((lum - low) / (high - low), 0.0, 1.0)
    # Soft gamma so rings glow crisply without grey boxes
    alpha = np.power(alpha, 0.85)
    rgb = arr.copy()
    if tint is not None:
        gray = lum[..., None] / 255.0
        t = np.array(tint, dtype=np.float32)[None, None, :]
        # Mix original hues with target tint strongly while preserving white core
        core = np.clip((lum[..., None] - 180.0) / 75.0, 0.0, 1.0)
        rgb = t * np.power(gray, 0.75) * (1.0 - core * 0.55) + 255.0 * (core * 0.55)
    # Un-premultiply slightly so edges don't go dark
    out = np.zeros((arr.shape[0], arr.shape[1], 4), dtype=np.uint8)
    out[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    out[..., 3] = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)
    Image.fromarray(out, "RGBA").save(dst_path)
    print(f"Saved {dst_path} ({out.shape[1]}x{out.shape[0]})")

# Keep original colors + generate gold/cyan/violet variants for the 16-circle array
black_to_alpha("projects/roblox/v1_arcane_climax/assets/magic_circle.jpg", "projects/roblox/v1_arcane_climax/assets/tex/circle_orig.png", low=14, high=185)
black_to_alpha("projects/roblox/v1_arcane_climax/assets/magic_circle.jpg", "projects/roblox/v1_arcane_climax/assets/tex/circle_gold.png", low=14, high=185, tint=(255, 200, 92))
black_to_alpha("projects/roblox/v1_arcane_climax/assets/magic_circle.jpg", "projects/roblox/v1_arcane_climax/assets/tex/circle_cyan.png", low=14, high=185, tint=(92, 226, 255))
black_to_alpha("projects/roblox/v1_arcane_climax/assets/magic_circle.jpg", "projects/roblox/v1_arcane_climax/assets/tex/circle_violet.png", low=14, high=185, tint=(198, 138, 255))
black_to_alpha("projects/roblox/v1_arcane_climax/assets/ground_crack.jpg", "projects/roblox/v1_arcane_climax/assets/tex/ground_crack_orange.png", low=18, high=190, tint=(255, 138, 52))
black_to_alpha("projects/roblox/v1_arcane_climax/assets/sparkle.jpg", "projects/roblox/v1_arcane_climax/assets/tex/sparkle.png", low=12, high=165)

# Also check center-cropped circle alpha masks so no square edge ever bleeds
for name in ["circle_orig", "circle_gold", "circle_cyan", "circle_violet"]:
    p = f"projects/roblox/v1_arcane_climax/assets/tex/{name}.png"
    im = Image.open(p).convert("RGBA")
    arr = np.asarray(im, dtype=np.float32)
    h, w = arr.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    rr = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    vign = np.clip((0.99 - rr) / 0.08, 0.0, 1.0)
    arr[..., 3] *= vign
    Image.fromarray(arr.astype(np.uint8), "RGBA").save(p)

print("All VFX textures prepared.")
