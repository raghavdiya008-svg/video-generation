"""Render full Episode 1 ('Don't Drink That') 39.28s 1080x1920 MP4 with mastered -14 LUFS audio."""
import http.server, os, socketserver, subprocess, threading, time
from playwright.sync_api import sync_playwright

W, H = 1080, 1920
FPS = 24
DURATION = 39.28
FRAMES = int(round(FPS * DURATION))  # 943 frames

class QuietTCP(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    def log_message(self, *args): pass

def main():
    os.makedirs('projects/ep01_dont_drink_that/out', exist_ok=True)
    audio_wav = 'projects/ep01_dont_drink_that/audio/final_master.wav'
    out_mp4 = 'projects/ep01_dont_drink_that/out/ep01_dont_drink_that.mp4'
    root = os.path.abspath('.')

    class Hdl(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw): super().__init__(*a, directory=root, **kw)
        def log_message(self, *a): pass
        def guess_type(self, p): return 'application/javascript' if p.endswith(('.js', '.mjs')) else super().guess_type(p)

    httpd = QuietTCP(('127.0.0.1', 0), Hdl)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{port}/projects/ep01_dont_drink_that/index.html?render=1'

    ff = subprocess.Popen(
        [
            'ffmpeg', '-y',
            '-f', 'image2pipe',
            '-vcodec', 'mjpeg',
            '-framerate', str(FPS),
            '-i', '-',
            '-i', audio_wav,
            '-c:v', 'libx264',
            '-pix_fmt', 'yuv420p',
            '-crf', '18',
            '-preset', 'medium',
            '-c:a', 'aac',
            '-b:a', '192k',
            '-shortest',
            '-movflags', '+faststart',
            out_mp4,
        ],
        stdin=subprocess.PIPE,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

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
            page.evaluate(f'() => window.__EP01__.renderAt({t:.5f})')
            raw = page.locator('#stage').screenshot(type='jpeg', quality=88)
            ff.stdin.write(raw)
            if (idx + 1) % 30 == 0 or idx + 1 == FRAMES:
                elapsed = time.time() - t0
                rate = (idx + 1) / max(0.1, elapsed)
                eta = (FRAMES - idx - 1) / max(0.01, rate)
                print(f'Frame {idx + 1}/{FRAMES} ({elapsed:.0f}s elapsed, ~{eta:.0f}s left)', flush=True)
        b.close()

    ff.stdin.close()
    rc = ff.wait()
    httpd.shutdown()
    if rc != 0:
        raise RuntimeError(f'ffmpeg failed with exit code {rc}')

    mb = os.path.getsize(out_mp4) / (1024 * 1024)
    print(f'SUCCESS! {out_mp4} ({mb:.2f} MB) in {time.time() - t0:.1f}s')

if __name__ == '__main__':
    main()
