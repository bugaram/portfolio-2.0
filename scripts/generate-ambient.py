"""Generate the original, royalty-free demo sound using only the Python standard library."""
import math
import struct
import wave
from pathlib import Path

rate = 22050
duration = 14
out = Path(__file__).resolve().parents[1] / 'public' / 'media' / 'interval.wav'
tones = [(130.8128, 0.18), (196.0, 0.10), (261.6256, 0.07), (329.6276, 0.045)]
with wave.open(str(out), 'wb') as audio:
    audio.setnchannels(2)
    audio.setsampwidth(2)
    audio.setframerate(rate)
    frames = bytearray()
    for i in range(duration * rate):
        t = i / rate
        envelope = min(1.0, t / 2.5, (duration - t) / 3.5)
        envelope = max(0, envelope) ** 1.5
        for channel in (0, 1):
            signal = sum(amplitude * math.sin(2 * math.pi * (freq + channel * 0.18) * t + .3 * math.sin(t * .6)) for freq, amplitude in tones)
            signal *= envelope * (.85 + .15 * math.sin(t * .7 + channel * .3))
            frames.extend(struct.pack('<h', int(signal * 22000)))
    audio.writeframes(frames)
print(f'Generated {out.name}: {duration}s original ambient audio')
