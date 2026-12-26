"""Headless Playwright + Chromium Three.js exporter for Rick's Clips Edison reel."""
import argparse, http.server, io, os, socketserver, subprocess, threading, time
from PIL import Image
from playwright.sync_api import sync_playwright

WIDTH, HEIGHT = 1080, 1920
DURATION = 39.24

class QuietTCP(socketserver.TCPServer):
    allow_reuse_address = True
    def log_message(self, *args): pass

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--qa', action='store_true')
    parser.add_argument('--render', action='store_true')
    parser.add_argument('--fps', type=int, default=30)
    parser.add_argument('--out', default='projects/rick_edison/threejs/out/rick_edison_threejs_9x16.mp4')
    args = parser.parse_args()

    os.makedirs('projects/rick_edison/threejs/qa', exist_ok=True)
    os.makedirs(os.path.dirname(args.out) or '.', exist_ok=True)

    root_dir = os.path.abspath('.')  # serves /node_modules/three and /rick_edison/
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw): super().__init__(*a, directory=root_dir, **kw)
        def log_message(self, *args): pass
        def guess_type(self, path):
            if path.endswith(('.js', '.mjs')): return 'application/javascript'
            return super().guess_type(path)
    httpd = QuietTCP(('127.0.0.1', 0), QuietHandler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{port}/projects/rick_edison/threejs/index.html?capture=1'
    print(f'Serving {url}')

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=[
            '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl',
            '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'
        ])
        page = browser.new_page(viewport={'width': WIDTH, 'height': HEIGHT}, device_scale_factor=1)
        page.on('console', lambda m: print(f'[{m.type}] {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: print(f'[PAGEERROR] {e}'))
        page.goto(url, wait_until='networkidle', timeout=60000)
        page.wait_for_function('() => window.__READY__ === true', timeout=30000)
        stage = page.locator('#stage')

        if args.qa:
            times = [0.5, 1.8, 3.2, 6.2, 10.4, 11.8, 14.5, 15.6, 19.3, 22.8, 25.0, 27.1, 30.2, 34.4, 37.8]
            thumbs = []
            t0 = time.time()
            for i, ts in enumerate(times):
                page.evaluate(f'window.__renderAtTime({ts})')
                raw = stage.screenshot(type='jpeg', quality=94)
                thumbs.append(Image.open(io.BytesIO(raw)).resize((270, 480), Image.LANCZOS))
                print(f'QA {i+1}/{len(times)} t={ts:.2f}s')
            print(f'Avg: {(time.time()-t0)/len(times):.3f}s/frame')
            cols, rows = 5, 3
            sheet = Image.new('RGB', (cols * 270, rows * 480), (10, 12, 14))
            for i, im in enumerate(thumbs):
                sheet.paste(im, ((i % cols) * 270, (i // cols) * 480))
            sheet.save('projects/rick_edison/threejs/qa/qa_sheet.jpg', quality=94)
            print('Saved projects/rick_edison/threejs/qa/qa_sheet.jpg')
            before_path = 'projects/rick_edison/threejs/qa/qa_sheet_before.jpg'
            if os.path.exists(before_path):
                before_im = Image.open(before_path)
                # Build side-by-side comparison on 4 hero frames (study hook, setup, edison lab, magnet payoff)
                picks = [(0, 0), (2, 0), (4, 1), (4, 2)]
                tw, th = 270, 480
                comp = Image.new('RGB', (len(picks) * tw, 2 * th), (10, 12, 14))
                for idx, (cx, cy) in enumerate(picks):
                    crop_b = before_im.crop((cx * tw, cy * th, (cx + 1) * tw, (cy + 1) * th))
                    crop_a = sheet.crop((cx * tw, cy * th, (cx + 1) * tw, (cy + 1) * th))
                    comp.paste(crop_b, (idx * tw, 0))
                    comp.paste(crop_a, (idx * tw, th))
                comp.save('projects/rick_edison/threejs/qa/before_after_compare.jpg', quality=94)
                print('Saved projects/rick_edison/threejs/qa/before_after_compare.jpg')

        if args.render:
            fps = args.fps
            total = int(round(DURATION * fps))
            cmd = [
                'ffmpeg', '-y',
                '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', str(fps), '-i', '-',
                '-i', 'projects/rick_edison/threejs/assets/audio/master.wav',
                '-vf', 'scale=in_range=full:out_range=tv',
                '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '17',
                '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709',
                '-color_primaries', 'bt709', '-color_trc', 'bt709',
                '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
                '-movflags', '+faststart', '-shortest',
                args.out
            ]
            print(f'Rendering {total} frames @ {fps}fps -> {args.out}')
            proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)
            t0 = time.time()
            for f in range(total):
                ts = f / fps
                page.evaluate(f'window.__renderAtTime({ts:.5f})')
                proc.stdin.write(stage.screenshot(type='jpeg', quality=96))
                if f % 60 == 0 or f == total - 1:
                    dt = time.time() - t0
                    rate = (f + 1) / max(dt, 0.001)
                    eta = (total - f - 1) / max(rate, 0.001)
                    print(f'  frame {f+1}/{total} ({ts:.2f}s) | {rate:.2f} fps | ETA {eta:.1f}s', flush=True)
            proc.stdin.close()
            rc = proc.wait()
            print(f'FFmpeg rc={rc} total={time.time()-t0:.1f}s')

        browser.close()
    httpd.shutdown()

if __name__ == '__main__':
    main()
