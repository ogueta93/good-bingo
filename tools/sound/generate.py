"""Generates the TV display's sound assets: voice clips, effects and music.

Run from the repository root:
    python3 -m venv tools/sound/.cache/venv
    tools/sound/.cache/venv/bin/pip install -r tools/sound/requirements.txt
    tools/sound/.cache/venv/bin/python -I tools/sound/generate.py

To only measure where the special phrases start in the existing clips:
    tools/sound/.cache/venv/bin/python -I tools/sound/generate.py phrase-starts
"""

import html
import json
import sys
import urllib.request
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / "tools/sound/.cache"
OUT = ROOT / "web/src/assets/sound"
USER_AGENT = {"User-Agent": "Mozilla/5.0"}

PIPER = "https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_ES/davefx/medium/"
KOKORO = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
MODELS = {
    "es_ES-davefx-medium.onnx": PIPER + "es_ES-davefx-medium.onnx",
    "es_ES-davefx-medium.onnx.json": PIPER + "es_ES-davefx-medium.onnx.json",
    "kokoro-v1.0.int8.onnx": KOKORO + "kokoro-v1.0.int8.onnx",
    "voices-v1.0.bin": KOKORO + "voices-v1.0.bin",
}


@dataclass(frozen=True)
class Source:
    name: str
    title: str
    author: str
    page: str
    download: str


EFFECTS = [
    Source("drum", "Bingo Spinner", "deltaknightone",
           "https://freesound.org/s/634197/", "https://cdn.freesound.org/previews/634/634197_247192-hq.mp3"),
    Source("roll", "Rolling Ball Loop", "SquirmTheVerm",
           "https://freesound.org/s/260778/", "https://cdn.freesound.org/previews/260/260778_4865436-hq.mp3"),
    Source("pop", "Bubble Pop", "TheBuilder15",
           "https://freesound.org/s/411462/", "https://cdn.freesound.org/previews/411/411462_6090639-hq.mp3"),
    Source("fail", "Fail Sound (Wa-Wa-Wah, with Staccato)", "YoshikaMiyafuji",
           "https://freesound.org/s/835112/", "https://cdn.freesound.org/previews/835/835112_10919444-hq.mp3"),
    Source("line-won", "Gewonnen2.mp3", "Kastenfrosch",
           "https://freesound.org/s/162458/", "https://cdn.freesound.org/previews/162/162458_311243-hq.mp3"),
    Source("bingo-won", "cheering and clapping crowd 2", "AlaskaRobotics",
           "https://freesound.org/s/221567/", "https://cdn.freesound.org/previews/221/221567_1282865-hq.mp3"),
]

MUSIC = [
    Source("bossa-nova", "8bit Bossa Nova", "Joth",
           "https://opengameart.org/content/bossa-nova", "https://opengameart.org/sites/default/files/8bit%20Bossa.mp3"),
    Source("mad-bossa", "Mad Bossa", "Spring Spring",
           "https://opengameart.org/content/mad-bossa",
           "https://opengameart.org/sites/default/files/audio_preview/mad_bossa.ogg.mp3"),
    Source("shop-theme", "Shop Theme", "CleytonKauffman",
           "https://opengameart.org/content/shop-theme",
           "https://opengameart.org/sites/default/files/Buy%20Something%20Full%21.mp3"),
    Source("two-left-socks", "Two Left Socks", "congusbongus",
           "https://opengameart.org/content/two-left-socks",
           "https://opengameart.org/sites/default/files/two_left_socks_0.ogg"),
    Source("elevator", "Short Elevator Music Loop", "BlondPanda",
           "https://freesound.org/s/659889/", "https://cdn.freesound.org/previews/659/659889_8927049-hq.mp3"),
    Source("electro-swing", "Electro Swing Vinyl Sound Music (Step to It)", "SG80_MED1A",
           "https://freesound.org/s/789403/", "https://cdn.freesound.org/previews/789/789403_12875463-hq.mp3"),
]

# How each effect is cut to fit the display animation: (seconds, window choice, fade-out seconds).
EFFECT_CUTS = {
    "drum": (1.65, "loudest", 0.25),
    "roll": (0.5, "loudest", 0.12),
    "pop": (0.4, "onset", 0.05),
    "fail": (2.2, "onset", 0.2),
    "line-won": (6.0, "onset", 0.6),
    "bingo-won": (8.0, "onset", 1.2),
}

