"""서재 효과음 합성 스크립트 (numpy + ffmpeg).

- fireplace.mp3   : 30초 이음매 없는 벽난로 소리 (낮은 불꽃 울림 + 쉭쉭 소리 + 탁탁 튀는 소리)
- page-flip-1~3.mp3 : 책장 넘기는 소리
- winter-library-bgm-loop.mp3 : AI 배경음악의 끝과 처음을 교차 페이드해 자연스럽게 반복되도록 가공

사용: python3 tools/make_audio.py [fire|flip|bgm]  (프로젝트 루트에서, 생략하면 전부)
"""
import subprocess
import numpy as np

SR = 44100
OUT = 'public/audio'
rng = np.random.default_rng(7)


def shaped_noise(n, mag_fn, channels=2):
    """FFT 영역에서 스펙트럼을 깎아 만든 노이즈. 결과가 주기적이라 그대로 반복해도 이음매가 없다."""
    freqs = np.fft.rfftfreq(n, 1 / SR)
    mag = mag_fn(np.maximum(freqs, 1.0))
    out = []
    for _ in range(channels):
        spec = (rng.standard_normal(len(freqs)) + 1j * rng.standard_normal(len(freqs))) * mag
        x = np.fft.irfft(spec, n)
        out.append(x / (np.abs(x).max() + 1e-9))
    return np.stack(out, 1)


def periodic_lfo(n, cycles_list, amps):
    t = np.arange(n) / n
    v = np.zeros(n)
    for c, a in zip(cycles_list, amps):
        v += a * np.sin(2 * np.pi * (c * t + rng.random()))
    return v


def burst(length, center, q, decay):
    """짧은 '탁' 소리: 대역 통과된 노이즈 + 지수 감쇠"""
    m = max(8, int(length))
    x = rng.standard_normal(m)
    f = np.fft.rfftfreq(m, 1 / SR)
    spec = np.fft.rfft(x) * np.exp(-0.5 * ((f - center) / (center / q)) ** 2)
    y = np.fft.irfft(spec, m)
    env = np.exp(-np.arange(m) / (decay * SR))
    env[: min(6, m)] *= np.linspace(0, 1, min(6, m))
    y = y * env
    return y / (np.abs(y).max() + 1e-9)


def write(name, data, bitrate='128k'):
    data = np.clip(data, -1, 1)
    pcm = (data * 32767).astype('<i2').tobytes()
    ch = data.shape[1] if data.ndim == 2 else 1
    subprocess.run(
        ['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', str(ch), '-i', '-',
         '-c:a', 'libmp3lame', '-b:a', bitrate, f'{OUT}/{name}'],
        input=pcm, check=True)


def fireplace(seconds=30):
    n = SR * seconds
    # 1) 낮게 웅웅대는 불꽃 (갈색 노이즈 → 저역 통과)
    rumble = shaped_noise(n, lambda f: (1 / f) * np.exp(-f / 160))
    breath = 0.75 + 0.25 * periodic_lfo(n, [3, 7, 13], [0.6, 0.3, 0.2])
    rumble *= breath[:, None] * 0.32
    # 2) 가스가 새는 듯한 부드러운 쉭 소리
    hiss = shaped_noise(n, lambda f: np.exp(-0.5 * ((np.log(f) - np.log(3500)) / 0.6) ** 2))
    hiss *= (0.5 + 0.5 * periodic_lfo(n, [5, 11, 17], [0.5, 0.3, 0.2]))[:, None] * 0.018
    out = rumble + hiss
    # 3) 탁탁 튀는 소리 (군집 포아송 과정)
    t = 0.0
    while t < seconds:
        t += rng.exponential(0.11)
        cluster = rng.integers(1, 5) if rng.random() < 0.35 else 1
        tt = t
        for _ in range(cluster):
            tt += rng.exponential(0.018)
            big = rng.random() < 0.06
            if big:  # 장작이 갈라지는 '딱'
                b = burst(SR * 0.06, rng.uniform(500, 1400), 1.2, rng.uniform(0.008, 0.02)) * rng.uniform(0.6, 1.0)
            else:
                b = burst(SR * rng.uniform(0.002, 0.012), rng.uniform(1500, 7000), rng.uniform(0.8, 2.5),
                          rng.uniform(0.0008, 0.003)) * min(1.0, rng.pareto(2.0) * 0.18 + 0.08)
            pan = rng.uniform(0.25, 0.75)
            start = int(tt * SR) % n
            idx = (start + np.arange(len(b))) % n  # 끝을 넘어가면 처음으로 → 이음매 없음
            out[idx, 0] += b * (1 - pan) * 1.4
            out[idx, 1] += b * pan * 1.4
    out /= np.abs(out).max()
    # 큰 '딱' 소리만 살짝 눌러 전체 음량을 고르게 (소프트 리미터)
    out = np.tanh(out * 3.0) / np.tanh(3.0)
    write('fireplace.mp3', out * 0.8)


