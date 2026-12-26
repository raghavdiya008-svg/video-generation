"""Generate dual-voice viral storytelling VO with exact word timestamps using edge_tts,
plus a cinematic synthesized SFX + dark fantasy tension bed mixed to -14 LUFS."""
import asyncio, json, math, os, subprocess, wave
import numpy as np
import edge_tts

os.makedirs("projects/roblox/v1_arcane_climax/assets/audio", exist_ok=True)

SEGMENTS = [
    ("narr", "en-US-AndrewMultilingualNeural", "+20%", "+0Hz",
     "The assassin slammed down and rushed straight at me."),
    ("narr", "en-US-AndrewMultilingualNeural", "+22%", "+0Hz",
     "Before his dagger could reach me, three magic circles formed a barrier."),
    ("narr", "en-US-AndrewMultilingualNeural", "+20%", "+0Hz",
     "He jumped behind me. Another circle was already waiting."),
    ("narr", "en-US-AndrewMultilingualNeural", "+20%", "+0Hz",
     "The blast sent him flying."),
    ("assn", "en-US-GuyNeural", "+24%", "+18Hz",
     "How are you casting so many spells at once?"),
    ("narr", "en-US-AndrewMultilingualNeural", "+14%", "-2Hz",
     "I smiled. Why would I cast them one at a time?"),
    ("narr", "en-US-AndrewMultilingualNeural", "+20%", "+0Hz",
     "No matter where he moved, a vortex was already waiting."),
]

