"""리듬 톡톡 실제 노래 → 노트 만들기 (numpy 만 사용)

  python scripts/rhythm-chart.py <원본 PCM 폴더>
  각 노래의 22050Hz 모노 float32 PCM(songNN.f32)을 읽어
  박자(BPM) · 박 위치 · 소리가 센 순간(onset)을 찾고,
  보통(리듬 톡톡) · 쉬움(지혁이용) 노트를 games/rhythm/songs.js 로 쓴다.
  같은 입력이면 늘 같은 결과 (난수 없음).
"""
import json
import os
import sys

import numpy as np

SR = 22050
HOP = 512
NFFT = 2048
ROOT = os.path.join(os.path.dirname(__file__), "..")

SONGS = [
    ("song01", "오늘은 여기까지"),
    ("song02", "다 같이 뛰어"),
    ("song03", "두근두근 박자"),
    ("song04", "두근두근"),
    ("song05", "새로운 내가 여기있어"),
    ("song06", "작은 불씨"),
    ("song07", "새 장면을 열어"),
    ("song08", "너와 라면 충분해"),
    ("song09", "나를 놓아줄래"),
    ("song10", "보고 싶은 아들"),
    ("song11", "사랑해 언젠가 함께하자"),
]


def stft_mag(x):
    win = np.hanning(NFFT).astype(np.float32)
    n = 1 + (len(x) - NFFT) // HOP
    idx = np.arange(NFFT)[None, :] + HOP * np.arange(n)[:, None]
    frames = x[idx] * win
    return np.abs(np.fft.rfft(frames, axis=1)).astype(np.float32)


def analyze(x):
    S = np.log1p(stft_mag(x) * 10)
    freqs = np.fft.rfftfreq(NFFT, 1 / SR)
    flux = np.maximum(0, np.diff(S, axis=0, prepend=S[:1]))
    bands = {
        "low": flux[:, freqs < 180].sum(1),
        "mid": flux[:, (freqs >= 180) & (freqs < 2000)].sum(1),
        "high": flux[:, freqs >= 2000].sum(1),
    }
    env = flux.sum(1)
    # 부드럽게 · 평균 빼기
    k = np.hanning(5)
    env = np.convolve(env, k / k.sum(), "same")
    env = np.maximum(0, env - np.convolve(env, np.ones(32) / 32, "same"))
    env /= env.max() + 1e-9
    loud = np.sqrt((stft_mag(x) ** 2).mean(1))
    return env, bands, loud


def tempo(env):
    fps = SR / HOP
    best = None
    ac = np.correlate(env, env, "full")[len(env) - 1 :]
    for bpm10 in range(700, 1801):
        bpm = bpm10 / 10
        lag = 60 * fps / bpm
        l0 = int(lag)
        f = lag - l0
        if l0 + 1 >= len(ac):
            continue
        v = ac[l0] * (1 - f) + ac[l0 + 1] * f
        # 두 배 박자도 함께 보면 흔들림이 줄어든다
        l2 = 2 * lag
        if int(l2) + 1 < len(ac):
            v += 0.5 * (ac[int(l2)] * (1 - (l2 % 1)) + ac[int(l2) + 1] * (l2 % 1))
        w = np.exp(-0.5 * (np.log2(bpm / 120) / 0.9) ** 2)  # 사람이 느끼는 빠르기 쪽으로
        score = v * w
        if best is None or score > best[0]:
            best = (score, bpm)
    return best[1]


def beats(env, bpm):
    fps = SR / HOP
    period = 60 * fps / bpm
    n = len(env)
    best = None
    for ph in np.linspace(0, period, 64, endpoint=False):
        pos = np.arange(ph, n - 1, period)
        s = env[np.round(pos).astype(int)].sum()
        if best is None or s > best[0]:
            best = (s, ph)
    pos = np.arange(best[1], n - 1, period)
    # 각 박을 가까운 소리(±45ms)에 살짝 맞추되 박 간격은 지킴
    out = []
    r = int(0.045 * fps)
    for p in pos:
        c = int(round(p))
        lo, hi = max(0, c - r), min(n, c + r + 1)
        j = lo + int(np.argmax(env[lo:hi]))
        q = p + 0.5 * (j - p) if env[j] > env[c] * 1.3 else p
        out.append(q / fps)
    return np.array(out), period / fps