def page_flip(i, seconds=0.62):
    """부드러운 책장 넘김: 높은 '치익' 대신 낮고 둥근 '사락' + 살며시 내려앉는 숨소리"""
    n = int(SR * seconds)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n + 2048)
    hop, size = 256, 2048
    win = np.hanning(size)
    ff = np.fft.rfftfreq(size, 1 / SR)
    soft_top = np.exp(-(ff / 2600) ** 2)  # 3kHz 위를 둥글게 깎아 귀에 거슬리는 고음 제거
    y = np.zeros(n + size)
    for s in range(0, n, hop):
        pos = s / n
        # 종이가 들렸다 내려앉으며 가운데 음역이 살짝 올라갔다 내려옴
        center = 520 + (600 + 120 * i) * np.sin(np.pi * min(1.0, pos * 1.3))
        band = np.exp(-0.5 * ((np.log(np.maximum(ff, 20)) - np.log(center)) / 0.75) ** 2)
        seg = noise[s:s + size] * win
        y[s:s + size] += np.fft.irfft(np.fft.rfft(seg) * band * soft_top, size) * win
    y = y[:n]
    # 매끄럽게 부풀었다 사라지는 모양 (갑자기 튀는 시작 없음)
    rise = 0.12 + 0.02 * i
    env = np.where(t < rise, np.sin(0.5 * np.pi * t / rise) ** 2, np.exp(-(t - rise) / (0.09 + 0.015 * i)))
    # 종이가 펄럭이는 느린 일렁임 (무작위 튐 대신 부드러운 떨림)
    env *= 1 + 0.18 * np.sin(2 * np.pi * (14 + 3 * i) * t + rng.random() * 6.28)
    y *= env
    # 마지막에 종이가 내려앉는 아주 작은 '후'
    land_at = int(SR * (0.24 + 0.03 * i))
    m = int(SR * 0.12)
    puff = np.fft.irfft(np.fft.rfft(rng.standard_normal(m)) * np.exp(-(np.fft.rfftfreq(m, 1 / SR) / 300) ** 2), m)
    tm = np.arange(m) / SR
    puff *= np.sin(np.pi * np.minimum(tm / 0.015, 0.5)) * np.exp(-tm / 0.035)
    puff /= np.abs(puff).max() + 1e-9
    y /= np.abs(y).max()
    y[land_at:land_at + m] += puff[: max(0, n - land_at)] * 0.12
    fade = int(SR * 0.04)
    y[-fade:] *= np.linspace(1, 0, fade)
    y /= np.abs(y).max()
    stereo = np.stack([y * 0.9, y * 0.8], 1) * 0.6
    write(f'page-flip-{i}.mp3', stereo, '96k')


def bgm_loop(src='tools/source/winter-library-bgm.mp3', fade=4.0):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', src, '-f', 's16le', '-ac', '2', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, '<i2').reshape(-1, 2).astype(np.float32) / 32768
    f = int(fade * SR)
    head, body = a[:f], a[f:].copy()
    ramp = np.linspace(0, 1, f)[:, None]
    # 끝 4초를 시작 4초와 등전력 교차 → 반복 지점이 자연스럽게 이어짐
    body[-f:] = body[-f:] * np.cos(ramp * np.pi / 2) + head * np.sin(ramp * np.pi / 2)
    write('winter-library-bgm-loop.mp3', body, '128k')


if __name__ == '__main__':
    import sys
    only = sys.argv[1:]  # 예: python3 tools/make_audio.py flip
    if not only or 'fire' in only:
        fireplace()
    if not only or 'flip' in only:
        for i in (1, 2, 3):
            page_flip(i)
    if not only or 'bgm' in only:
        bgm_loop()
    print('done')
