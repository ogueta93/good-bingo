# Sound generation

`generate.py` builds every sound the TV display plays and writes them to `web/src/assets/sound/`:

- `voice/es` and `voice/en`: every ball (number, digits and the special-number phrase) and the claim phrases.
- `effects`: the draw and claim-outcome effects, cut and levelled to the display animation.
- `music`: the background music tracks, levelled to the same loudness.
- `voice/phrase-starts.json`: when the phrase starts in each special ball clip, in milliseconds, so the TV can show the number's scene as the phrase is said.
- `CREDITS.md`: source, author and licence of every sound.

The generated files are committed, so the web build never needs this tool.

## Running

```sh
python3 -m venv tools/sound/.cache/venv
tools/sound/.cache/venv/bin/pip install -r tools/sound/requirements.txt
tools/sound/.cache/venv/bin/python -I tools/sound/generate.py
```

The voice models and source sounds are downloaded into `tools/sound/.cache/` (ignored by git). The script also writes `tools/sound/.cache/review.html`, a page to listen to every generated clip.

To change a phrase, edit the tables in `generate.py` (`SPECIAL`, `CLAIM_PHRASES`) and run it again. Texts are written without exclamation marks on purpose: the voices sound forced with them.

To only measure the phrase starts of the existing clips, without regenerating anything:

```sh
tools/sound/.cache/venv/bin/python -I tools/sound/generate.py phrase-starts
```
