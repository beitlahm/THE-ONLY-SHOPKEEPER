# Sound mixing scripts

How every file in src/audio was made: `mix.py` (helpers) and `recipes.py` (one recipe per sound: which
recordings, offsets, gains, pitch). Clone the three CC0 libraries listed in CREDITS-SOUNDS.md into
/tmp/dl/{vcsl,kenney,cyb} and run `python3 recipes.py [name ...]` to rebuild them into ./out.
