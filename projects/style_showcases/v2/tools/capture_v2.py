"""Render all 6 fresh pure-code Three.js style designs (Midnight Heist scene) + 3x2 sheet."""
import http.server, io, os, socketserver, threading
from PIL import Image
from playwright.sync_api import sync_playwright

WIDTH, HEIGHT = 1080, 1920
STYLES = ['popup', 'dollhouse', 'jar', 'cctv', 'boardgame', 'theater']

class QuietTCP(socketserver.TCPServer):
    allow_reuse_address = True
    def log_message(self, *args): pass

def main():
    out_dir = 'projects/style_showcases/v2/out'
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
    url = f'http://127.0.0.1:{port}/projects/style_showcases/v2/index.html'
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
            print(f'Saved {fp}')
            ims.append(im.resize((450, 800), Image.LANCZOS))
        browser.close()
    httpd.shutdown()

    cols, rows, gap = 3, 2, 16
    tw, th = 450, 800
    sheet = Image.new('RGB', (cols * tw + (cols + 1) * gap, rows * th + (rows + 1) * gap), (7, 9, 13))
    for i, im in enumerate(ims):
        sheet.paste(im, (gap + (i % cols) * (tw + gap), gap + (i // cols) * (th + gap)))
    sp = os.path.join(out_dir, 'six_styles_compare.jpg')
    sheet.save(sp, quality=95)
    print(f'Saved {sp}')

if __name__ == '__main__':
    main()
