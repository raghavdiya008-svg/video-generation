"""Mix uploaded ElevenLabs voice track with frame-synced procedural SFX,
ambient golden-hour bed (cut dead on 'Your sister.'), loudness master (-14 LUFS),
and export per-frame RMS lip-sync envelope JSON for Episode 1."""
import json, subprocess
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
FPS = 24
BASE = 'projects/ep01_dont_drink_that/audio'

subprocess.run([
    'ffmpeg', '-y', '-i', f'{BASE}/voice_raw.mp3',
    '-ar', str(SR), '-ac', '2', f'{BASE}/voice_48k.wav', '-loglevel', 'error'
], check=True)

voice, sr = sf.read(f'{BASE}/voice_48k.wav', dtype='float32')
N = len(voice)
dur = N / SR
print(f'Voice loaded: {dur:.3f}s ({N} samples @ {SR}Hz)')

# Speaker segments (exact from waveform analysis) for per-character lip-sync
PIP_SEGS = [
    (0.20, 0.56), (0.80, 1.24), (1.44, 2.68),
    (5.44, 6.24),
    (11.48, 11.82), (12.00, 13.10),
    (15.40, 17.44),
    (21.50, 24.10),
    (24.76, 25.44),
    (34.10, 35.16),
    (37.65, 38.60),
]
MOE_SEGS = [
    (3.76, 4.78),
    (6.72, 7.52), (7.82, 8.52), (9.00, 9.42), (9.52, 10.90),
    (13.66, 14.86),
    (17.98, 19.44), (20.00, 20.98),
    (26.32, 27.26),
    (27.98, 29.96), (30.54, 31.38), (31.74, 33.04),
    (35.98, 36.98),
]

