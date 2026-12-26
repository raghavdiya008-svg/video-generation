"""Fast 6-worker parallel renderer for Episode 1 ('Don't Drink That') -> 1080x1920 MP4 + -14 LUFS audio."""
import concurrent.futures, http.server, os, shutil, socketserver, subprocess, threading, time
from playwright.sync_api import sync_playwright

W, H = 1080, 1920
FPS = 24
DURATION = 39.28
FRAMES = int(round(FPS * DURATION))  # 943 frames
WORKERS = 2
FRAME_DIR = 'projects/ep01_dont_drink_that/out/_frames'

class QuietTCP(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    def log_message(self, *args): pass

def render_chunk(args):
    wid, indices, url = args
    time.sleep(wid * 2.5)  # stagger Chromium/SwiftShader startup so no worker times out
    done = 0
    with sync_playwright() as p:
        b = p.chromium.launch(
            headless=True,
            args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
        )
        page = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
        page.goto(url, wait_until='networkidle', timeout=120000)
        page.wait_for_function('() => window.__READY__ === true', timeout=120000)
        for idx in indices:
            out_p = f'{FRAME_DIR}/f_{idx:04d}.jpg'
            if os.path.exists(out_p) and os.path.getsize(out_p) > 2000:
                done += 1
                continue
            t = idx / FPS
            page.evaluate(f'() => window.__EP01__.renderAt({t:.5f})')
            page.locator('#stage').screenshot(path=out_p, type='jpeg', quality=90)
            done += 1
            if done % 25 == 0:
                print(f'[W{wid}] {done}/{len(indices)} frames done', flush=True)
        b.close()
    return done

def main():
    os.makedirs(FRAME_DIR, exist_ok=True)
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
    url = f'http://127.0.0.1:{port}/projects/ep01_dont_drink_that/index.html?fast=1'

    t0 = time.time()
    all_idx = [i for i in range(FRAMES) if not (os.path.exists(f'{FRAME_DIR}/f_{i:04d}.jpg') and os.path.getsize(f'{FRAME_DIR}/f_{i:04d}.jpg') > 2000)]
    chunks = [all_idx[i::WORKERS] for i in range(WORKERS)]
    print(f'Resuming: {FRAMES - len(all_idx)} already saved, rendering remaining {len(all_idx)} across {WORKERS} workers...', flush=True)
    with concurrent.futures.ProcessPoolExecutor(max_workers=WORKERS) as ex:
        totals = list(ex.map(render_chunk, [(i, ch, url) for i, ch in enumerate(chunks)]))
    httpd.shutdown()
    print(f'All {sum(totals)} frames rendered in {time.time() - t0:.1f}s! Encoding MP4...', flush=True)

    subprocess.run([
        'ffmpeg', '-y',
        '-framerate', str(FPS),
        '-i', f'{FRAME_DIR}/f_%04d.jpg',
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
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    mb = os.path.getsize(out_mp4) / (1024 * 1024)
    shutil.rmtree(FRAME_DIR, ignore_errors=True)
    print(f'SUCCESS! {out_mp4} ({mb:.2f} MB) total {time.time() - t0:.1f}s', flush=True)

if __name__ == '__main__':
    main()
