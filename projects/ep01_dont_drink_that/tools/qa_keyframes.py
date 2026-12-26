"""Capture 12 key storytelling frames across Episode 1 into a 4x3 QA contact sheet."""
import http.server, io, os, socketserver, threading
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

W, H = 1080, 1920
KEYS = [
    (0.95, '0.95s HOOK FLY'),
    (4.20, '4.20s FREEZE'),
    (5.75, '5.75s LAND DROP'),
    (7.05, '7.05s PIANO'),
    (8.10, '8.10s BUS'),
    (10.25, '10.25s GOOSE'),
    (14.20, '14.20s MOE 47'),
    (19.67, '19.67s GLITCH TOWER'),
    (25.05, '25.05s POLAROID'),
    (26.80, '26.80s BLANK SISTER'),
    (36.35, '36.35s MUG TURN'),
    (38.10, '38.10s RED CAP LOOP'),
]

class QuietTCP(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    def log_message(self, *args): pass

def main():
    os.makedirs('projects/ep01_dont_drink_that/out', exist_ok=True)
    root = os.path.abspath('.')
    class Hdl(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw): super().__init__(*a, directory=root, **kw)
        def log_message(self, *a): pass
        def guess_type(self, p): return 'application/javascript' if p.endswith(('.js', '.mjs')) else super().guess_type(p)

    httpd = QuietTCP(('127.0.0.1', 0), Hdl)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{port}/projects/ep01_dont_drink_that/index.html?qa=1'

    tw, th = 270, 480
    sheet = Image.new('RGB', (tw * 4 + 30, th * 3 + 20), (14, 16, 20))
    draw = ImageDraw.Draw(sheet)

    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        page = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
        page.on('console', lambda m: print(f'[{m.type}] {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: print(f'[PAGEERROR] {e}'))
        page.goto(url, wait_until='networkidle', timeout=60000)
        page.wait_for_function('() => window.__READY__ === true', timeout=30000)
        for i, (t, label) in enumerate(KEYS):
            page.evaluate(f'() => window.__EP01__.renderAt({t})')
            raw = page.locator('#stage').screenshot(type='jpeg', quality=90)
            im = Image.open(io.BytesIO(raw)).resize((tw, th), Image.LANCZOS)
            col, row = i % 4, i // 4
            ox, oy = col * (tw + 10), row * (th + 10)
            sheet.paste(im, (ox, oy))
            draw.rectangle([ox + 4, oy + 4, ox + 195, oy + 28], fill=(0, 0, 0))
            draw.text((ox + 10, oy + 10), label, fill=(255, 220, 120))
        b.close()
    httpd.shutdown()
    out = 'projects/ep01_dont_drink_that/out/ep01_qa_sheet.jpg'
    sheet.save(out, quality=92)
    print(f'Saved {out}')

if __name__ == '__main__':
    main()
