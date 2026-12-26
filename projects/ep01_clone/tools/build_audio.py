"""Build synced sitcom SFX + warm subtle pizzicato bed + hallway reverb on Mom lines -> master.wav (-14 LUFS)."""
import json, math, os, subprocess, wave
import numpy as np

SR = 48000
VO_PATH = "projects/ep01_clone/assets/audio/vo.wav"
OUT_RAW = "projects/ep01_clone/assets/audio/mix_raw.wav"
OUT_MASTER = "projects/ep01_clone/assets/audio/master.wav"

def read_wav(path):
    with wave.open(path, "rb") as w:
        sr = w.getframerate(); ch = w.getnchannels()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    if ch == 2:
        x = x.reshape(-1, 2)
    else:
        x = np.stack([x, x], axis=1)
    return x, sr

def add(buf, t_sec, sig, gain=1.0, pan=0.0):
    i0 = int(t_sec * SR)
    if i0 < 0:
        sig = sig[-i0:]; i0 = 0
    if i0 >= len(buf):
        return
    n = min(len(sig), len(buf) - i0)
    if sig.ndim == 1:
        lg = math.cos((pan + 1) * math.pi / 4) * gain
        rg = math.sin((pan + 1) * math.pi / 4) * gain
        buf[i0:i0+n, 0] += sig[:n] * lg
        buf[i0:i0+n, 1] += sig[:n] * rg
    else:
        buf[i0:i0+n] += sig[:n] * gain

# ---- Procedural Crisp Sitcom Foley ----
def sfx_plate_slide(dur=0.42, amp=0.35):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(1)
    n = rng.normal(0, 1, len(t))
    # Ceramic high-mid scrape resonance + subtle ring
    band = np.convolve(n, np.array([1, -1.2, 0.5, -0.3]), mode="same")
    ring = np.sin(2*np.pi*1880*t) * 0.08 * np.exp(-t*8)
    env = np.sin(np.pi * t / dur) ** 0.8
    return (band * 0.45 + ring) * env * amp

def sfx_sticker_slap(dur=0.14, amp=0.46):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    pop = np.sin(2*np.pi*(220 - 110*t/dur)*t) * np.exp(-t*38)
    crisp = np.random.default_rng(2).normal(0, 1, len(t)) * np.exp(-t*55) * 0.55
    return (pop + crisp) * amp

def sfx_toaster_ding(dur=0.95, amp=0.42):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Bright vintage chrome toaster bell ding!
    s = (np.sin(2*np.pi*2180*t) * 0.65 +
         np.sin(2*np.pi*4385*t) * 0.25 * np.exp(-t*5) +
         np.sin(2*np.pi*6620*t) * 0.12 * np.exp(-t*9))
    return s * np.minimum(t/0.003, 1.0) * np.exp(-t*3.6) * amp

def sfx_whoosh(dur=0.34, f0=320, f1=1950, amp=0.36):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(3)
    n = np.convolve(rng.normal(0, 1, len(t)), np.ones(9)/9, mode="same")
    freq = np.linspace(f0, f1, len(t))
    tone = np.sin(2*np.pi*np.cumsum(freq)/SR) * 0.08
    env = np.sin(np.pi * t / dur) ** 1.3
    return (n * 1.4 + tone) * env * amp

def sfx_laptop_fail(dur=0.52, amp=0.32):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Two soft comedic descending buzzer tones
    f = np.where(t < 0.22, 235.0, 178.0)
    sq = np.tanh(np.sin(2*np.pi*np.cumsum(f)/SR) * 2.5)
    env = np.where(t < 0.22, np.exp(-t*4), np.exp(-(t-0.22)*5))
    return sq * env * amp

def sfx_clone_pop(dur=0.22, base=380, amp=0.28):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    f = base * (1 + 1.15 * np.exp(-t*22))
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t*18) * amp

def sfx_clock_rewind(dur=0.32, amp=0.32):
    """Crisp soft mechanical clock-tick rewind cue for '15 MINUTES EARLIER'."""
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    out = np.zeros_like(t)
    for k, tc in enumerate([0.02, 0.10, 0.18, 0.24]):
        dt = np.maximum(0, t - tc)
        mask = t >= tc
        tick = np.sin(2*np.pi*(1250 + k*180)*dt) * np.exp(-dt*75) * mask
        out += tick * (0.65 + 0.1 * k)
    return out * amp

