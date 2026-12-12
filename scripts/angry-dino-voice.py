"""화난 공룡 달래주기 — 대사 녹음 파일 만들기 (무료 오픈소스 MeloTTS 한국어 · MIT)

  1) node scripts/angry-dino-voice.js > lines.json
  2) D:/tts/venv/Scripts/python scripts/angry-dino-voice.py lines.json
  3) node scripts/angry-dino-voice.js --manifest

이미 있는 파일은 건너뛰므로 대사를 고친 뒤 다시 돌리면 바뀐 대사만 새로 만든다.
"""
import json
import os
import subprocess
import sys
import tempfile

from melo.api import TTS

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "games", "angry-dino", "voice")
SPEED = float(os.environ.get("DINO_SPEED", "0.95"))  # 아이가 알아듣기 쉽게 살짝 천천히
PITCH = float(os.environ.get("DINO_PITCH", "1.0"))  # 1.0 = 원래 높이 (1.04 면 살짝 높게)


def main():
    lines = json.load(open(sys.argv[1], encoding="utf8"))
    os.makedirs(OUT, exist_ok=True)
    tts = TTS(language="KR", device="cuda")
    spk = tts.hps.data.spk2id["KR"]
    todo = [l for l in lines if not os.path.exists(os.path.join(OUT, l["key"] + ".mp3"))]
    print(f"녹음할 대사 {len(todo)} / 전체 {len(lines)}")
    tmp = tempfile.mkdtemp()
    for i, l in enumerate(todo):
        wav = os.path.join(tmp, l["key"] + ".wav")
        tts.tts_to_file(l["text"], spk, wav, speed=SPEED, quiet=True)
        af = ["silenceremove=start_periods=1:start_threshold=-50dB", "loudnorm=I=-16:TP=-1.5:LRA=11"]
        if PITCH != 1.0:
            af.insert(0, f"asetrate=44100*{PITCH},aresample=44100,atempo={1 / PITCH:.4f}")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-af", ",".join(af), "-ac", "1", "-ar", "44100", "-b:a", "64k", os.path.join(OUT, l["key"] + ".mp3")], check=True)
        os.remove(wav)
        if i % 20 == 0:
            print(f"{i + 1}/{len(todo)} {l['text']}")
    print("끝")


if __name__ == "__main__":
    main()
