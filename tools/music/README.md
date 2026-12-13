# Music loops

`mkloop.py` makes a seamless loop file from a song: it keeps the song up to the loop end, then folds
the ring-out after it onto the start of the loop. The game plays from 0 once, then loops between the
printed loopStart and loopEnd (copy them into TRACKS in src/audio/music.ts).

    ffmpeg -i song.wav -ac 2 -ar 44100 -f f32le song.f32
    python3 mkloop.py song.f32 out.f32 LOOP_START LOOP_END GAIN_DB
    ffmpeg -f f32le -ar 44100 -ac 2 -i out.f32 -c:a libmp3lame -b:a 96k out.mp3

Used: tengen toppa 0 41.739 -6.2 / our monkeys are carnivors 13.281 24.575 1.3 / davina triumph 0 23.88 0.5
(loop points are whole phrases found from the waveform; gains bring all three to about -16 LUFS).
