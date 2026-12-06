"""Browser checks against the running development or production server."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.environ.get('CHECK_URL', 'http://127.0.0.1:5173')
shots = Path(r'C:\Users\ygor\AppData\Local\Temp\opencode\portfolio-2')
shots.mkdir(parents=True, exist_ok=True)
results = []

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    context = browser.new_context(viewport={'width': 1440, 'height': 1000}, accept_downloads=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(base)
    page.wait_for_load_state('networkidle', timeout=45000)
    expect(page.locator('.markdown h1')).to_contain_text('Ygor / Full Stack')
    expect(page.get_by_role('tab')).to_have_count(3)
    expect(page.get_by_role('tab', name='notes.md')).to_have_count(0)
    expect(page.get_by_role('tab', name='media.md')).to_have_count(0)
    expect(page.locator('.stack-icon')).to_have_count(21)
    expect(page.locator('.stack-row')).to_have_text('')
    page.get_by_role('button', name='Dart', exact=True).hover()
    expect(page.get_by_role('tooltip')).to_contain_text('Dart')
    page.get_by_role('button', name='GitHub Actions', exact=True).focus()
    expect(page.get_by_role('tooltip')).to_contain_text('GitHub Actions')
    page.keyboard.press('Escape')
    page.screenshot(path=str(shots / 'desktop-1440.png'), full_page=True)
    results.append('README renders with real UTF-8 content')

    for width, height in [(1920, 1080), (1440, 900), (1024, 900), (820, 1180), (768, 1024), (390, 844), (320, 740)]:
        page.set_viewport_size({'width': width, 'height': height})
        page.evaluate('window.scrollTo(0,0)')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'Horizontal overflow at {width}'
        assert page.locator('.avatar').evaluate('(img) => img.complete && img.naturalWidth > 0')
        if width >= 1024:
            profile_box = page.locator('.avatar').bounding_box()
            editor_box = page.locator('.editor').bounding_box()
            assert abs(profile_box['y'] - editor_box['y']) <= 1
            available = page.locator('.main-layout').bounding_box()['width']
            assert editor_box['width'] > available * 0.6
            assert profile_box['x'] >= 40, 'Desktop needs breathing room at its edges'
        page.screenshot(path=str(shots / f'layout-{width}.png'), full_page=True)
        results.append(f'{width}px layout: no page overflow, avatar visible')

    page.set_viewport_size({'width': 1440, 'height': 1000})
    page.get_by_role('button', name='Editar Markdown', exact=True).click()
    source = page.get_by_role('textbox', name='Código de README.md')
    original = source.input_value()
    edited = original + '\n\n## Verificação UTF-8\n\nAção, música, 日本語 e coração.\n'
    source.fill(edited)
    source.press('Control+s')
    expect(page.get_by_role('status')).to_contain_text('Salvo neste navegador')
    page.get_by_role('button', name='Visualizar Markdown', exact=True).click()
    expect(page.locator('.markdown')).to_contain_text('Ação, música, 日本語 e coração.')
    page.reload()
    page.wait_for_load_state('networkidle')
    expect(page.locator('.markdown')).to_contain_text('Ação, música, 日本語 e coração.')
    page.locator('.file-menu summary').click()
    with page.expect_download() as pending:
        page.get_by_role('button', name='Baixar Markdown', exact=True).click()
    download = pending.value
    assert Path(download.path()).read_text(encoding='utf-8') == edited
    page.get_by_role('button', name='restaurar original', exact=True).click()
    expect(page.locator('.markdown')).not_to_contain_text('Verificação UTF-8')
    results.append('Edit, Ctrl+S, reload persistence, UTF-8 export and restore')

    page.locator('input[type=file]').set_input_files({'name': 'test.md', 'mimeType': 'text/markdown', 'buffer': '# Importado\n\nCoração e 日本語.\n'.encode('utf-8')})
    expect(page.locator('.markdown h1')).to_contain_text('Importado')
    page.locator('input[type=file]').set_input_files({'name': 'unsafe.md', 'mimeType': 'text/markdown', 'buffer': b'# Safe rendering\n\n[unsafe](javascript:alert(1))\n\n<script>window.untrustedMarkdownExecuted=true</script>\n'})
    expect(page.locator('.markdown h1')).to_contain_text('Safe rendering')
    assert page.locator('.markdown a[href^="javascript:"]').count() == 0
    assert page.evaluate('window.untrustedMarkdownExecuted') is None
    # Restore unsaved imported text using a clean reload; import is deliberately local.
    page.reload()
    page.wait_for_load_state('networkidle')
    expect(page.locator('.markdown h1')).to_contain_text('Ygor / Full Stack')
    results.append('UTF-8 Markdown import; raw scripts and javascript URLs blocked')

    page.get_by_role('button', name='Notas', exact=True).click()
    expect(page.locator('.markdown h1')).to_contain_text('Notas')
    expect(page.get_by_role('button', name='Voltar ao README')).to_be_visible()
    page.go_back()
    expect(page.locator('.markdown h1')).to_contain_text('Ygor / Full Stack')
    page.get_by_role('button', name='Notas', exact=True).click()
    page.get_by_role('button', name='English', exact=True).click()
    expect(page.locator('.markdown h1')).to_contain_text('Notes')
    assert page.locator('html').get_attribute('lang') == 'en'
    page.get_by_role('button', name='Português', exact=True).click()
    page.get_by_role('button', name='Voltar ao README').click()
    page.get_by_role('button', name='Mídia', exact=True).click()
    expect(page.locator('.markdown video')).to_have_count(1)
    expect(page.locator('.markdown audio')).to_have_count(1)
    page.locator('audio').evaluate('(audio) => audio.load()')
    page.wait_for_function('() => document.querySelector("audio").readyState >= 1')
    page.get_by_role('button', name='Reproduzir intervalo.wav', exact=True).click()
    page.wait_for_function('() => document.querySelector("audio").currentTime > 0.2')
    page.get_by_role('button', name='Pausar intervalo.wav', exact=True).click()
    assert page.locator('audio').evaluate('(audio) => audio.paused')
    page.get_by_role('slider', name='Posição de intervalo.wav').fill('5')
    assert page.locator('audio').evaluate('(audio) => audio.currentTime >= 4.9')
    page.get_by_role('button', name='Silenciar', exact=True).click()
    assert page.locator('audio').evaluate('(audio) => audio.muted')
    results.append('Audio metadata, playback, pause, seek and mute')

    video = page.locator('.markdown video')
    video.scroll_into_view_if_needed()
    video.evaluate('(video) => video.play()')
    page.wait_for_function('() => document.querySelector("video").currentTime > 0.1')
    video.evaluate('(video) => video.pause()')
    results.append('Embedded video plays')
    page.get_by_role('button', name='Ampliar Rua iluminada à noite', exact=True).click()
    expect(page.locator('.image-dialog')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.locator('.image-dialog')).not_to_be_visible()
    results.append('Image lightbox opens and closes with Escape')

    page.locator('.file-menu summary').click()
    page.get_by_role('button', name='Expandir janela', exact=True).click()
    expect(page.locator('.editor')).to_have_class('editor editor-expanded')
    page.keyboard.press('Escape')
    expect(page.locator('.editor')).to_have_class('editor')
    expect(page.locator('.noise-layer, .noise-control')).to_have_count(0)
    assert not page.locator('.markdown [data-line], .md-syntax').count()
    page.get_by_role('button', name='Editar Markdown', exact=True).hover()
    expect(page.get_by_role('tooltip')).to_contain_text('Editar Markdown')
    results.append('File actions menu, expand, Escape and Radix tooltip; static effect and preview line numbers removed')

    page.get_by_role('tab', name='projects.md', exact=False).click()
    expect(page.locator('.markdown h1')).to_contain_text('Projetos')
    page.locator('.repo-meta').first.wait_for()
    for meta in page.locator('.repo-meta').all():
        language = meta.locator(':scope > span').nth(0).bounding_box()
        stars = meta.locator(':scope > span').nth(1).bounding_box()
        assert stars['x'] - (language['x'] + language['width']) >= 19, 'Language and stars need a clear gap'
    page.screenshot(path=str(shots / 'projects.png'), full_page=True)
    profile_response = page.request.get(base + '/api/profile')
    assert profile_response.ok
    public = profile_response.json()
    assert not any(key in profile_response.text().lower() for key in ['client_secret', 'refresh_token', 'api_key', 'github_token'])
    state_response = page.request.get(base + '/api/state', timeout=60000)
    assert state_response.ok
    assert isinstance(state_response.json().get('discord'), dict)
    results.append({'integrations': public['configured'], 'github_cards': page.locator('.repo').count(), 'state_api': state_response.status})

    # Deterministic states exercise the unified component even without live music.
    fixture = state_response.json()
    fixture['nowPlaying'] = {'track': 'Faixa de teste', 'artist': 'Artista de teste', 'album': 'Álbum', 'artUrl': base + '/media/avatar.jpg', 'progressMs': 181000, 'durationMs': 300000, 'isPlaying': True, 'source': 'Discord Spotify', 'url': 'https://open.spotify.com/'}
    lyric_fixture = {'synced': True, 'provider': 'fixture', 'lines': [{'time': i * 5000, 'text': f'Verso de teste {i}'} for i in range(60)]}
    page.route('**/api/state', lambda route: route.fulfill(json=fixture))
    page.route('**/api/lyrics?*', lambda route: route.fulfill(json=lyric_fixture))
    page.reload()
    page.wait_for_load_state('networkidle')
    expect(page.locator('.presence-card')).to_have_count(1)
    expect(page.locator('.presence-card')).to_have_attribute('data-mode', 'music')
    expect(page.locator('.presence-source')).to_contain_text('Spotify')
    expect(page.locator('.presence-title')).to_have_text('Faixa de teste')
    page.get_by_role('tab', name='README.md', exact=True).click()
    page.locator('.markdown audio').wait_for(state='attached')
    page.evaluate('window.mediaBeforeRefresh = document.querySelector(".markdown audio"); window.stackBeforeRefresh = document.querySelector(".stack-icon")')
    fixture['nowPlaying']['track'] = 'Faixa atualizada'
    with page.expect_response('**/api/state'):
        page.evaluate('document.dispatchEvent(new Event("visibilitychange"))')
    expect(page.locator('.presence-title')).to_have_text('Faixa atualizada')
    assert page.evaluate('window.mediaBeforeRefresh === document.querySelector(".markdown audio") && window.stackBeforeRefresh === document.querySelector(".stack-icon")'), 'Presence refresh must preserve media and stack DOM nodes'
    results.append('Presence refresh preserves Markdown audio and stack tooltip nodes')
    initial = float(page.get_by_role('progressbar').get_attribute('aria-valuenow'))
    page.wait_for_function('(before) => Number(document.querySelector("[role=progressbar]").getAttribute("aria-valuenow")) > before', arg=initial)
    page.get_by_role('button', name='Ver a letra', exact=True).click()
    expect(page.locator('.music-dialog')).to_be_visible()
    expect(page.locator('.music-lyrics p.current')).to_have_text('Verso de teste 36')
    page.wait_for_function('''() => {
      const c=document.querySelector('.music-lyrics'), a=c.querySelector('.current');
      const cr=c.getBoundingClientRect(), ar=a.getBoundingClientRect();
      return ar.top>=cr.top && ar.bottom<=cr.bottom;
    }''')
    page.locator('.music-lyrics').hover()
    page.mouse.wheel(0, -500)
    expect(page.get_by_role('button', name='Acompanhar letra')).to_be_visible()
    page.get_by_role('button', name='Acompanhar letra').click()
    expect(page.get_by_role('button', name='Acompanhar letra')).not_to_be_visible()
    page.screenshot(path=str(shots / 'lyrics-desktop.png'))
    page.set_viewport_size({'width': 390, 'height': 844})
    page.wait_for_function('''() => {
      const c=document.querySelector('.music-lyrics'), a=c.querySelector('.current');
      const cr=c.getBoundingClientRect(), ar=a.getBoundingClientRect();
      return ar.top>=cr.top && ar.bottom<=cr.bottom;
    }''')
    page.screenshot(path=str(shots / 'lyrics-mobile.png'))
    page.keyboard.press('Escape')
    page.locator('.presence-title').click()
    expect(page.locator('.music-lyrics')).to_be_visible()
    expect(page.get_by_role('link', name='Abrir no Spotify')).to_have_attribute('href', 'https://open.spotify.com/')
    page.get_by_role('button', name='Fechar letra', exact=True).click()
    page.set_viewport_size({'width': 390, 'height': 844})
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.screenshot(path=str(shots / 'music-390.png'), full_page=True)
    fixture['nowPlaying']['isPlaying'] = False
    page.reload()
    page.wait_for_load_state('networkidle')
    expect(page.locator('.presence-card')).to_have_count(1)
    expect(page.locator('.presence-card')).to_have_attribute('data-mode', 'discord')
    expect(page.locator('.presence-source')).to_have_text('Discord')
    expect(page.get_by_role('button', name='Abrir perfil musical')).to_have_count(0)
    expect(page.locator('a[href*="last.fm"], .music-stats, .music-tabs')).to_have_count(0)
    assert 'lastfm' not in public['links'] and 'lastfm' not in public['configured']
    results.append('Spotify/Discord switch, progress, lyric auto-follow on desktop/mobile, manual scroll/resume and direct lyrics access; removed music profile and social link')

    reduced = browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    reduced_page = reduced.new_page()
    reduced_page.goto(base)
    reduced_page.wait_for_load_state('networkidle')
    expect(reduced_page.locator('.noise-layer')).to_have_count(0)
    assert reduced_page.locator('.main-layout').evaluate('(node) => getComputedStyle(node).animationName') == 'none'
    reduced.close()
    assert not errors, errors
    results.append('No uncaught browser errors; reduced motion respected')
    context.close()
    browser.close()

print(json.dumps({'passed': results, 'screenshots': str(shots)}, ensure_ascii=False, indent=2))
