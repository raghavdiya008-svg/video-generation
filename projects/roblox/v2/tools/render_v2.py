"""Headless Playwright + SwiftShader renderer for roblox_v2 (1080x1920, yuv420p tv bt709 +faststart)."""
import argparse, functools, http.server, io, os, socketserver, subprocess, threading, time
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

W, H = 1080, 1920

def start_server(root_dir):
    class QuietTCP(socketserver.TCPServer):
        allow_reuse_address = True
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=root_dir, **kw)
        def log_message(self, *args): pass
        def guess_type(self, path):
            if path.endswith('.js') or path.endswith('.mjs'):
                return 'application/javascript'
            return super().guess_type(path)
    httpd = QuietTCP(('127.0.0.1', 0), QuietHandler)
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, httpd.server_address[1]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--audio', default='', help='Path to WAV/MP3 audio track')
    ap.add_argument('--duration', type=float, default=20.0)
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--qa', action='store_true')
    ap.add_argument('--render', action='store_true')
    ap.add_argument('--out', default='projects/roblox/v2/out/roblox_v2_9x16.mp4')
    args = ap.parse_args()

    os.makedirs('projects/roblox/v2/qa', exist_ok=True)
    os.makedirs(os.path.dirname(args.out) or '.', exist_ok=True)

    # Serve workspace root so node_modules/three and v1_arcane_climax assets resolve cleanly
    root_dir = os.path.abspath('.')
    httpd, port = start_server(root_dir)
    url = f'http://127.0.0.1:{port}/projects/roblox/v2/index.html?capture=1'
    print(f'Serving {url}')

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=[
                '--use-gl=angle',
                '--use-angle=swiftshader',
                '--enable-webgl',
                '--enable-unsafe-swiftshader',
                '--ignore-gpu-blocklist',
                '--disable-dev-shm-usage',
            ],
        )
        page = browser.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
        page.on('console', lambda m: print(f'[CONSOLE {m.type}] {m.text}') if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: print(f'[PAGEERR] {e}'))
        page.goto(url, wait_until='networkidle', timeout=60000)
        page.wait_for_function('() => window.__READY__ === true', timeout=30000)
        stage = page.locator('#stage')

        if args.qa:
            times = [0.4, 1.4, 2.3, 3.6, 4.8, 6.2, 8.8, 10.4, 11.8, 13.2, 14.3, 19.6]
            thumbs = []
            t0 = time.time()
            for idx, ts in enumerate(times):
                page.evaluate(f'window.__renderAtTime({ts})')
                im = Image.open(io.BytesIO(stage.screenshot(type='jpeg', quality=92))).resize((270, 480), Image.LANCZOS)
                ImageDraw.Draw(im).text((10, 10), f'{ts:.2f}s', fill=(255, 255, 255))
                thumbs.append(im)
                print(f'QA {idx+1}/{len(times)} t={ts:.2f}s', flush=True)
            sheet = Image.new('RGB', (4 * 270, 3 * 480), (10, 14, 22))
            for i, im in enumerate(thumbs):
                sheet.paste(im, ((i % 4) * 270, (i // 4) * 480))
            sheet.save('projects/roblox/v2/qa/v2_qa_sheet.jpg', quality=92)
            print(f'Saved projects/roblox/v2/qa/v2_qa_sheet.jpg ({(time.time()-t0)/len(times):.2f}s/frame)')

        if args.render:
            if not args.audio or not os.path.exists(args.audio):
                raise SystemExit(f'Missing audio file: {args.audio}')
            total = int(round(args.duration * args.fps))
            cmd = [
                'ffmpeg', '-y',
                '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', str(args.fps), '-i', '-',
                '-i', args.audio,
                '-vf', 'scale=in_range=full:out_range=tv',
                '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '18',
                '-pix_fmt', 'yuv420p', '-color_range', 'tv',
                '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
                '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
                '-movflags', '+faststart', '-shortest',
                args.out,
            ]
            proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)
            t0 = time.time()
            for f in range(total):
                ts = f / args.fps
                page.evaluate(f'window.__renderAtTime({ts:.5f})')
                proc.stdin.write(stage.screenshot(type='jpeg', quality=93))
                if f % 60 == 0 or f == total - 1:
                    dt = time.time() - t0
                    rate = (f + 1) / max(dt, 0.001)
                    eta = (total - f - 1) / max(rate, 0.001)
                    print(f'  frame {f+1}/{total} ({ts:.2f}s) | {rate:.2f} fps | ETA {eta:.0f}s', flush=True)
            proc.stdin.close()
            rc = proc.wait()
            print(f'Done rc={rc}, elapsed={time.time()-t0:.1f}s -> {args.out}')

        browser.close()
    httpd.shutdown()

if __name__ == '__main__':
    main()