mono = voice.mean(axis=1)
frames_total = int(np.ceil(dur * FPS)) + 1
hop = SR // FPS
pip_env, moe_env = [], []
for f in range(frames_total):
    t = f / FPS
    s0 = max(0, f * hop - hop // 4)
    s1 = min(N, f * hop + hop + hop // 4)
    rms = float(np.sqrt(np.mean(mono[s0:s1] ** 2))) if s1 > s0 else 0.0
    val = min(1.0, max(0.0, (rms - 0.012) / 0.115))
    in_pip = any(a <= t <= b for a, b in PIP_SEGS)
    in_moe = any(a <= t <= b for a, b in MOE_SEGS)
    pip_env.append(round(val if in_pip else 0.0, 3))
    moe_env.append(round(val if in_moe else 0.0, 3))

with open(f'{BASE}/envelope.json', 'w') as fp:
    json.dump({'fps': FPS, 'duration': dur, 'pip': pip_env, 'moe': moe_env}, fp)
print(f'Exported envelope.json ({frames_total} frames)')

sfx = np.zeros((N, 2), dtype=np.float32)

def add(t0, sig, gain=1.0, pan=0.0):
    i0 = int(t0 * SR)
    if i0 >= N: return
    L = min(len(sig), N - i0)
    if L <= 0: return
    s = sig[:L].astype(np.float32) * gain
    gl = np.sqrt(0.5 * (1.0 - pan))
    gr = np.sqrt(0.5 * (1.0 + pan))
    sfx[i0:i0+L, 0] += s * gl
    sfx[i0:i0+L, 1] += s * gr

def lp(sig, fc): return sosfilt(butter(4, fc / (SR / 2), 'low', output='sos'), sig)
def bp(sig, f1, f2): return sosfilt(butter(3, [f1 / (SR / 2), f2 / (SR / 2)], 'band', output='sos'), sig)
def hp(sig, fc): return sosfilt(butter(3, fc / (SR / 2), 'high', output='sos'), sig)
def env_ad(n, a=0.01, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(1.0, t / max(1e-4, a)) * np.exp(-t / max(1e-4, d))

rng = np.random.default_rng(42)

# 1. Flying whoosh (0.0 -> 0.75s)
n = int(0.75 * SR); t = np.arange(n) / SR
whoosh = bp(rng.standard_normal(n), 300, 1800) * np.sin(np.pi * np.clip(t / 0.75, 0, 1)) ** 1.4
add(0.0, whoosh, 0.22, -0.35)

# 2. Growing ominous piano-shadow low drone (0.0 -> 3.6s)
n = int(3.7 * SR); t = np.arange(n) / SR
drone = (np.sin(2 * np.pi * 65.4 * t) + 0.5 * np.sin(2 * np.pi * 98.0 * t)) * (t / 3.7) ** 1.3 * np.exp(-np.maximum(0, t - 3.0) * 3.0)
add(0.0, drone, 0.14, 0.0)

# 3. Freeze tick (4.78s) + asphalt drop thud (5.28s)
n = int(0.08 * SR); t = np.arange(n) / SR
tick = np.sin(2 * np.pi * np.linspace(1800, 420, n) * t) * np.exp(-t * 48)
add(4.78, tick, 0.18, -0.25)

n = int(0.32 * SR); t = np.arange(n) / SR
thud = (np.sin(2 * np.pi * np.linspace(135, 42, n) * t) * np.exp(-t * 14) + 0.25 * lp(rng.standard_normal(n), 400) * np.exp(-t * 25))
add(5.28, thud, 0.34, -0.35)

# 4. FLASHBACK #1 — Piano crash dissonant chord (6.80s)
n = int(0.68 * SR); t = np.arange(n) / SR
p_freqs = [110.0, 116.5, 164.8, 233.1, 277.2, 349.2, 466.2]
piano = sum(np.sin(2 * np.pi * f * t) * (1.0 / (1 + i * 0.25)) for i, f in enumerate(p_freqs))
piano = lp(piano, 2400) * env_ad(n, 0.005, 0.26)
piano += 0.28 * lp(rng.standard_normal(n), 900) * env_ad(n, 0.003, 0.06)
add(6.80, piano, 0.22, -0.1)

# 5. FLASHBACK #2 — City bus horn + Doppler zoom (7.84s)
n = int(0.58 * SR); t = np.arange(n) / SR
f_drop = np.linspace(1.03, 0.90, n)
horn = (np.sin(2 * np.pi * 220 * f_drop * t) + 0.7 * np.sin(2 * np.pi * 277 * f_drop * t) + 0.45 * np.sin(2 * np.pi * 440 * f_drop * t))
horn = np.tanh(horn * 1.4) * np.sin(np.pi * np.clip(t / 0.58, 0, 1)) ** 0.5
bus_wh = bp(rng.standard_normal(n), 220, 1200) * np.sin(np.pi * np.clip(t / 0.58, 0, 1)) ** 1.2
add(7.84, horn * 0.65 + bus_wh * 0.35, 0.16, 0.15)

# 6. FLASHBACK #3 — Angry cartoon goose HONK (10.08s)
n = int(0.36 * SR); t = np.arange(n) / SR
f0 = 330 + 180 * np.exp(-t * 14) - 60 * t
phase = 2 * np.pi * np.cumsum(f0) / SR
honk = np.sign(np.sin(phase)) * 0.4 + np.sin(phase * 2) * 0.4 + np.sin(phase * 3) * 0.3
honk = bp(honk, 450, 2600) * env_ad(n, 0.015, 0.14)
add(10.08, honk, 0.24, -0.15)
add(10.30, honk * 0.78, 0.20, 0.10)

# 7. Reality glitch static/zap on green tower flicker (19.50s)
n = int(0.34 * SR); t = np.arange(n) / SR
glitch = hp(rng.standard_normal(n), 1800) * (np.sin(t * 210) > 0).astype(float)
zap = np.sin(2 * np.pi * np.linspace(1400, 180, n) * t) * env_ad(n, 0.005, 0.12)
add(19.50, glitch * 0.55 + zap * 0.45, 0.22, 0.0)

# 8. Polaroid paper flick (24.22s)
n = int(0.14 * SR); t = np.arange(n) / SR
snap = hp(rng.standard_normal(n), 1200) * env_ad(n, 0.006, 0.045)
add(24.22, snap, 0.22, 0.25)

# 9. Macro Mug-Turn sub-bass reveal boom (35.42s)
n = int(1.35 * SR); t = np.arange(n) / SR
boom = np.sin(2 * np.pi * np.linspace(92, 34, n) * t) * env_ad(n, 0.012, 0.55)
add(35.42, boom, 0.42, 0.0)

# 10. Loop piano shadow surge + rewind flash whoosh (37.00 -> 37.65s)
n = int(0.68 * SR); t = np.arange(n) / SR
rev = bp(rng.standard_normal(n), 280, 2600) * (t / 0.68) ** 2.2
add(37.00, rev, 0.30, -0.2)
n = int(0.18 * SR); t = np.arange(n) / SR
pop = np.sin(2 * np.pi * np.linspace(180, 48, n) * t) * env_ad(n, 0.004, 0.07)
add(37.55, pop, 0.32, 0.0)

# ====== SUBTLE GOLDEN-HOUR AMBIENT BED (CUT DEAD at 26.20 -> 28.05s on 'Your sister.'!) ======
bed = np.zeros((N, 2), dtype=np.float32)
tt = np.arange(N) / SR
chords = [
    [174.61, 220.00, 261.63, 329.63],
    [164.81, 196.00, 246.94, 293.66],
    [146.83, 174.61, 220.00, 261.63],
    [130.81, 164.81, 196.00, 246.94],
]
chord_len = 4.2
pad = np.zeros(N, dtype=np.float32)
for ci in range(int(np.ceil(dur / chord_len))):
    c_notes = chords[ci % len(chords)]
    i0 = int(ci * chord_len * SR)
    L = min(int(chord_len * SR), N - i0)
    if L <= 0: break
    ct = np.arange(L) / SR
    fade = np.sin(np.pi * np.clip(ct / chord_len, 0, 1)) ** 0.35
    ch = sum(np.sin(2 * np.pi * f * ct) + 0.18 * np.sin(4 * np.pi * f * ct) for f in c_notes) / len(c_notes)
    pad[i0:i0+L] += ch * fade

pad = lp(pad, 680)
dark_mask = np.clip((tt - 28.05) / 0.8, 0, 1)
pad_dark = np.sin(2 * np.pi * 110.0 * tt) * 0.45 + np.sin(2 * np.pi * 130.81 * tt) * 0.35 + np.sin(2 * np.pi * 164.81 * tt) * 0.25
pad_mix = pad * (1.0 - dark_mask * 0.72) + lp(pad_dark, 460) * dark_mask * 0.65

air = bp(rng.standard_normal(N), 180, 900) * 0.08
bed_mono = (pad_mix * 0.068 + air * 0.035)

# HARD SILENCE CUT right on "Your sister." (26.20s -> 28.05s)
sil_mask = np.ones(N, dtype=np.float32)
i_s0 = int(26.20 * SR); i_s1 = int(26.26 * SR)
i_e0 = int(28.00 * SR); i_e1 = int(28.45 * SR)
sil_mask[i_s0:i_s1] = np.linspace(1, 0, i_s1 - i_s0)
sil_mask[i_s1:i_e0] = 0.0
sil_mask[i_e0:i_e1] = np.linspace(0, 1, i_e1 - i_e0)
sil_mask[int((dur - 0.12) * SR):] *= np.linspace(1, 0, N - int((dur - 0.12) * SR))

speech_env = np.convolve(np.abs(mono), np.ones(int(0.12 * SR)) / int(0.12 * SR), mode='same')
duck = 1.0 - 0.48 * np.clip(speech_env / 0.08, 0, 1)

bed[:, 0] = bed_mono * sil_mask * duck
bed[:, 1] = bed_mono * sil_mask * duck

mix = voice * 1.0 + sfx * 0.85 + bed * 1.0
peak = np.max(np.abs(mix))
if peak > 0.96:
    mix *= 0.94 / peak

sf.write(f'{BASE}/mix_pre_lufs.wav', mix, SR, subtype='PCM_24')
subprocess.run([
    'ffmpeg', '-y', '-i', f'{BASE}/mix_pre_lufs.wav',
    '-af', 'loudnorm=I=-14:TP=-1.2:LRA=11',
    '-ar', str(SR), '-ac', '2',
    f'{BASE}/final_master.wav', '-loglevel', 'error'
], check=True)
print(f'Mastered {BASE}/final_master.wav (-14 LUFS)')