def sfx_toaster_pop(dur=0.22, amp=0.38):
    """Crisp mechanical spring ka-chunk right with the chrome toaster bell ding!"""
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    clunk = np.sin(2*np.pi*(180 - 95*t/dur)*t) * np.exp(-t*34)
    spring = np.sin(2*np.pi*920*t) * np.exp(-t*28) * 0.35
    return (clunk + spring) * amp

def sfx_arm_snap(dur=0.14, amp=0.34):
    """Short snappy fabric-flick accent for synchronized 4-clone point."""
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    n = np.random.default_rng(19).normal(0, 1, len(t))
    hp = np.convolve(n, np.array([1, -0.9]), mode="same")
    env = np.sin(np.pi * t / dur) ** 1.4
    return hp * env * amp

def sfx_lid_rattle(dur=0.26, amp=0.28):
    """Subtle hollow plastic Tupperware lid clack inside drawer."""
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    s1 = np.sin(2*np.pi*520*t) * np.exp(-t*36)
    dt2 = np.maximum(0, t - 0.08)
    s2 = np.sin(2*np.pi*640*dt2) * np.exp(-dt2*42) * (t >= 0.08)
    return (s1 + s2 * 0.7) * amp

def sfx_drawer_slide(dur=0.45, amp=0.44):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(7)
    scrape = np.convolve(rng.normal(0, 1, len(t)), np.ones(16)/16, mode="same")
    thud = np.sin(2*np.pi*96*np.maximum(0, t-0.32)) * np.exp(-np.maximum(0, t-0.32)*28) * (t >= 0.32)
    env = np.sin(np.pi * np.minimum(1, t/0.36)) ** 0.7
    return (scrape * 0.9 * env + thud * 1.4) * amp

def sfx_crust_rip(dur=0.28, amp=0.45):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(9)
    # Crisp fibrous bread tear!
    n = rng.normal(0, 1, len(t))
    crackle = np.abs(np.sin(2*np.pi*34*t)) * np.convolve(n, np.array([1, -0.8]), mode="same")
    env = np.sin(np.pi * t / dur) ** 0.9
    return crackle * env * amp

def sfx_end_thump(dur=0.45, amp=0.62):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    f = 42 + 88 * np.exp(-t*26)
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t*9.5) * amp

def synth_comedy_bed(total_dur):
    """Warm cozy plucked pizzicato sitcom pulse (ducks cleanly + cuts to silence before punchlines!)"""
    n_tot = int(total_dur * SR)
    out = np.zeros((n_tot, 2), dtype=np.float32)
    bpm = 114.0
    beat = 60.0 / bpm
    # Playful C-major / A-minor sneaky sitcom walking pluck notes
    notes = [261.63, 329.63, 392.00, 329.63, 220.00, 261.63, 329.63, 293.66,
             174.61, 220.00, 261.63, 220.00, 196.00, 246.94, 293.66, 246.94]
    n_beats = int(total_dur / beat) + 1
    for b in range(n_beats):
        t0 = b * beat
        # COMEDIC SILENCE DROPS right before major punchlines!!
        if (5.15 < t0 < 6.45) or (51.8 < t0 < 54.05) or (62.5 < t0 < 65.15):
            continue
        f = notes[b % len(notes)] * (0.5 if b % 2 == 0 else 1.0)
        d = min(beat * 0.65, total_dur - t0)
        if d <= 0.02:
            continue
        i0 = int(t0 * SR)
        lt = np.linspace(0, d, int(d * SR), endpoint=False)
        env = np.minimum(lt/0.006, 1.0) * np.exp(-lt * 10.5)
        sig = (np.sin(2*np.pi*f*lt) + 0.35*np.sin(4*np.pi*f*lt) + 0.1*np.sin(6*np.pi*f*lt)) * env * 0.085
        pan = -0.25 if b % 2 == 0 else 0.25
        out[i0:i0+len(sig), 0] += sig * (1.0 - pan * 0.4)
        out[i0:i0+len(sig), 1] += sig * (1.0 + pan * 0.4)
    return out

