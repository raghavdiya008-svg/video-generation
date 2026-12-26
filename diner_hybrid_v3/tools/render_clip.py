"""Render 4-second (96 frames @ 24fps) 1080x1920 H.264 MP4 clip from Diner Hybrid V3."""
import http.server, io, os, socketserver, subprocess, threading, time
from PIL import Image
from playwright.sync_api import sync_playwright

W, H = 1080, 1920
FPS = 24
DURATION = 4.0
FRAMES = int(FPS * DURATION)  # 96 frames = exact 4.0s

class QuietTCP(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    def log_message(self, *args): pass

def main():
    os.makedirs('diner_hybrid_v3/out', exist_ok=True)
    out_mp4 = 'diner_hybrid_v3/out/diner_hybrid_v3_clip.mp4'
    sheet_jpg = 'diner_hybrid_v3/out/clip_contact_sheet.jpg'
    root = os.path.abspath('.')

    class Hdl(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw): super().__init__(*a, directory=root, **kw)
        def log_message(self, *a): pass
        def guess_type(self, p): return 'application/javascript' if p.endswith(('.js', '.mjs')) else super().guess_type(p)

    httpd = QuietTCP(('127.0.0.1', 0), Hdl)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{port}/diner_hybrid_v3/index.html?clip=1'

    ff = subprocess.Popen(
        [
            'ffmpeg', '-y',
            '-f', 'image2pipe',
            '-vcodec', 'mjpeg',
            '-framerate', str(FPS),
            '-i', '-',
            '-c:v', 'libx264',
            '-pix_fmt', 'yuv420p',
            '-crf', '18',
            '-preset', 'medium',
            '-movflags', '+faststart',
            out_mp4,
        ],
        stdin=subprocess.PIPE,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    sample_frames = []
    sample_indices = {0, FRAMES // 3, (2 * FRAMES) // 3, FRAMES - 1}
    t0 = time.time()

    with sync_playwright() as p:
        b = p.chromium.launch(
            headless=True,
            args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
        )
        page = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
        page.goto(url, wait_until='networkidle', timeout=60000)
        page.wait_for_function('() => window.__READY__ === true', timeout=30000)

        for idx in range(FRAMES):
            t = idx / FPS
            page.evaluate(f'() => window.__SCENE_HOOKS__.update({t:.5f})')
            raw = page.locator('#stage').screenshot(type='jpeg', quality=92)
            ff.stdin.write(raw)
            if idx in sample_indices:
                sample_frames.append((t, Image.open(io.BytesIO(raw)).resize((270, 480), Image.LANCZOS)))
            if (idx + 1) % 24 == 0:
                print(f'Rendered {idx + 1}/{FRAMES} frames ({time.time() - t0:.1f}s)', flush=True)
        b.close()

    ff.stdin.close()
    rc = ff.wait()
    httpd.shutdown()
    if rc != 0:
        raise RuntimeError(f'ffmpeg failed with exit code {rc}')

    sheet = Image.new('RGB', (270 * 4 + 24, 480), (10, 12, 16))
    for i, (_, im) in enumerate(sample_frames):
        sheet.paste(im, (i * 278, 0))
    sheet.save(sheet_jpg, quality=92)
    size_mb = os.path.getsize(out_mp4) / (1024 * 1024)
    print(f'Done! Saved {out_mp4} ({size_mb:.2f} MB) & {sheet_jpg} in {time.time() - t0:.1f}s')

if __name__ == '__main__':
    main()