def strength_at(env, t):
    fps = SR / HOP
    i = int(round(t * fps))
    lo, hi = max(0, i - 2), min(len(env), i + 3)
    return float(env[lo:hi].max()) if hi > lo else 0.0


def band_at(bands, t):
    fps = SR / HOP
    i = int(round(t * fps))
    lo, hi = max(0, i - 2), min(len(bands["low"]), i + 3)
    v = {k: float(b[lo:hi].max()) / (b.max() + 1e-9) for k, b in bands.items()}
    return max(v, key=v.get), v


def music_span(loud, dur):
    fps = SR / HOP
    th = np.percentile(loud, 60) * 0.25
    on = np.where(loud > th)[0]
    start = on[0] / fps if len(on) else 0
    end = on[-1] / fps if len(on) else dur
    return start, min(dur, end)


def make_chart(env, bands, bt, beat_len, span, easy):
    start, end = span
    strong = np.array([strength_at(env, t) for t in bt])
    valid = (bt >= max(1.2, start + 0.3)) & (bt <= end - 1.0)
    vals = strong[valid]
    th_beat = np.percentile(vals, 55 if easy else 30)
    th_half = np.percentile(vals, 88)
    th_chord = np.percentile(vals, 93)
    notes = []
    last_lane_t = [-9, -9, -9, -9]
    last_t = -9
    alt = 0
    min_gap = 0.5 if easy else 0.16
    for k, t in enumerate(bt):
        if not valid[k]:
            continue
        cand = []
        if strong[k] >= th_beat:
            cand.append((t, strong[k]))
        if not easy and beat_len >= 0.36:
            h = t + beat_len / 2
            sh = strength_at(env, h)
            if sh >= th_half and h <= end - 1.0:
                cand.append((h, sh))
        for (tt, s) in cand:
            if tt - last_t < min_gap:
                continue
            b, _ = band_at(bands, tt)
            # 낮은 소리(킥 · 베이스)는 왼쪽, 높은 소리(하이햇 · 보컬 끝)는 오른쪽, 가운데는 번갈아
            if b == "low":
                pair = [0, 1]
            elif b == "high":
                pair = [2, 3]
            else:
                pair = [1, 2]
            lane = pair[alt % 2]
            alt += 1
            if tt - last_lane_t[lane] < 0.24:
                lane = pair[(alt) % 2]
            lanes = [lane]
            if not easy and s >= th_chord and k % 4 == 0:
                lanes.append({0: 2, 1: 3, 2: 0, 3: 1}[lane])
            for ln in lanes:
                notes.append({"lane": ln, "time": round(float(tt), 3)})
                last_lane_t[ln] = tt
            last_t = tt
    return notes


def main():
    src = sys.argv[1]
    out = []
    for fid, name in SONGS:
        x = np.fromfile(os.path.join(src, fid + ".f32"), dtype=np.float32)
        dur = len(x) / SR
        env, bands, loud = analyze(x)
        bpm = tempo(env)
        bt, beat_len = beats(env, bpm)
        span = music_span(loud, dur)
        normal = make_chart(env, bands, bt, beat_len, span, easy=False)
        easy = make_chart(env, bands, bt, beat_len, span, easy=True)
        out.append({"id": fid, "name": name, "src": f"/assets/audio/rhythm/{fid}.mp3", "bpm": round(bpm), "duration": round(dur, 2), "chart": normal, "easy": easy})
        print(f"{name}: BPM {bpm:.1f} · 길이 {dur:.0f}s · 보통 {len(normal)}개 ({len(normal)/dur:.2f}/s) · 쉬움 {len(easy)}개 ({len(easy)/dur:.2f}/s) · 음악 {span[0]:.1f}~{span[1]:.1f}s")
    js = "/* 리듬 톡톡 실제 노래 (scripts/rhythm-chart.py 가 음악을 분석해 만든 노트 · 손으로 고치지 않음) */\nwindow.RHYTHM_REAL_SONGS = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
    with open(os.path.join(ROOT, "games/rhythm/songs.js"), "w", encoding="utf8") as f:
        f.write(js)
    print("written", len(js), "bytes")


if __name__ == "__main__":
    main()
