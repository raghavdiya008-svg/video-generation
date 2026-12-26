"""Fast surgical range patch for Three.js MP4 (re-renders only specified frames & splices cleanly)."""
import functools, http.server, os, socketserver, subprocess, threading, time
from playwright.sync_api import sync_playwright

WIDTH, HEIGHT, FPS = 1080, 1920, 30
T_START, T_END = 9.933333, 12.933333  # frames 298..387 (90 frames)
SRC_MP4 = "projects/roblox/v1_arcane_climax/out/roblox_arcane_climax_threejs_9x16.mp4"
PATCH_MP4 = "projects/roblox/v1_arcane_climax/out/_patch_seg.mp4"
OUT_MP4 = "projects/roblox/v1_arcane_climax/out/_patched_full.mp4"

class QuietTCP(socketserver.TCPServer):
    allow_reuse_address = True
    def log_message(self, *args): pass

def main():
    root = os.path.abspath('.')
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw): super().__init__(*a, directory=root, **kw)
        def log_message(self, *args): pass
        def guess_type(self, path):
            return 'application/javascript' if path.endswith(('.js', '.mjs')) else super().guess_type(path)
    httpd = QuietTCP(('127.0.0.1', 0), QuietHandler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    url = f'http://127.0.0.1:{port}/projects/roblox/v1_arcane_climax/index.html?capture=1'
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=[
            '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl',
            '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'
        ])
        page = browser.new_page(viewport={'width': WIDTH, 'height': HEIGHT}, device_scale_factor=1)
        page.goto(url, wait_until='networkidle', timeout=60000)
        page.wait_for_function('() => window.__READY__ === true', timeout=30000)
        stage = page.locator('#stage')

        # Quick verify two stills first
        for lbl, ts in [('shot11', 10.45), ('shot12', 11.95)]:
            page.evaluate(f'window.__renderAtTime({ts})')
            stage.screenshot(path=f'projects/roblox/v1_arcane_climax/qa/patch_{lbl}.jpg', type='jpeg', quality=90)

        f0 = 298
        f1 = 388
        cmd = [
            'ffmpeg', '-y',
            '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', str(FPS), '-i', '-',
            '-vf', 'scale=in_range=full:out_range=tv',
            '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '20',
            '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709',
            '-color_primaries', 'bt709', '-color_trc', 'bt709', '-an', PATCH_MP4
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)
        t0 = time.time()
        for f in range(f0, f1):
            ts = f / FPS
            page.evaluate(f'window.__renderAtTime({ts:.5f})')
            proc.stdin.write(stage.screenshot(type='jpeg', quality=93))
            if (f - f0) % 30 == 0:
                print(f'patch frame {f}/{f1} ({ts:.2f}s)', flush=True)
        proc.stdin.close()
        rc = proc.wait()
        print(f'patch encoded rc={rc} in {time.time()-t0:.1f}s')
        browser.close()
    httpd.shutdown()

    # Splice video frames cleanly + keep original exact master audio!
    subprocess.run([
        'ffmpeg', '-y',
        '-i', SRC_MP4,
        '-i', PATCH_MP4,
        '-i', 'projects/roblox/v1_arcane_climax/assets/audio/master.wav',
        '-filter_complex',
        '[0:v]trim=start_frame=0:end_frame=298,setpts=PTS-STARTPTS[v0];'
        '[1:v]setpts=PTS-STARTPTS[v1];'
        '[0:v]trim=start_frame=388:end_frame=600,setpts=PTS-STARTPTS[v2];'
        '[v0][v1][v2]concat=n=3:v=1:a=0[vout]',
        '-map', '[vout]', '-map', '2:a',
        '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '20',
        '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709',
        '-color_primaries', 'bt709', '-color_trc', 'bt709',
        '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
        '-movflags', '+faststart', '-shortest', OUT_MP4
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.replace(OUT_MP4, SRC_MP4)
    if os.path.exists(PATCH_MP4):
        os.remove(PATCH_MP4)
    print(f'Patched {SRC_MP4} cleanly!')

if __name__ == '__main__':
    main()
