"""Exercise mixed Markdown media, remote file URLs and responsive grouping in Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.environ.get('CHECK_URL', 'http://127.0.0.1:8787')
root = Path(__file__).resolve().parents[1]
shots = Path(r'C:\Users\ygor\AppData\Local\Temp\opencode\portfolio-2')
document = '''# Arquivo misto

Antes da foto ![Foto inline](/media/night.jpg) e depois da foto.

![Foto dois](/media/night.jpg)

![Foto três](/media/avatar.jpg)

[Trilha remota](https://media.portfolio.test/song.wav?signature=test)

https://media.portfolio.test/clip.mp4?signature=test

## Dentro de lista

- Texto da lista.

  ![Foto na lista](/media/night.jpg)
  [Áudio na lista](https://media.portfolio.test/audio?token=test "audio")

## Dentro de citação

> Texto da citação.
>
> ![Foto na citação](/media/night.jpg)
> ![Vídeo na citação](https://media.portfolio.test/clip.mp4?variant=quote)

## Sem extensão

[Áudio sem extensão](https://media.portfolio.test/audio "audio")

![Vídeo sem extensão](https://media.portfolio.test/video "video")

## Outro ponto

Texto antes. [Outro áudio](https://media.portfolio.test/song.wav?variant=end) Texto depois.
'''

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={'width': 1440, 'height': 1000})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    # Cross-origin file responses use real media bytes, with no dependency on a third-party host.
    def remote(route):
        video = '/clip.mp4' in route.request.url or '/video' in route.request.url
        route.fulfill(path=str(root / 'public/media' / ('flower.mp4' if video else 'interval.wav')),
                      content_type='video/mp4' if video else 'audio/wav')

    page.route('https://media.portfolio.test/**', remote)
    page.goto(base)
    page.wait_for_load_state('networkidle')
    page.locator('input[type=file]').set_input_files({'name': 'mixed.md', 'mimeType': 'text/markdown', 'buffer': document.encode('utf-8')})
    expect(page.locator('.markdown h1')).to_have_text('Arquivo misto')
    expect(page.locator('.markdown audio')).to_have_count(4)
    expect(page.locator('.markdown video')).to_have_count(3)
    expect(page.locator('.markdown .image-open')).to_have_count(5)
    expect(page.locator('.markdown li .media-grid')).to_have_count(2)
    expect(page.locator('.markdown blockquote .media-grid')).to_have_count(2)
    expect(page.locator('.markdown p .media-embed')).to_have_count(0)
    expect(page.locator('.markdown')).to_contain_text('e depois da foto.')
    expect(page.locator('.markdown')).to_contain_text('Texto depois.')
    assert page.locator('.media-grid').filter(has=page.locator('.image-open')).count() >= 3

    media = page.locator('.markdown audio, .markdown video')
    media.evaluate_all('(items) => items.forEach(item => item.load())')
    page.wait_for_function('() => Array.from(document.querySelectorAll(".markdown audio,.markdown video")).every(item => item.readyState >= 1)')
    assert media.evaluate_all('(items) => items.every(item => item.paused)'), 'No media should autoplay'
    page.get_by_role('button', name='Reproduzir Trilha remota', exact=True).click()
    page.wait_for_function('() => document.querySelector("audio").currentTime > .1')
    page.get_by_role('button', name='Pausar Trilha remota', exact=True).click()
    page.get_by_role('button', name='Reproduzir Áudio sem extensão', exact=True).click()
    page.wait_for_function('() => document.querySelectorAll("audio")[2].currentTime > .1')
    page.get_by_role('button', name='Pausar Áudio sem extensão', exact=True).click()
    for index, video in enumerate(page.locator('.markdown video').all()):
        video.evaluate('(item) => item.play()')
        page.wait_for_function('(index) => document.querySelectorAll(".markdown video")[index].currentTime > .1', arg=index)
        video.evaluate('(item) => item.pause()')

    for width in [1440, 1024, 768, 390, 320]:
        page.set_viewport_size({'width': width, 'height': 1000})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.locator('.preview-scroll').evaluate('(node) => node.scrollWidth <= node.clientWidth + 1')
        assert page.locator('.media-grid').evaluate_all('''groups => groups.every(group => {
          const items=Array.from(group.children).map(item=>item.getBoundingClientRect());
          return items.every((a,i)=>items.slice(i+1).every(b=>a.right<=b.left+1 || b.right<=a.left+1 || a.bottom<=b.top+1 || b.bottom<=a.top+1));
        })'''), f'Overlapping media at {width}'
        page.locator('.preview-scroll').evaluate('(node) => node.scrollTop=0')
        page.screenshot(path=str(shots / f'mixed-media-{width}.png'), full_page=True)
        if width in [1440, 390]:
            page.locator('.media-grid').filter(has=page.locator('.image-open')).nth(1).screenshot(path=str(shots / f'gallery-{width}.png'))
    assert not errors, errors
    browser.close()
print('PASS: multiple images/audio/video, inline text order, list/quote grouping, cross-origin URLs, query strings, extensionless media and no overlap/overflow at 320–1440px.')
