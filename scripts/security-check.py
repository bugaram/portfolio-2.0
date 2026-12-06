"""Check executable content rejection and the local-only Markdown editing boundary."""
import os
from playwright.sync_api import sync_playwright, expect

base = os.environ.get('CHECK_URL', 'http://127.0.0.1:8787')
payload = '''# Conteúdo seguro

<script>window.markdownInjection = true</script>
<img src=x onerror="window.markdownInjection=true">
<iframe srcdoc="<script>parent.markdownInjection=true</script>"></iframe>
<svg onload="window.markdownInjection=true"></svg>
<form action="/api/profile"><input name="attack"></form>

[script](javascript:window.markdownInjection=true)
[encoded](jav&#x61;script:window.markdownInjection=true)
[tab](java&#x09;script:window.markdownInjection=true)
[case](JaVaScRiPt:window.markdownInjection=true)
[data](data:text/html,test)
[file](file:///C:/Windows/win.ini)
![bad image](data:image/svg+xml,test)
![bad media](javascript:test "video")

[GitHub](profile:github)
[Discord](profile:discord)
[Normal](https://example.com/path)
[E-mail](mailto:hello@example.com)
[Notas](notes.md)

```html
<script>window.markdownInjection = true</script>
```
'''

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    context = browser.new_context()
    page = context.new_page()
    mutations = []
    context.on('request', lambda req: mutations.append(req.url) if req.method not in ['GET', 'HEAD', 'OPTIONS'] else None)
    published = page.request.get(base + '/content/pt/README.md').text()
    response = page.goto(base)
    page.wait_for_load_state('networkidle')
    policy = response.headers.get('content-security-policy', '')
    assert "script-src 'self';" in policy and 'unsafe-eval' not in policy
    assert "object-src 'none'" in policy and "frame-ancestors 'none'" in policy
    assert response.headers.get('x-content-type-options') == 'nosniff'
    page.get_by_role('button', name='Editar Markdown', exact=True).click()
    expect(page.locator('.local-edit-label')).to_have_text('Edições locais · não alteram o site')
    source = page.get_by_role('textbox', name='Código de README.md')
    source.fill(payload)
    source.press('Control+s')
    page.get_by_role('button', name='Visualizar Markdown', exact=True).click()
    expect(page.locator('.markdown h1')).to_have_text('Conteúdo seguro')
    expect(page.locator('.markdown script,.markdown iframe,.markdown svg[onload],.markdown img[onerror],.markdown form')).to_have_count(0)
    expect(page.locator('.markdown pre code')).to_contain_text('<script>')
    assert page.evaluate('window.markdownInjection') is None
    assert page.locator('.markdown [href],.markdown [src]').evaluate_all('''nodes => nodes.every(node => {
      const raw=node.getAttribute('href') || node.getAttribute('src');
      const url=new URL(raw,location.href);
      return ['http:','https:','mailto:'].includes(url.protocol);
    })''')
    expect(page.get_by_role('link', name='Normal', exact=False)).to_have_attribute('href', 'https://example.com/path')
    expect(page.get_by_role('link', name='E-mail', exact=False)).to_have_attribute('href', 'mailto:hello@example.com')
    # Even DOM insertion outside the Markdown renderer cannot run an inline script under CSP.
    page.evaluate('''() => { const script=document.createElement('script');
      script.textContent='window.cspInjection=true'; document.head.append(script); }''')
    assert page.evaluate('window.cspInjection') is None
    page.reload()
    expect(page.locator('.markdown h1')).to_have_text('Conteúdo seguro')
    assert page.request.get(base + '/content/pt/README.md').text() == published
    clean = browser.new_context()
    other = clean.new_page()
    other.goto(base)
    expect(other.locator('.markdown h1')).to_have_text('Ygor / Full Stack')
    clean.close()
    assert not mutations, mutations
    for method in ['POST', 'PUT', 'PATCH', 'DELETE']:
        assert page.request.fetch(base + '/content/pt/README.md', method=method, data='changed').status == 405
    assert page.request.get(base + '/content/pt/README.md').text() == published

    # Upstream data must obey the same URL policy and remain escaped text.
    profile = page.request.get(base + '/api/profile').json()
    profile['links']['github'] = 'javascript:window.markdownInjection=true'
    profile['links']['discord'] = 'data:text/html,test'
    profile['avatarUrl'] = 'data:image/svg+xml,test'
    page.route('**/api/profile', lambda route: route.fulfill(json=profile))
    page.route('**/api/github/pinned', lambda route: route.fulfill(json=[{
        'name': '<img src=x onerror=alert(1)>', 'url': 'javascript:alert(1)',
        'description': '<script>alert(1)</script>', 'stars': 0, 'language': 'TypeScript'
    }]))
    page.route('**/api/state', lambda route: route.fulfill(json={
        'discord': {'status': 'online'},
        'nowPlaying': {'track': '<img src=x>', 'artist': 'Test', 'album': '',
                       'durationMs': 300000, 'progressMs': 0, 'isPlaying': True,
                       'url': 'javascript:alert(1)', 'artUrl': 'data:image/svg+xml,test', 'source': 'Spotify'}
    }))
    page.route('**/api/lyrics?*', lambda route: route.fulfill(json={'synced': False, 'lines': []}))
    page.reload()
    page.wait_for_load_state('networkidle')
    expect(page.locator('.socials a[aria-label=github]')).to_have_count(0)
    expect(page.locator('.markdown a[href^="javascript:"]')).to_have_count(0)
    page.get_by_role('tab', name='projects.md', exact=True).click()
    expect(page.locator('.repo-title strong')).to_have_text('<img src=x onerror=alert(1)>')
    assert page.locator('.repo').get_attribute('href') is None
    expect(page.locator('.repo img,.repo script')).to_have_count(0)
    page.get_by_role('button', name='Ver a letra', exact=True).click()
    expect(page.locator('.music-dialog-header a')).to_have_count(0)
    expect(page.locator('.presence-art img')).to_have_count(0)
    assert page.evaluate('window.markdownInjection') is None
    browser.close()

print('PASS: Markdown XSS payloads, dangerous upstream URLs, CSP inline-script rejection, local-only edits, independent visitor and server write rejection.')