ES_UNITS = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"]
ES_TEENS = ["diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve"]
ES_TWENTIES = ["veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis",
               "veintisiete", "veintiocho", "veintinueve"]
ES_TENS = {3: "treinta", 4: "cuarenta", 5: "cincuenta", 6: "sesenta", 7: "setenta", 8: "ochenta", 9: "noventa"}
ES_DIGITS = ["cero", *ES_UNITS[1:]]

EN_UNITS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"]
EN_TEENS = ["ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen",
            "nineteen"]
EN_TENS = {2: "twenty", 3: "thirty", 4: "forty", 5: "fifty", 6: "sixty", 7: "seventy", 8: "eighty", 9: "ninety"}
EN_DIGITS = ["zero", *EN_UNITS[1:]]

SPECIAL = {
    "es": {15: "La niña bonita", 22: "Los dos patitos", 25: "Navidad", 33: "La edad de Cristo",
           69: "El divertido", 88: "Las dos gordas", 90: "El abuelo"},
    "en": {15: "Young and keen", 22: "Two little ducks", 25: "Duck and dive", 33: "All the threes",
           69: "Either way up", 88: "Two fat ladies", 90: "Top of the shop"},
}

CLAIM_PHRASES = {
    "es": {
        "claimed-line": "Han cantado línea.",
        "claimed-bingo": "Han cantado bingo.",
        "won-line": "Línea correcta. Seguimos para bingo.",
        "won-bingo": "El bingo es bueno. Enhorabuena al ganador.",
        "rejected-line": "La línea no es correcta. Seguimos jugando.",
        "rejected-bingo": "El bingo no es válido. Seguimos jugando.",
    },
    "en": {
        "claimed-line": "Someone's called a line.",
        "claimed-bingo": "Someone's called bingo.",
        "won-line": "The line is good. Now playing for bingo.",
        "won-bingo": "The bingo is good. Congratulations to the winner.",
        "rejected-line": "The line is not correct. Play on.",
        "rejected-bingo": "The bingo is not valid. Play on.",
    },
}

VOICE_QUALITY = 0.6
MUSIC_QUALITY = 0.6
PEAK = 10 ** (-1 / 20)
MUSIC_RMS = 10 ** (-20 / 20)
SILENCE = 10 ** (-45 / 20)


def spanish(number: int) -> str:
    if number < 10:
        return ES_UNITS[number]
    if number < 20:
        return ES_TEENS[number - 10]
    if number < 30:
        return ES_TWENTIES[number - 20]
    tens, units = divmod(number, 10)
    return ES_TENS[tens] + (f" y {ES_UNITS[units]}" if units else "")


def english(number: int) -> str:
    if number < 10:
        return EN_UNITS[number]
    if number < 20:
        return EN_TEENS[number - 10]
    tens, units = divmod(number, 10)
    return EN_TENS[tens] + (f"-{EN_UNITS[units]}" if units else "")


def ball_text(locale: str, number: int) -> str:
    words, digits = (spanish, ES_DIGITS) if locale == "es" else (english, EN_DIGITS)
    parts = [words(number).capitalize() + "."]
    if number >= 10:
        parts.append(", ".join(digits[int(d)] for d in str(number)).capitalize() + ".")
    if number in SPECIAL[locale]:
        parts.append(SPECIAL[locale][number] + ".")
    return " ".join(parts)


def voice_texts(locale: str) -> dict[str, str]:
    texts = {f"ball-{number}": ball_text(locale, number) for number in range(1, 91)}
    texts.update(CLAIM_PHRASES[locale])
    return texts


def download(url: str, target: Path) -> Path:
    if not target.exists():
        target.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request(url, headers=USER_AGENT), timeout=120) as response:
            target.write_bytes(response.read())
    return target


def source_file(source: Source, folder: str) -> Path:
    suffix = Path(source.download).suffix
    return download(source.download, CACHE / folder / f"{source.name}{suffix}")


def write_mp3(path: Path, audio: np.ndarray, rate: int, quality: float) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(path, audio, rate, format="MP3", subtype="MPEG_LAYER_III", compression_level=quality)


def mono(audio: np.ndarray) -> np.ndarray:
    return audio.mean(axis=1) if audio.ndim > 1 else audio