async def synth_segment(idx, role, voice, rate, pitch, text):
    mp3_path = f"projects/roblox/v1_arcane_climax/assets/audio/seg_{idx}.mp3"
    wav_path = f"projects/roblox/v1_arcane_climax/assets/audio/seg_{idx}.wav"
    comm = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")
    words = []
    with open(mp3_path, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({
                    "word": chunk["text"],
                    "offset": chunk["offset"] / 1e7,
                    "duration": chunk["duration"] / 1e7,
                    "role": role,
                })
    # Convert to 48kHz stereo PCM wav and trim trailing silence lightly
    subprocess.run([
        "ffmpeg", "-y", "-i", mp3_path,
        "-af", "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB",
        "-ar", "48000", "-ac", "2", wav_path, "-loglevel", "error"
    ], check=True)
    # Read actual wav duration
    with wave.open(wav_path, "rb") as w:
        dur = w.getnframes() / float(w.getframerate())
    # Re-align words relative to trimmed start (estimate lead trim via raw mp3 duration)
    raw_info = subprocess.check_output([
        "ffprobe", "-v", "quiet", "-show_entries", "format=duration",
        "-of", "csv=p=0", mp3_path
    ]).decode().strip()
    raw_dur = float(raw_info) if raw_info else dur
    lead_trim = max(0.0, raw_dur - dur) * 0.65
    for wd in words:
        wd["offset"] = max(0.0, wd["offset"] - lead_trim)
        wd["end"] = min(dur, wd["offset"] + wd["duration"])
    return wav_path, dur, words

def read_wav_float(path):
    with wave.open(path, "rb") as w:
        sr = w.getframerate()
        n = w.getnframes()
        ch = w.getnchannels()
        raw = w.readframes(n)
    arr = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if ch == 2:
        arr = arr.reshape(-1, 2)
    else:
        arr = np.stack([arr, arr], axis=1)
    return arr, sr

def add_sfx(buf, sr, t_sec, sig, gain=1.0, pan=0.0):
    i0 = int(t_sec * sr)
    if i0 < 0:
        sig = sig[-i0:]
        i0 = 0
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

def synth_boom(sr, dur=0.9, f0=125, f1=34, amp=0.85):
    t = np.linspace(0, dur, int(sr * dur), endpoint=False)
    freq = f1 + (f0 - f1) * np.exp(-t * 8.5)
    phase = 2 * np.pi * np.cumsum(freq) / sr
    body = np.sin(phase) * np.exp(-t * 4.2)
    noise = np.random.default_rng(7).normal(0, 1, len(t)) * np.exp(-t * 14.0) * 0.35
    return np.tanh((body + noise) * 1.4) * amp

def synth_whoosh(sr, dur=0.45, f_start=320, f_end=2200, amp=0.45):
    t = np.linspace(0, dur, int(sr * dur), endpoint=False)
    rng = np.random.default_rng(13)
    n = rng.normal(0, 1, len(t))
    # Simple moving sweep resonance via sinusoidal amplitude mod + filtered envelope
    env = np.sin(np.pi * (t / dur)) ** 1.4
    # Low-pass-ish smoothing via cumsum window difference approximation
    freq = np.linspace(f_start, f_end, len(t))
    tone = np.sin(2 * np.pi * np.cumsum(freq) / sr) * 0.14
    kernel_size = 11
    n_lp = np.convolve(n, np.ones(kernel_size)/kernel_size, mode="same")
    return (n_lp * 1.6 + tone) * env * amp

def synth_shimmer(sr, dur=1.2, freqs=(523.25, 659.25, 783.99, 1046.5, 1318.5), amp=0.22):
    t = np.linspace(0, dur, int(sr * dur), endpoint=False)
    env = np.minimum(t / 0.04, 1.0) * np.exp(-t * 2.2)
    out = np.zeros_like(t)
    for k, f in enumerate(freqs):
        out += np.sin(2 * np.pi * f * t * (1 + 0.002 * k)) * (0.8 ** k)
    return out * env * amp

def synth_chime_hit(sr, dur=0.55, base=880, amp=0.28):
    t = np.linspace(0, dur, int(sr * dur), endpoint=False)
    env = np.exp(-t * 6.5) * np.minimum(t / 0.008, 1.0)
    return (np.sin(2*np.pi*base*t) + 0.5*np.sin(2*np.pi*base*1.5*t) + 0.3*np.sin(2*np.pi*base*2.01*t)) * env * amp

def synth_vortex(sr, dur=2.6, amp=0.32):
    t = np.linspace(0, dur, int(sr * dur), endpoint=False)
    rng = np.random.default_rng(42)
    env = np.minimum(t / 0.25, 1.0) * np.minimum((dur - t) / 0.3, 1.0)
    n = np.convolve(rng.normal(0, 1, len(t)), np.ones(7)/7, mode="same")
    mod = 0.65 + 0.35 * np.sin(2 * np.pi * 6.5 * t)
    sweep = np.sin(2 * np.pi * np.cumsum(260 + 220 * np.sin(2*np.pi*0.7*t)) / sr) * 0.25
    return (n * 1.1 * mod + sweep) * env * amp

def synth_bgm(sr, total_dur):
    t = np.linspace(0, total_dur, int(sr * total_dur), endpoint=False)
    # Epic fantasy minor pulse (D minor: D2, F2, G2, Bb2 -> A2 tension lift!)
    bpm = 132.0
    beat = 60.0 / bpm
    out = np.zeros((len(t), 2), dtype=np.float32)
    roots = [73.42, 73.42, 87.31, 87.31, 98.00, 98.00, 116.54, 110.00]
    n_beats = int(total_dur / beat) + 1
    for b in range(n_beats):
        t0 = b * beat
        f = roots[(b // 2) % len(roots)]
        dur = beat * 0.92
        i0 = int(t0 * sr)
        n = min(int(dur * sr), len(t) - i0)
        if n <= 0:
            break
        lt = np.linspace(0, dur, n, endpoint=False)
        env = np.minimum(lt / 0.015, 1.0) * np.exp(-lt * 3.8)
        bass = (np.sin(2*np.pi*f*lt) + 0.38*np.sin(4*np.pi*f*lt) + 0.12*np.sin(6*np.pi*f*lt)) * env * 0.16
        # Soft pulsing pad chord
        pad_f = f * 4.0
        pad = (np.sin(2*np.pi*pad_f*lt) + 0.6*np.sin(2*np.pi*pad_f*1.189*lt)) * env * 0.045
        out[i0:i0+n, 0] += bass + pad * 1.1
        out[i0:i0+n, 1] += bass + pad * 0.9
        # Crisp sub kick on downbeats
        if b % 2 == 0:
            kd = min(int(0.18 * sr), len(t) - i0)
            kt = np.linspace(0, kd / sr, kd, endpoint=False)
            kf = 48 + 90 * np.exp(-kt * 28)
            kick = np.sin(2*np.pi*np.cumsum(kf)/sr) * np.exp(-kt * 16) * 0.17
            out[i0:i0+kd, 0] += kick
            out[i0:i0+kd, 1] += kick
    # Smooth master fade out at tail
    fade = np.minimum((total_dur - t) / 0.7, 1.0)
    out *= fade[:, None]
    return out

async def main():
    sr = 48000
    all_words = []
    segs_audio = []
    cur_t = 0.20
    seg_times = []
    gaps = [0.16, 0.22, 0.18, 0.26, 0.22, 0.24, 0.55]

    for idx, (role, voice, rate, pitch, text) in enumerate(SEGMENTS):
        wav_path, dur, words = await synth_segment(idx, role, voice, rate, pitch, text)
        seg_arr, _ = read_wav_float(wav_path)
        seg_times.append({"idx": idx, "role": role, "text": text, "start": round(cur_t, 3), "end": round(cur_t + dur, 3)})
        for wd in words:
            all_words.append({
                "word": wd["word"],
                "start": round(cur_t + wd["offset"], 3),
                "end": round(cur_t + wd["end"], 3),
                "role": wd["role"],
            })
        segs_audio.append((cur_t, seg_arr))
        cur_t += dur + gaps[idx]

    total_dur = round(cur_t + 0.65, 3)
    total_samples = int(total_dur * sr)
    vo_buf = np.zeros((total_samples, 2), dtype=np.float32)
    sfx_buf = np.zeros((total_samples, 2), dtype=np.float32)
    bgm_buf = synth_bgm(sr, total_dur)

    for st, arr in segs_audio:
        add_sfx(vo_buf, sr, st, arr, gain=1.05)

    # Compute exact shot beats synced to spoken segments!
    s0, s1, s2, s3, s4, s5, s6 = seg_times
    # Find word timestamps for surgical SFX hits
    def find_word(substr, after=0.0):
        for w in all_words:
            if w["start"] >= after and substr.lower() in w["word"].lower():
                return w["start"]
        return after

    t_slam = s0["start"]
    t_rush = find_word("rushed", s0["start"])
    t_barrier = find_word("three", s1["start"])
    t_jump = find_word("jumped", s2["start"])
    t_waiting1 = find_word("waiting", s2["start"])
    t_blast = s3["start"]
    t_flying = find_word("flying", s3["start"])
    t_question = s4["start"]
    t_smirk = s5["start"]
    t_reveal16 = find_word("cast", s5["start"])
    t_vortex = find_word("vortex", s6["start"])

    # Trigger dramatic SFX right on beats
    add_sfx(sfx_buf, sr, t_slam, synth_boom(sr, 0.95, 130, 32, 0.85))
    add_sfx(sfx_buf, sr, t_rush, synth_whoosh(sr, 0.48, 280, 2100, 0.55), pan=-0.3)
    add_sfx(sfx_buf, sr, t_barrier, synth_chime_hit(sr, 0.7, 740, 0.36))
    add_sfx(sfx_buf, sr, t_barrier + 0.08, synth_shimmer(sr, 1.0, amp=0.26))
    add_sfx(sfx_buf, sr, t_jump, synth_whoosh(sr, 0.35, 500, 2600, 0.48), pan=0.4)
    add_sfx(sfx_buf, sr, t_waiting1 - 0.15, synth_chime_hit(sr, 0.55, 987, 0.32), pan=-0.2)
    add_sfx(sfx_buf, sr, t_blast, synth_boom(sr, 1.05, 160, 28, 0.95))
    add_sfx(sfx_buf, sr, t_flying, synth_whoosh(sr, 0.5, 1900, 260, 0.58), pan=0.35)
    add_sfx(sfx_buf, sr, t_flying + 0.18, synth_boom(sr, 0.65, 95, 36, 0.55), pan=0.25)
    add_sfx(sfx_buf, sr, t_smirk, synth_shimmer(sr, 1.5, (440, 587.33, 880, 1174.66, 1760), 0.25))
    # Cascading 16-circle chime pops!
    for k in range(12):
        add_sfx(sfx_buf, sr, t_reveal16 - 0.3 + k * 0.065,
                synth_chime_hit(sr, 0.35, 520 + k * 75, 0.13), pan=-0.7 + (k / 11.0) * 1.4)
    add_sfx(sfx_buf, sr, t_vortex - 0.35, synth_vortex(sr, max(1.6, total_dur - t_vortex + 0.25), 0.36))
    add_sfx(sfx_buf, sr, t_vortex, synth_boom(sr, 0.85, 110, 38, 0.68))

    # Duck BGM slightly under VO
    vo_env = np.mean(np.abs(vo_buf), axis=1)
    # Fast smoothing
    win = int(sr * 0.08)
    vo_smooth = np.convolve(vo_env, np.ones(win)/win, mode="same")
    duck = np.clip(1.0 - vo_smooth * 3.8, 0.42, 1.0)
    mix = vo_buf * 1.15 + sfx_buf * 0.72 + bgm_buf * 0.65 * duck[:, None]
    peak = np.max(np.abs(mix))
    if peak > 0.96:
        mix = mix / peak * 0.95

    raw_wav = "projects/roblox/v1_arcane_climax/assets/audio/mix_raw.wav"
    with wave.open(raw_wav, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((np.clip(mix, -1, 1) * 32767.0).astype(np.int16).tobytes())

    # Normalize cleanly to -14 LUFS / -1.2 dBTP using FFmpeg loudnorm
    final_wav = "projects/roblox/v1_arcane_climax/assets/audio/master.wav"
    subprocess.run([
        "ffmpeg", "-y", "-i", raw_wav,
        "-af", "loudnorm=I=-14:TP=-1.2:LRA=8",
        "-ar", "48000", "-ac", "2", final_wav, "-loglevel", "error"
    ], check=True)

    timeline = {
        "duration": total_dur,
        "segments": seg_times,
        "words": all_words,
        "beats": {
            "slam": round(t_slam, 3),
            "rush": round(t_rush, 3),
            "barrier": round(t_barrier, 3),
            "jump": round(t_jump, 3),
            "waiting1": round(t_waiting1, 3),
            "blast": round(t_blast, 3),
            "flying": round(t_flying, 3),
            "question": round(t_question, 3),
            "smirk": round(t_smirk, 3),
            "reveal16": round(t_reveal16, 3),
            "vortex": round(t_vortex, 3),
        }
    }
    with open("projects/roblox/v1_arcane_climax/assets/audio/timeline.json", "w") as f:
        json.dump(timeline, f, indent=2)

    print(f"Master audio ready: {final_wav} ({total_dur:.2f}s, {len(all_words)} words)")
    print("Beats:", json.dumps(timeline["beats"], indent=2))

asyncio.run(main())
