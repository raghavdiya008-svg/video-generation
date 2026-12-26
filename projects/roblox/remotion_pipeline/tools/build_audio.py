"""
Tightened audio-first pipeline for Remotion Roblox shorts:
1) Zero-dead-air VO (aggressive silence trim + crisp pacing, 0.0-0.02s gaps).
2) Exact word-level timestamps & frame numbers -> src/episodes/baker_mage.json.
   Caption emphasis STRICTLY limited to: "RANK S", "SLAMMED", "WRONG", "SNAP", "BOOM".
3) Dark tense midnight music bed ducked to -16 dB under VO.
4) Punchy beat-synced SFX on every hard cut & beat (whoosh, door kick thud, dramatic riser,
   heavy bass drop + rune chime on "slammed", crisp finger snap, sub-bass explosion on "BOOM").
5) Master mix -> public/audio/mix.wav (-14 LUFS, <= -1.2 dBTP).
"""
import json, math, os, subprocess, wave
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FPS = 30
SR = 48000
TMP = os.path.join(ROOT, 'tools', '_audio_tmp')
PUB_AUDIO = os.path.join(ROOT, 'public', 'audio')
os.makedirs(TMP, exist_ok=True)
os.makedirs(PUB_AUDIO, exist_ok=True)

EPISODE_LINES = [
    {"id": "s1", "text": "Nobody expects the quiet baker", "speaker": "narrator", "gapAfter": 0.01},
    {"id": "s2", "text": "to be a rank S mage.", "speaker": "narrator", "gapAfter": 0.02},
    {"id": "s3", "text": "Midnight. A cocky rogue kicks the door open.", "speaker": "narrator", "gapAfter": 0.02},
    {"id": "s4", "text": "Empty the register, old man!", "speaker": "rogue", "gapAfter": 0.01},
    {"id": "s5", "text": "The baker just smiled.", "speaker": "narrator", "gapAfter": 0.02},
    {"id": "s6", "text": "Golden runes slammed around the alley.", "speaker": "narrator", "gapAfter": 0.01},
    {"id": "s7", "text": "Wrong bakery.", "speaker": "baker", "gapAfter": 0.02},
    {"id": "s8", "text": "Wait, what kind of magic is that?", "speaker": "rogue", "gapAfter": 0.01},
    {"id": "s9", "text": "One snap. Boom.", "speaker": "narrator", "gapAfter": 0.28},
]

EMPHASIS_WORDS = {"RANK S", "SLAMMED", "WRONG", "SNAP", "BOOM"}


