"""Fetch real CC0 Poly Haven HDRI, 1K PBR textures, and 1K glTF props into diner_v2_real_assets/assets/."""
import json, os, urllib.request

UA = {'User-Agent': 'AntigravityAssetFetcher/1.0'}
BASE = 'diner_v2_real_assets/assets'

def get_json(url):
    req = urllib.request.Request(url, headers=UA)
    return json.loads(urllib.request.urlopen(req, timeout=25).read().decode())

def download(url, dest):
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r, open(dest, 'wb') as f:
        f.write(r.read())
    print(f'  OK {dest} ({os.path.getsize(dest)//1024} KB)')

def fetch_hdri(asset_id):
    print(f'[HDRI] {asset_id}')
    data = get_json(f'https://api.polyhaven.com/files/{asset_id}')
    info = data['hdri']['1k']['hdr']
    download(info['url'], f'{BASE}/hdri/{asset_id}_1k.hdr')

def fetch_texture(asset_id):
    print(f'[TEX] {asset_id}')
    data = get_json(f'https://api.polyhaven.com/files/{asset_id}')
    out_dir = f'{BASE}/tex/{asset_id}'
    for key in ['Diffuse', 'nor_gl', 'Rough']:
        if key not in data:
            continue
        fmt_dict = data[key]['1k']
        ext = 'jpg' if 'jpg' in fmt_dict else 'png'
        url = fmt_dict[ext]['url']
        download(url, f'{out_dir}/{key.lower()}.{ext}')

def fetch_model(asset_id):
    print(f'[MODEL] {asset_id}')
    data = get_json(f'https://api.polyhaven.com/files/{asset_id}')
    gltf_info = data['gltf']['1k']['gltf']
    out_dir = f'{BASE}/models/{asset_id}'
    # Main .gltf file
    gltf_name = os.path.basename(gltf_info['url'])
    download(gltf_info['url'], f'{out_dir}/{gltf_name}')
    # Include all .bin & texture dependencies cleanly at relative paths!
    for rel_path, inc in gltf_info.get('include', {}).items():
        download(inc['url'], f'{out_dir}/{rel_path}')

def main():
    fetch_hdri('belfast_sunset_puresky')
    for tid in ['weathered_planks', 'brick_wall_001', 'asphalt_02']:
        fetch_texture(tid)
    for mid in ['potted_plant_01', 'potted_plant_02', 'GreenChair_01', 'WoodenTable_01', 'street_lamp_01', 'planter_box_01', 'metal_trash_can']:
        try:
            fetch_model(mid)
        except Exception as e:
            print(f'  SKIP {mid}: {e}')
    print('DONE fetching Poly Haven CC0 assets!')

if __name__ == '__main__':
    main()