def main():
    vo, _ = read_wav(VO_PATH)
    # Add subtle 1.3s tail for the crust rip + pat + hard cut!
    pad_samples = int(1.35 * SR)
    total_samples = len(vo) + pad_samples
    total_dur = total_samples / SR

    vo_buf = np.zeros((total_samples, 2), dtype=np.float32)
    vo_buf[:len(vo)] = vo

    # Apply subtle warm hallway delay wash on Mom's off-camera dialogue segments!
    mom_ranges = [(37.85, 41.80), (58.35, 61.05), (63.30, 65.30)]
    rev_buf = np.zeros_like(vo_buf)
    for (s0, s1) in mom_ranges:
        a, b = int(s0 * SR), min(len(vo_buf), int(s1 * SR))
        chunk = vo_buf[a:b]
        for delay_ms, g in [(65, 0.18), (140, 0.11), (235, 0.07)]:
            ds = int(delay_ms * SR / 1000)
            if a + ds + len(chunk) < len(rev_buf):
                rev_buf[a+ds:a+ds+len(chunk)] += chunk * g
    vo_buf = vo_buf + rev_buf

    sfx_buf = np.zeros((total_samples, 2), dtype=np.float32)
    # Diegetic Foley + hard silent cuts (ZERO repetitive generic whooshes!)
    add(sfx_buf, 1.92, sfx_plate_slide(0.45, 0.52), pan=0.35)       # #5 pulls pizza plate away!
    add(sfx_buf, 6.55, sfx_clock_rewind(0.32, 0.34))                # '15 MINUTES EARLIER' clock-tick cue
    add(sfx_buf, 7.12, sfx_sticker_slap(0.14, 0.54), pan=0.2)       # Slaps '2' sticker on hoodie!
    add(sfx_buf, 8.10, sfx_clone_pop(0.16, 460, 0.28), pan=-0.1)    # Laptop handoff click!
    add(sfx_buf, 15.18, sfx_toaster_pop(0.22, 0.44), pan=-0.35)     # Mechanical spring pop!
    add(sfx_buf, 15.22, sfx_toaster_ding(0.95, 0.54), pan=-0.35)    # Bright chrome toaster DING!
    # 19.95s: HARD SILENT CUT -> staggered clone pops!
    add(sfx_buf, 20.05, sfx_clone_pop(0.22, 340, 0.36), pan=-0.45)  # Clone #3 pop
    add(sfx_buf, 20.22, sfx_clone_pop(0.22, 420, 0.36), pan=0.15)   # Clone #4 pop
    add(sfx_buf, 20.38, sfx_clone_pop(0.22, 520, 0.38), pan=0.45)   # Clone #5 pop
    add(sfx_buf, 30.25, sfx_laptop_fail(0.55, 0.42))                # Screen reveals 50%!
    # 37.65s: HARD SILENT CUT directly onto Mom's shout!
    add(sfx_buf, 41.76, sfx_arm_snap(0.14, 0.36), pan=0.15)         # Snappy 4-clone simultaneous point!
    # 52.8s-54.0s: TRUE dead silence before 'Since Thursday.'
    # 54.40s: HARD SILENT CUT directly onto ceramic plate slide!
    add(sfx_buf, 54.52, sfx_plate_slide(0.45, 0.52), pan=0.35)      # #5 slides plate away!
    add(sfx_buf, 60.95, sfx_drawer_slide(0.48, 0.50), pan=0.28)     # #5 opens drawer without looking!
    add(sfx_buf, 61.26, sfx_lid_rattle(0.26, 0.32), pan=0.32)       # Plastic lids settle inside drawer!
    add(sfx_buf, 65.25, sfx_crust_rip(0.30, 0.60), pan=-0.15)       # Tears off crust!
    add(sfx_buf, 65.78, sfx_sticker_slap(0.14, 0.44), pan=-0.2)     # Places crust gently in hand!
    add(sfx_buf, 66.22, sfx_end_thump(0.45, 0.65))                  # Hard cut punch!

    bgm_buf = synth_comedy_bed(total_dur)
    # Duck bed under dialogue cleanly
    vo_env = np.mean(np.abs(vo_buf), axis=1)
    win = int(SR * 0.08)
    smooth = np.convolve(vo_env, np.ones(win)/win, mode="same")
    duck = np.clip(1.0 - smooth * 4.2, 0.30, 1.0)

    mix = vo_buf * 1.18 + sfx_buf * 0.78 + bgm_buf * 0.85 * duck[:, None]
    peak = np.max(np.abs(mix))
    if peak > 0.96:
        mix = mix / peak * 0.95

    with wave.open(OUT_RAW, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767.0).astype(np.int16).tobytes())

    subprocess.run([
        "ffmpeg", "-y", "-i", OUT_RAW,
        "-af", "loudnorm=I=-14:TP=-1.2:LRA=7",
        "-ar", "48000", "-ac", "2", OUT_MASTER, "-loglevel", "error"
    ], check=True)
    print(f"Master ready: {OUT_MASTER} ({total_dur:.2f}s)")

if __name__ == "__main__":
    main()