def trim_silence(audio: np.ndarray, rate: int, padding: float = 0.04) -> np.ndarray:
    loud = np.flatnonzero(np.abs(mono(audio)) > SILENCE)
    if loud.size == 0:
        return audio
    pad = int(padding * rate)
    return audio[max(0, loud[0] - pad): loud[-1] + pad]


def normalize_peak(audio: np.ndarray) -> np.ndarray:
    peak = np.max(np.abs(audio))
    return audio * (PEAK / peak) if peak > 0 else audio


def fade(audio: np.ndarray, rate: int, fade_in: float, fade_out: float) -> np.ndarray:
    result = audio.copy()
    rise = min(len(result), int(fade_in * rate))
    fall = min(len(result), int(fade_out * rate))
    if rise:
        result[:rise] *= np.linspace(0, 1, rise)
    if fall:
        result[-fall:] *= np.linspace(1, 0, fall)
    return result


def loudest_window(audio: np.ndarray, length: int) -> np.ndarray:
    if len(audio) <= length:
        return audio
    energy = np.concatenate([[0.0], np.cumsum(audio ** 2)])
    sums = energy[length:] - energy[:-length]
    start = int(np.argmax(sums))
    return audio[start:start + length]


def cut_effect(audio: np.ndarray, rate: int, name: str) -> np.ndarray:
    seconds, choice, fade_out = EFFECT_CUTS[name]
    length = int(seconds * rate)
    clip = loudest_window(audio, length) if choice == "loudest" else trim_silence(audio, rate, 0.01)[:length]
    return normalize_peak(fade(clip, rate, 0.01, fade_out))


def generate_spanish_voice(texts: dict[str, str]) -> None:
    from piper import PiperVoice

    model = CACHE / "models/es_ES-davefx-medium.onnx"
    voice = PiperVoice.load(model)
    rate = voice.config.sample_rate
    for key, text in texts.items():
        audio = np.concatenate([chunk.audio_float_array for chunk in voice.synthesize(text)])
        write_mp3(OUT / "voice/es" / f"{key}.mp3", normalize_peak(trim_silence(audio, rate)), rate, VOICE_QUALITY)


def generate_english_voice(texts: dict[str, str]) -> None:
    from kokoro_onnx import Kokoro

    kokoro = Kokoro(str(CACHE / "models/kokoro-v1.0.int8.onnx"), str(CACHE / "models/voices-v1.0.bin"))
    for key, text in texts.items():
        audio, rate = kokoro.create(text, voice="bm_george", speed=1.0, lang="en-gb")
        write_mp3(OUT / "voice/en" / f"{key}.mp3", normalize_peak(trim_silence(audio, rate)), rate, VOICE_QUALITY)


PAUSE_DB = -40
PAUSE_FRAME_S = 0.01
MIN_PAUSE_S = 0.08
PHRASE_SEARCH_FROM = 0.4


def pauses(audio: np.ndarray, rate: int) -> list[tuple[float, float]]:
    """(start, length) in seconds of every quiet stretch inside the clip."""
    frame = int(PAUSE_FRAME_S * rate)
    count = len(audio) // frame
    rms = np.sqrt((audio[: count * frame].reshape(count, frame) ** 2).mean(axis=1))
    quiet = 20 * np.log10(rms + 1e-9) < PAUSE_DB
    found, index = [], 0
    while index < count:
        end = index
        while end < count and quiet[end]:
            end += 1
        if end > index and index > 0 and end < count and (end - index) * PAUSE_FRAME_S >= MIN_PAUSE_S:
            found.append((index * PAUSE_FRAME_S, (end - index) * PAUSE_FRAME_S))
        index = max(end, index + 1)
    return found


def phrase_start(audio: np.ndarray, rate: int) -> float:
    # The phrase follows the digits; the pause before it is the longest one past the first 40 % of
    # the clip. "The last pause" fails because the English voice also pauses briefly inside phrases.
    duration = len(audio) / rate
    late = [pause for pause in pauses(audio, rate) if pause[0] >= PHRASE_SEARCH_FROM * duration]
    start, length = max(late, key=lambda pause: pause[1])
    return start + length


