"""Headless Playwright + Chromium Three.js exporter with QA contact sheet & direct FFmpeg pipe."""
import argparse, functools, http.server, io, os, socketserver, subprocess, sys, threading, time
from PIL import Image
from playwright.sync_api import sync_playwright

WIDTH = 1080
HEIGHT = 1920
DURATION = 20.0

def start_static_server(root_dir):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root_dir)
    class QuietTCP(socketserver.TCPServer):
        allow_reuse_address = True
        def log_message(self, *args): pass
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=root_dir, **kw)
        def log_message(self, *args): pass
        def guess_type(self, path):
            if path.endswith('.js') or path.endswith('.mjs'):
                return 'application/javascript'
            return super().guess_type(path)
    httpd = QuietTCP(('127.0.0.1', 0), QuietHandler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--qa', action='store_true', help='Capture 12 keyframe QA contact sheet')
    parser.add_argument('--render', action='store_true', help='Render full 1080x1920 30fps MP4 with audio')
    parser.add_argument('--fps', type=int, default=30)
    parser.add_argument('--out', default='projects/roblox/v1_arcane_climax/out/roblox_arcane_climax_threejs_9x16.mp4')
    args = parser.parse_args()

    os.makedirs('projects/roblox/v1_arcane_climax/qa', exist_ok=True)
    os.makedirs(os.path.dirname(args.out) or '.', exist_ok=True)

    root_dir = os.path.abspath('.')
    httpd, port = start_static_server(root_dir)
    url = f'http://127.0.0.1:{port}/projects/roblox/v1_arcane_climax/index.html?capture=1'
    print(f'Serving {root_dir} on {url}')

    with sync_playwright() as p:
        # Try hardware/ANGLE first; fallback cleanly to SwiftShader if headless GPU unavailable
        browser = p.chromium.launch(
            headless=True,
            args=[
                '--use-gl=angle',
                '--use-angle=swiftshader',
                '--enable-webgl',
                '--enable-unsafe-swiftshader',
                '--ignore-gpu-blocklist',
                '--disable-dev-shm-usage',
            ]
        )
        page = browser.new_page(viewport={'width': WIDTH, 'height': HEIGHT}, device_scale_factor=1)
        errors = []
        page.on('console', lambda msg: print(f'[CONSOLE {msg.type}] {msg.text}') if msg.type in ('error', 'warning') else None)
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.goto(url, wait_until='networkidle', timeout=60000)
        page.wait_for_function('() => window.__READY__ === true', timeout=30000)
        if errors:
            print('PAGE ERRORS:', errors)

        stage = page.locator('#stage')

        if args.qa:
            times = [0.35, 1.35, 2.25, 3.55, 4.55, 5.25, 6.30, 7.60, 8.80, 13.20, 14.20, 17.50, 18.08, 18.85, 19.65]
            thumbs = []
            t0 = time.time()
            for idx, ts in enumerate(times):
                page.evaluate(f'window.__renderAtTime({ts})')
                raw = stage.screenshot(type='jpeg', quality=90)
                im = Image.open(io.BytesIO(raw)).resize((270, 480), Image.LANCZOS)
                thumbs.append(im)
                print(f'QA frame {idx+1}/{len(times)} t={ts:.2f}s captured')
            elapsed = time.time() - t0
            print(f'Avg frame render+capture: {elapsed/len(times):.3f}s/frame')
            cols, rows = 5, 3
            sheet = Image.new('RGB', (cols * 270, rows * 480), (12, 16, 24))
            for i, im in enumerate(thumbs):
                sheet.paste(im, ((i % cols) * 270, (i // cols) * 480))
            sheet.save('projects/roblox/v1_arcane_climax/qa/threejs_qa_sheet.jpg', quality=92)
            print('Saved projects/roblox/v1_arcane_climax/qa/threejs_qa_sheet.jpg')

        if args.render:
            fps = args.fps
            total_frames = int(round(DURATION * fps))
            audio_path = 'projects/roblox/v1_arcane_climax/assets/audio/master.wav'
            cmd = [
                'ffmpeg', '-y',
                '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', str(fps), '-i', '-',
                '-i', audio_path,
                '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '18',
                '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
                '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
                '-movflags', '+faststart', '-shortest',
                args.out
            ]
            print(f'Rendering {total_frames} frames @ {fps}fps -> {args.out}')
            proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)
            t0 = time.time()
            for f in range(total_frames):
                ts = f / fps
                page.evaluate(f'window.__renderAtTime({ts:.5f})')
                jpg = stage.screenshot(type='jpeg', quality=93)
                proc.stdin.write(jpg)
                if f % 60 == 0 or f == total_frames - 1:
                    dt = time.time() - t0
                    rate = (f + 1) / max(dt, 0.001)
                    eta = (total_frames - f - 1) / max(rate, 0.001)
                    print(f'  frame {f+1}/{total_frames} ({ts:.2f}s) | {rate:.2f} fps | ETA {eta:.1f}s', flush=True)
            proc.stdin.close()
            rc = proc.wait()
            print(f'FFmpeg finished rc={rc}, total={time.time()-t0:.1f}s')

        browser.close()
    httpd.shutdown()

if __name__ == '__main__':
    main()