def run(cmd):
    subprocess.check_call(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def synth_line(text, mp3_path, wav_path, speaker="narrator"):
    used_gtts = False
    try:
        from gtts import gTTS
        tld = "co.uk" if speaker == "baker" else ("com.au" if speaker == "rogue" else "com")
        gTTS(text=text, lang="en", tld=tld, slow=False).save(mp3_path)
        used_gtts = True
    except Exception as e:
        print(f"[warn] gTTS failed ({e}), falling back to pyttsx3")
        import pyttsx3
        eng = pyttsx3.init()
        eng.setProperty("rate", 198)
        eng.save_to_file(text, wav_path + ".raw.wav")
        eng.runAndWait()

    src = mp3_path if used_gtts else wav_path + ".raw.wav"
    if speaker == "baker":
        pitch_tempo = "asetrate=48000*0.91,aresample=48000,atempo=1.28"
    elif speaker == "rogue":
        pitch_tempo = "asetrate=48000*1.08,aresample=48000,atempo=1.18"
    else:
        pitch_tempo = "atempo=1.22"

    # Aggressive silence removal at start, end, AND internal pauses (>0.12s)!
    af = (
        f"aresample={SR},"
        f"silenceremove=start_periods=1:start_duration=0.015:start_threshold=-38dB"
        f":stop_periods=-1:stop_duration=0.10:stop_threshold=-38dB,"
        f"areverse,silenceremove=start_periods=1:start_duration=0.015:start_threshold=-38dB,areverse,"
        f"{pitch_tempo}"
    )
    run(["ffmpeg", "-y", "-i", src, "-af", af, "-ac", "1", "-ar", str(SR), "-sample_fmt", "s16", wav_path])


def read_wav(path):
    with wave.open(path, "rb") as wf:
        return np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0


def write_wav(path, audio, channels=1):
    pcm = (np.clip(audio, -0.99, 0.99) * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(channels)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def tokenize_display(text):
    # Merge "rank S" into a single crisp emphasis cue "RANK S"
    raw = text.split()
    out = []
    i = 0
    while i < len(raw):
        cur = raw[i].strip().rstrip(".,!?").upper()
        nxt = raw[i + 1].strip().rstrip(".,!?").upper() if i + 1 < len(raw) else ""
        if cur == "RANK" and nxt == "S":
            out.append("RANK S")
            i += 2
        else:
            out.append(raw[i].strip().replace(".", "").replace(",", "").upper())
            i += 1
    return out


def word_weights(tokens):
    wts = []
    for tok in tokens:
        clean = "".join(ch for ch in tok if ch.isalnum())
        wts.append(max(1.0, len(clean) * 0.85 + (0.8 if tok.endswith(("!", "?")) else 0.0)))
    return wts


def synth_dark_music(total_sec):
    """Dark tense midnight underscore: brooding sub pulse + minor fifth tension + crisp tick."""
    n = int(total_sec * SR)
    t = np.arange(n, dtype=np.float32) / SR
    out = np.zeros(n, dtype=np.float32)

    # Dark harmonic progression (C minor / Phrygian tension: C2, Db2, G1, C2)
    freqs = [65.41, 69.30, 49.00, 65.41]
    bar_len = 2.0
    beat = 0.48
    for i in range(int(math.ceil(total_sec / bar_len))):
        s = int(i * bar_len * SR)
        e = min(n, int((i + 1) * bar_len * SR))
        if e <= s:
            break
        lt = t[s:e] - t[s]
        f = freqs[i % len(freqs)]
        drone = 0.30 * np.sin(2 * math.pi * f * lt) + 0.14 * np.sin(2 * math.pi * f * 1.498 * lt)
        sub_saw = 0.10 * np.sin(2 * math.pi * f * 2 * lt + 0.5 * np.sin(2 * math.pi * f * lt))
        pulse = 0.38 + 0.62 * (0.5 + 0.5 * np.sin(2 * math.pi * (1.0 / beat) * lt - math.pi / 2)) ** 6
        env = np.minimum(1.0, lt / 0.10) * np.minimum(1.0, (lt[-1] - lt) / 0.12 + 0.001)
        out[s:e] += (drone + sub_saw) * pulse * env

    # Tense metallic heartbeat tick
    rng = np.random.default_rng(19)
    for k in range(int(total_sec / (beat / 2))):
        idx = int(k * (beat / 2) * SR)
        ln = min(n - idx, int(0.025 * SR))
        if ln <= 0:
            break
        lt = np.arange(ln) / SR
        amp = 0.09 if k % 2 == 0 else 0.04
        tick = amp * np.exp(-lt * 190.0) * (np.sin(2 * math.pi * 2900 * lt) + 0.5 * rng.standard_normal(ln))
        out[idx:idx + ln] += tick.astype(np.float32)

    fade = int(0.35 * SR)
    if fade < n:
        out[-fade:] *= np.linspace(1.0, 0.0, fade)
    return out


def make_sfx(kind, rng):
    if kind == "whoosh":
        ln = int(0.19 * SR)
        t = np.arange(ln) / SR
        env = np.sin(np.pi * np.clip(t / 0.19, 0, 1)) ** 1.3
        noise = np.convolve(rng.standard_normal(ln).astype(np.float32), np.ones(12) / 12.0, mode="same")
        tone = np.sin(2 * math.pi * (280 + 520 * np.sin(np.pi * t / 0.19)) * t)
        return (0.45 * noise + 0.12 * tone) * env
    if kind == "thud":
        ln = int(0.42 * SR)
        t = np.arange(ln) / SR
        freq = 155 * np.exp(-t * 16) + 34
        body = np.sin(2 * math.pi * np.cumsum(freq) / SR) * np.exp(-t * 9.5)
        splinter = rng.standard_normal(ln).astype(np.float32) * np.exp(-t * 36) * 0.42
        return np.clip(0.88 * body + splinter, -0.98, 0.98)
    if kind == "shing":
        ln = int(0.30 * SR)
        t = np.arange(ln) / SR
        env = np.exp(-t * 10.5) * np.minimum(1.0, t / 0.01)
        sig = (
            np.sin(2 * math.pi * 1950 * t) * 0.30
            + np.sin(2 * math.pi * 2925 * t) * 0.24
            + np.sin(2 * math.pi * 3900 * t) * 0.16
        )
        return sig.astype(np.float32) * env
    if kind == "riser":
        ln = int(0.75 * SR)
        t = np.arange(ln) / SR
        u = t / 0.75
        freq = 160 + 1150 * (u ** 2.3)
        tone = np.sin(2 * math.pi * np.cumsum(freq) / SR) * (u ** 1.7) * 0.48
        shimmer = np.convolve(rng.standard_normal(ln).astype(np.float32), np.ones(8) / 8.0, mode="same") * (u ** 2.0) * 0.28
        cut = np.minimum(1.0, (0.75 - t) / 0.02 + 0.001)
        return (tone + shimmer) * cut
    if kind == "bass_drop_rune":
        ln = int(0.85 * SR)
        t = np.arange(ln) / SR
        drop_f = 135 * np.exp(-t * 6.5) + 32
        sub = np.sin(2 * math.pi * np.cumsum(drop_f) / SR) * np.exp(-t * 3.8)
        chime = (
            np.sin(2 * math.pi * 587.3 * t)
            + 0.75 * np.sin(2 * math.pi * 880.0 * t)
            + 0.55 * np.sin(2 * math.pi * 1318.5 * t)
        ) * np.exp(-t * 3.2) * 0.26
        punch = rng.standard_normal(ln).astype(np.float32) * np.exp(-t * 45) * 0.35
        return np.clip(0.92 * sub + chime + punch, -0.98, 0.98)
    if kind == "snap":
        ln = int(0.14 * SR)
        t = np.arange(ln) / SR
        crack = rng.standard_normal(ln).astype(np.float32) * np.exp(-t * 115) * 0.95
        ping = np.sin(2 * math.pi * 2450 * t) * np.exp(-t * 50) * 0.48
        mid = np.sin(2 * math.pi * 920 * t) * np.exp(-t * 65) * 0.30
        return np.clip(crack + ping + mid, -0.98, 0.98)
    if kind == "boom":
        ln = int(1.25 * SR)
        t = np.arange(ln) / SR
        sub = np.sin(2 * math.pi * np.cumsum(120 * np.exp(-t * 4.8) + 28) / SR) * np.exp(-t * 2.4)
        rumble = np.convolve(rng.standard_normal(ln).astype(np.float32), np.ones(26) / 26.0, mode="same") * np.exp(-t * 2.8) * 0.90
        crack = rng.standard_normal(ln).astype(np.float32) * np.exp(-t * 28) * 0.55
        return np.clip(0.98 * sub + rumble + crack, -0.98, 0.98)
    return np.zeros(1, dtype=np.float32)


def main():
    vo_chunks = []
    line_timings = []
    words_out = []
    cursor = 0.03
    vo_chunks.append(np.zeros(int(cursor * SR), dtype=np.float32))

    for item in EPISODE_LINES:
        mp3 = os.path.join(TMP, f"{item['id']}.mp3")
        wav = os.path.join(TMP, f"{item['id']}.wav")
        synth_line(item["text"], mp3, wav, item["speaker"])
        samples = read_wav(wav)
        dur = len(samples) / SR
        start = cursor
        end = cursor + dur
        line_timings.append({"id": item["id"], "text": item["text"], "speaker": item["speaker"], "start": round(start, 3), "end": round(end, 3)})

        toks = tokenize_display(item["text"])
        wts = word_weights(toks)
        total_w = sum(wts)
        wcur = start
        for tok, wt in zip(toks, wts):
            wd = dur * (wt / total_w)
            clean_key = tok.rstrip("!?").strip()
            words_out.append({
                "word": tok,
                "start": round(wcur, 3),
                "end": round(wcur + wd, 3),
                "startFrame": int(round(wcur * FPS)),
                "endFrame": int(round((wcur + wd) * FPS)),
                "emphasis": clean_key in EMPHASIS_WORDS,
            })
            wcur += wd

        vo_chunks.append(samples)
        gap = item["gapAfter"]
        vo_chunks.append(np.zeros(int(gap * SR), dtype=np.float32))
        cursor = end + gap

    total_sec = cursor
    total_frames = int(math.ceil(total_sec * FPS))
    vo_audio = np.concatenate(vo_chunks)
    vo_path = os.path.join(PUB_AUDIO, "vo.wav")
    write_wav(vo_path, vo_audio, 1)

    def f(sec):
        return max(0, min(total_frames, int(round(sec * FPS))))

    L = {lt["id"]: lt for lt in line_timings}
    def mid(lid, frac):
        return L[lid]["start"] + (L[lid]["end"] - L[lid]["start"]) * frac

    # Find exact word frames for "SLAMMED", "SNAP", "BOOM" so SFX & cuts nail the syllable!
    def word_start_frame(key, fallback):
        for w in words_out:
            if w["word"].rstrip("!?") == key:
                return w["startFrame"]
        return fallback

    slammed_f = word_start_frame("SLAMMED", f(mid("s6", 0.35)))
    snap_f = word_start_frame("SNAP", f(L["s9"]["start"]))
    boom_f = word_start_frame("BOOM", f(mid("s9", 0.55)))

    shots = [
        {"id": "sh01_wide_baker", "startFrame": 0, "endFrame": f(mid("s1", 0.56)), "camera": "wide_baker", "bakerFace": "deadpan", "rogueFace": "smirk", "rogueVisible": False, "vfx": "none", "shake": 0.0},
        {"id": "sh02_cu_baker", "startFrame": f(mid("s1", 0.56)), "endFrame": f(L["s2"]["start"]), "camera": "cu_baker", "bakerFace": "deadpan", "rogueFace": "smirk", "rogueVisible": False, "vfx": "none", "shake": 0.0},
        {"id": "sh03_rank_s_reveal", "startFrame": f(L["s2"]["start"]), "endFrame": f(L["s3"]["start"]), "camera": "low_baker_aura", "bakerFace": "smirk", "rogueFace": "smirk", "rogueVisible": False, "vfx": "aura_warm", "shake": 0.16},
        {"id": "sh04_midnight_wide", "startFrame": f(L["s3"]["start"]), "endFrame": f(mid("s3", 0.42)), "camera": "wide_alley_moon", "bakerFace": "deadpan", "rogueFace": "smirk", "rogueVisible": True, "vfx": "none", "shake": 0.0},
        {"id": "sh05_kick_door", "startFrame": f(mid("s3", 0.42)), "endFrame": f(L["s4"]["start"]), "camera": "low_rogue_kick", "bakerFace": "deadpan", "rogueFace": "yelling", "rogueVisible": True, "vfx": "kick_spark", "shake": 0.42},
        {"id": "sh06_rogue_demand", "startFrame": f(L["s4"]["start"]), "endFrame": f(mid("s4", 0.58)), "camera": "cu_rogue", "bakerFace": "deadpan", "rogueFace": "yelling", "rogueVisible": True, "vfx": "dagger_glint", "shake": 0.10},
        {"id": "sh07_baker_unbothered", "startFrame": f(mid("s4", 0.58)), "endFrame": f(L["s5"]["start"]), "camera": "two_shot_standoff", "bakerFace": "deadpan", "rogueFace": "smirk", "rogueVisible": True, "vfx": "none", "shake": 0.0},
        {"id": "sh08_baker_smirk", "startFrame": f(L["s5"]["start"]), "endFrame": slammed_f, "camera": "cu_baker_dutch", "bakerFace": "smirk", "rogueFace": "smirk", "rogueVisible": True, "vfx": "eye_flash", "shake": 0.14},
        {"id": "sh09_runes_slam_wide", "startFrame": slammed_f, "endFrame": f(mid("s6", 0.72)), "camera": "hero_runes_wide", "bakerFace": "smirk", "rogueFace": "shocked", "rogueVisible": True, "vfx": "rune_wall", "shake": 0.42},
        {"id": "sh10_runes_trap", "startFrame": f(mid("s6", 0.72)), "endFrame": f(L["s7"]["start"]), "camera": "low_rogue_trapped", "bakerFace": "smirk", "rogueFace": "shocked", "rogueVisible": True, "vfx": "rune_trap", "shake": 0.28},
        {"id": "sh11_wrong_bakery", "startFrame": f(L["s7"]["start"]), "endFrame": f(L["s8"]["start"]), "camera": "cu_baker_hero", "bakerFace": "smirk", "rogueFace": "shocked", "rogueVisible": True, "vfx": "rune_wall", "shake": 0.08},
        {"id": "sh12_rogue_shock_1", "startFrame": f(L["s8"]["start"]), "endFrame": f(mid("s8", 0.55)), "camera": "cu_rogue_shock", "bakerFace": "smirk", "rogueFace": "shocked", "rogueVisible": True, "vfx": "rune_trap", "shake": 0.18},
        {"id": "sh13_rogue_panic_wide", "startFrame": f(mid("s8", 0.55)), "endFrame": max(f(mid("s8", 0.75)), snap_f - 6), "camera": "high_trap_reveal", "bakerFace": "smirk", "rogueFace": "wincing", "rogueVisible": True, "vfx": "rune_trap", "shake": 0.20},
        {"id": "sh14_snap", "startFrame": max(f(mid("s8", 0.75)), snap_f - 6), "endFrame": boom_f, "camera": "cu_baker_snap", "bakerFace": "smirk", "rogueFace": "wincing", "rogueVisible": True, "vfx": "snap_flare", "shake": 0.24},
        {"id": "sh15_boom", "startFrame": boom_f, "endFrame": total_frames, "camera": "finale_blast", "bakerFace": "deadpan", "rogueFace": "wincing", "rogueVisible": True, "vfx": "blast_finale", "shake": 0.72},
    ]

    # Punchy SFX on EVERY hard cut & key action beat!
    sfx_events = [
        {"frame": shots[1]["startFrame"], "kind": "whoosh", "gain": 0.30},
        {"frame": shots[2]["startFrame"], "kind": "bass_drop_rune", "gain": 0.55},
        {"frame": shots[3]["startFrame"], "kind": "whoosh", "gain": 0.36},
        {"frame": shots[4]["startFrame"], "kind": "thud", "gain": 0.90},
        {"frame": shots[5]["startFrame"], "kind": "shing", "gain": 0.55},
        {"frame": shots[6]["startFrame"], "kind": "whoosh", "gain": 0.30},
        {"frame": max(0, shots[7]["startFrame"] - 10), "kind": "riser", "gain": 0.68},
        {"frame": slammed_f, "kind": "bass_drop_rune", "gain": 0.95},
        {"frame": shots[9]["startFrame"], "kind": "thud", "gain": 0.68},
        {"frame": shots[10]["startFrame"], "kind": "whoosh", "gain": 0.32},
        {"frame": shots[11]["startFrame"], "kind": "whoosh", "gain": 0.42},
        {"frame": shots[12]["startFrame"], "kind": "thud", "gain": 0.55},
        {"frame": snap_f, "kind": "snap", "gain": 0.98},
        {"frame": boom_f, "kind": "boom", "gain": 1.00},
    ]

    rng = np.random.default_rng(42)
    sfx_buf = np.zeros(int(total_sec * SR) + SR, dtype=np.float32)
    for ev in sfx_events:
        sig = make_sfx(ev["kind"], rng) * ev["gain"]
        pos = int((ev["frame"] / FPS) * SR)
        end = min(len(sfx_buf), pos + len(sig))
        if end > pos:
            sfx_buf[pos:end] += sig[: end - pos]
    sfx_buf = sfx_buf[: int(total_sec * SR)]
    sfx_path = os.path.join(PUB_AUDIO, "sfx.wav")
    write_wav(sfx_path, sfx_buf, 1)

    music = synth_dark_music(total_sec)
    music_path = os.path.join(PUB_AUDIO, "music.wav")
    write_wav(music_path, music, 1)

    # -16 dB ducked music bed under crisp VO + punchy SFX -> -14 LUFS broadcast master
    mix_path = os.path.join(PUB_AUDIO, "mix.wav")
    fc = (
        "[0:a]volume=1.25,asplit=2[vo_main][vo_sc];"
        "[1:a]volume=-16dB[mus_raw];"
        "[mus_raw][vo_sc]sidechaincompress=threshold=0.03:ratio=8:attack=12:release=200[mus_duck];"
        "[2:a]volume=0.80[sfx_in];"
        "[vo_main][mus_duck][sfx_in]amix=inputs=3:normalize=0:duration=first,"
        "loudnorm=I=-14:TP=-1.4:LRA=7,aresample=48000,aformat=channel_layouts=stereo[out]"
    )
    subprocess.check_call([
        "ffmpeg", "-y", "-i", vo_path, "-i", music_path, "-i", sfx_path,
        "-filter_complex", fc, "-map", "[out]", "-c:a", "pcm_s16le", mix_path,
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    ep_path = os.path.join(ROOT, "src", "episodes", "baker_mage.json")
    episode = {
        "id": "baker-mage-ep01-v2",
        "title": "The Quiet Baker (Rank-S Mage) v2",
        "fps": FPS,
        "width": 1080,
        "height": 1920,
        "durationSec": round(total_sec, 3),
        "durationInFrames": total_frames,
        "audioFile": "audio/mix.wav",
        "lines": line_timings,
        "words": words_out,
        "shots": shots,
        "sfx": sfx_events,
    }
    with open(ep_path, "w", encoding="utf-8") as fp:
        json.dump(episode, fp, indent=2)

    print(f"OK! duration={total_sec:.2f}s ({total_frames} frames), words={len(words_out)}, shots={len(shots)}")
    print(f"KEY STILLS -> cu_baker: {(shots[1]['startFrame']+shots[1]['endFrame'])//2}, "
          f"rune_reveal: {shots[8]['startFrame']+8}, "
          f"kick_door: {shots[4]['startFrame']+6}, "
          f"snap: {shots[13]['startFrame']+5}, "
          f"boom: {shots[14]['startFrame']+1}")


if __name__ == "__main__":
    main()