def write_phrase_starts() -> dict[str, dict[str, int]]:
    starts = {}
    for locale, phrases in SPECIAL.items():
        starts[locale] = {}
        for number in sorted(phrases):
            audio, rate = sf.read(OUT / f"voice/{locale}/ball-{number}.mp3", dtype="float32")
            starts[locale][str(number)] = round(phrase_start(mono(audio), rate) * 1000)
    (OUT / "voice/phrase-starts.json").write_text(json.dumps(starts, indent=2) + "\n")
    return starts


def generate_effects() -> dict[str, float]:
    durations = {}
    for source in EFFECTS:
        audio, rate = sf.read(source_file(source, "effects"), dtype="float32")
        clip = cut_effect(mono(audio), rate, source.name)
        write_mp3(OUT / "effects" / f"{source.name}.mp3", clip, rate, VOICE_QUALITY)
        durations[source.name] = len(clip) / rate
    return durations


def generate_music() -> dict[str, float]:
    durations = {}
    for source in MUSIC:
        audio, rate = sf.read(source_file(source, "music"), dtype="float32", always_2d=True)
        audio = trim_silence(audio, rate, 0.0)
        rms = np.sqrt(np.mean(audio ** 2))
        audio = np.clip(audio * (MUSIC_RMS / rms), -PEAK, PEAK)
        write_mp3(OUT / "music" / f"{source.name}.mp3", audio, rate, MUSIC_QUALITY)
        durations[source.name] = len(audio) / rate
    return durations


def credits() -> str:
    rows = [f"| {kind} `{s.name}` | [{s.title}]({s.page}) | {s.author} | CC0 1.0 |"
            for kind, sources in (("Effect", EFFECTS), ("Music", MUSIC)) for s in sources]
    return "\n".join([
        "# Sound credits",
        "",
        "Generated by `tools/sound/generate.py`. Every sound below is public domain (CC0 1.0); credit is given anyway.",
        "",
        "| Asset | Source | Author | Licence |",
        "|---|---|---|---|",
        *rows,
        "",
        "## Voices",
        "",
        "- Spanish clips (`voice/es`): synthesized with [Piper](https://github.com/OHF-Voice/piper1-gpl) using the "
        "[`es_ES-davefx-medium`](https://huggingface.co/rhasspy/piper-voices/tree/main/es/es_ES/davefx/medium) "
        "voice, trained on a CC0 dataset.",
        "- English clips (`voice/en`): synthesized with [Kokoro](https://github.com/hexgrad/kokoro) (Apache-2.0) "
        "using the `bm_george` voice through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx).",
        "",
    ])


def review_page(texts: dict[str, dict[str, str]]) -> str:
    def row(path: str, label: str) -> str:
        return f'<tr><td>{html.escape(label)}</td><td><audio controls preload="none" src="{path}"></audio></td></tr>'

    sections = []
    for locale, entries in texts.items():
        rows = "".join(row(f"{OUT}/voice/{locale}/{key}.mp3", f"{key}: {text}") for key, text in entries.items())
        sections.append(f"<h2>Voz {locale}</h2><table>{rows}</table>")
    for folder, sources in (("effects", EFFECTS), ("music", MUSIC)):
        rows = "".join(row(f"{OUT}/{folder}/{s.name}.mp3", f"{s.name}: {s.title}") for s in sources)
        sections.append(f"<h2>{folder}</h2><table>{rows}</table>")
    style = ("body{font-family:system-ui,sans-serif;background:#111;color:#eee;max-width:60rem;margin:2rem auto}"
             "td{padding:.2rem .6rem;border-bottom:1px solid #333}audio{height:2rem}")
    return f'<!DOCTYPE html><html><meta charset="utf-8"><title>Sound review</title><style>{style}</style>' \
           f'<h1>Sound review</h1>{"".join(sections)}</html>'


def main() -> None:
    if sys.argv[1:] == ["phrase-starts"]:
        print(json.dumps(write_phrase_starts(), indent=1))
        return
    for name, url in MODELS.items():
        download(url, CACHE / "models" / name)
    texts = {locale: voice_texts(locale) for locale in ("es", "en")}
    generate_spanish_voice(texts["es"])
    generate_english_voice(texts["en"])
    durations = {"effects": generate_effects(), "music": generate_music()}
    write_phrase_starts()
    (OUT / "CREDITS.md").write_text(credits())
    (CACHE / "review.html").write_text(review_page(texts))
    print(json.dumps(durations, indent=1))


if __name__ == "__main__":
    main()
