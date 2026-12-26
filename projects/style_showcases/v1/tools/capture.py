"""Render 1 full-res frame for each of the 3 pure-code Three.js styles + side-by-side sheet."""
import http.server, io, os, socketserver, threading
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

WIDTH, HEIGHT = 1080, 1920
STYLES = ['folio', 'blueprint', 'noir']

class QuietTCP(socketserver.TCPServer):
    allow_reuse_address = True
    def log_message(self, *args): pass

def main():
    out_dir = 'projects/style_showcases/v1/out'
    os.makedirs(out_dir, exist_ok=True)
    root_dir = os.path.abspath('.')

    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw): super().__init__(*a, directory=root_dir, **kw)
        def log_message(self, *args): pass
        def guess_type(self, path):
            if path.endswith(('.js', '.mjs')): return 'application/javascript'
            return super().guess_type(path)

    httpd = QuietTCP(('127.0.0.1', 0), QuietHandler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{port}/projects/style_showcases/v1/index.html'
    print(f'Serving {url}')

    ims = []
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

        for name in STYLES:
            page.evaluate(f"window.__renderStyle('{name}')")
            raw = stage.screenshot(type='jpeg', quality=95)
            im = Image.open(io.BytesIO(raw))
            fp = os.path.join(out_dir, f'style_{name}.jpg')
            im.save(fp, quality=95)
            print(f'Saved {fp} ({im.size})')
            ims.append(im.resize((540, 960), Image.LANCZOS))
        browser.close()
    httpd.shutdown()

    # Build clean 3-up side-by-side comparison sheet
    gap = 18
    sheet = Image.new('RGB', (len(ims) * 540 + (len(ims) + 1) * gap, 960 + gap * 2), (8, 10, 14))
    for i, im in enumerate(ims):
        sheet.paste(im, (gap + i * (540 + gap), gap))
    sheet_path = os.path.join(out_dir, 'three_styles_compare.jpg')
    sheet.save(sheet_path, quality=95)
    print(f'Saved {sheet_path}')

if __name__ == '__main__':
    main()
