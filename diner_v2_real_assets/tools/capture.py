"""Capture 1080x1920 V2 real-asset diner shot + 3-way compare (Reference | Old V1 Boxes | New V2 Poly Haven!)."""
import http.server, io, os, socketserver, threading
from PIL import Image
from playwright.sync_api import sync_playwright

W, H = 1080, 1920
REF = r"C:\Users\dksha\.gemini\antigravity\brain\a7685ffd-c585-4292-a1d7-03fa3f52d93a\.user_uploaded\media_1798207695973_cf62d3b4.jpg"
V1 = r"diner_style_test/out/ours_1080x1920.jpg"

class QuietTCP(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    def log_message(self, *args): pass

def main():
    os.makedirs('diner_v2_real_assets/out', exist_ok=True)
    root = os.path.abspath('.')
    class Hdl(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw): super().__init__(*a, directory=root, **kw)
        def log_message(self, *a): pass
        def guess_type(self, p): return 'application/javascript' if p.endswith(('.js', '.mjs')) else super().guess_type(p)

    httpd = QuietTCP(('127.0.0.1', 0), Hdl)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{port}/diner_v2_real_assets/index.html'

    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        page = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
        page.on('console', lambda m: print(f'[{m.type}] {m.text}') if m.type == 'error' else None)
        page.on('response', lambda r: print(f'[HTTP {r.status}] {r.url}') if r.status >= 400 else None)
        page.on('pageerror', lambda e: print(f'[PAGEERROR] {e}'))
        page.goto(url, wait_until='networkidle', timeout=90000)
        page.wait_for_function('() => window.__READY__ === true', timeout=60000)
        raw = page.locator('#stage').screenshot(type='jpeg', quality=95)
        b.close()
    httpd.shutdown()

    v2 = Image.open(io.BytesIO(raw))
    v2.save('diner_v2_real_assets/out/v2_1080x1920.jpg', quality=95)

    tw, th, gap = 460, 818, 14
    ref_im = Image.open(REF).resize((tw, th), Image.LANCZOS)
    v2_im = v2.resize((tw, th), Image.LANCZOS)
    if os.path.exists(V1):
        v1_im = Image.open(V1).resize((tw, th), Image.LANCZOS)
        comp = Image.new('RGB', (tw * 3 + gap * 4, th + gap * 2), (10, 12, 16))
        comp.paste(ref_im, (gap, gap))
        comp.paste(v1_im, (gap * 2 + tw, gap))
        comp.paste(v2_im, (gap * 3 + tw * 2, gap))
    else:
        comp = Image.new('RGB', (tw * 2 + gap * 3, th + gap * 2), (10, 12, 16))
        comp.paste(ref_im, (gap, gap))
        comp.paste(v2_im, (gap * 2 + tw, gap))
    comp.save('diner_v2_real_assets/out/compare_ref_v1_v2.jpg', quality=95)
    print('Saved v2_1080x1920.jpg & compare_ref_v1_v2.jpg')

if __name__ == '__main__':
    main()
