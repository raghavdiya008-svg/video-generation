"""Fast Headless Playwright -> FFmpeg 60fps MP4 exporter for Pure-Code Keyframe Animation."""
import argparse, http.server, io, os, socketserver, subprocess, threading, time
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

W, H = 1080, 1920
DURATION = 39.24

class QuietTCP(socketserver.TCPServer):
    allow_reuse_address = True
    def log_message(self, *args): pass

def main():
    p_arg = argparse.ArgumentParser()
    p_arg.add_argument('--qa', action='store_true')
    p_arg.add_argument('--render', action='store_true')
    p_arg.add_argument('--fps', type=int, default=60)
    p_arg.add_argument('--out', default='projects/rick_edison/keyframed_60fps/out/edison_pure_code_keyframed_60fps_9x16.mp4')
    args = p_arg.parse_args()

    os.makedirs('projects/rick_edison/keyframed_60fps/qa', exist_ok=True)
    os.makedirs(os.path.dirname(args.out) or '.', exist_ok=True)

    root = os.path.abspath('.')
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw): super().__init__(*a, directory=root, **kw)
        def log_message(self, *args): pass
        def guess_type(self, path):
            return 'application/javascript' if path.endswith(('.js', '.mjs')) else super().guess_type(path)
    httpd = QuietTCP(('127.0.0.1', 0), QuietHandler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{port}/projects/rick_edison/keyframed_60fps/index.html?capture=1'

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
        page.on('console', lambda m: print(f'[{m.type}] {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: print(f'[PAGEERROR] {e}'))
        page.goto(url, wait_until='networkidle', timeout=60000)
        page.wait_for_function('() => window.__READY__ === true', timeout=30000)
        stage = page.locator('#stage')

        if args.qa:
            # 12 keyframe beats + 4-pair motion proof sheet!
            times = [0.6, 1.44, 3.2, 7.15, 10.4, 11.9, 15.28, 17.58, 19.3, 22.8, 25.0, 27.1, 29.2, 35.42, 36.95]
            thumbs = []
            for i, ts in enumerate(times):
                page.evaluate(f'window.__renderAtTime({ts})')
                raw = stage.screenshot(type='jpeg', quality=90)
                thumbs.append(Image.open(io.BytesIO(raw)).resize((270, 480), Image.LANCZOS))
                print(f'QA {i+1}/{len(times)} t={ts:.2f}s')
            cols, rows = 5, 3
            sheet = Image.new('RGB', (cols * 270, rows * 480), (10, 12, 14))
            for i, im in enumerate(thumbs):
                sheet.paste(im, ((i % cols) * 270, (i // cols) * 480))
            sheet.save('projects/rick_edison/keyframed_60fps/qa/kf_qa_sheet.jpg', quality=92)
            print('Saved projects/rick_edison/keyframed_60fps/qa/kf_qa_sheet.jpg')

        if args.render:
            fps = args.fps
            total = int(round(DURATION * fps))
            cmd = [
                'ffmpeg', '-y',
                '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', str(fps), '-i', '-',
                '-i', 'projects/rick_edison/threejs/assets/audio/master.wav',
                '-vf', 'scale=in_range=full:out_range=tv',
                '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '18',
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
                proc.stdin.write(stage.screenshot(type='jpeg', quality=92))
                if f % 240 == 0 or f == total - 1:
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
