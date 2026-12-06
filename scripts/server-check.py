"""Verify the shipped server's media contract and keep private env values out of dist."""
from pathlib import Path
import urllib.request
import urllib.error

base = 'http://127.0.0.1:8787'

def request(path, headers=None, method='GET'):
    try:
        with urllib.request.urlopen(urllib.request.Request(base + path, headers=headers or {}, method=method), timeout=40) as response:
            return response.status, response.headers, response.read()
    except urllib.error.HTTPError as response:
        return response.code, response.headers, response.read()

assert request('/api/health')[0] == 200
status, headers, data = request('/media/flower.mp4', {'Range': 'bytes=0-1023'})
assert status == 206 and len(data) == 1024
assert headers['Content-Type'] == 'video/mp4'
assert headers['Content-Range'].startswith('bytes 0-1023/')
status, headers, suffix = request('/media/flower.mp4', {'Range': 'bytes=-32'})
assert status == 206 and len(suffix) == 32
status, headers, data = request('/media/interval.wav', {'Range': 'bytes=0-99'})
assert status == 206 and len(data) == 100 and data[:4] == b'RIFF'
assert request('/media/interval.wav', {'Range': 'bytes=999999999-'})[0] == 416
status, headers, data = request('/content/pt/README.md')
assert status == 200 and 'charset=utf-8' in headers['Content-Type']
assert 'música' in data.decode('utf-8')
status, headers, data = request('/fonts/ibm-plex-mono-400.ttf')
assert status == 200 and headers['Content-Type'] == 'font/ttf'
assert request('/media/does-not-exist.mp4')[0] == 404
assert request('/.env')[0] == 404
assert request('/api/not-a-route')[0] == 404
assert request('/api/state', method='POST')[0] == 405
status, headers, data = request('/api/profile')
assert status == 200
assert request('/api/profile', {'If-None-Match': headers['ETag']})[0] == 304

root = Path(__file__).resolve().parents[1]
bundle = b'\n'.join(file.read_bytes() for file in (root / 'dist').rglob('*') if file.is_file() and file.suffix in ['.js', '.html', '.css', '.json'])
private_names = {'GITHUB_TOKEN', 'LASTFM_API_KEY', 'SPOTIFY_CLIENT_ID', 'SPOTIFY_CLIENT_SECRET', 'SPOTIFY_REFRESH_TOKEN', 'MUSIXMATCH_API_KEY'}
for raw in (root / '.env').read_text(encoding='utf-8-sig').splitlines():
    if '=' not in raw or raw.strip().startswith('#'):
        continue
    name, value = raw.split('=', 1)
    value = value.strip().strip('"').strip("'")
    if name.strip() in private_names and len(value) > 8:
        assert value.encode() not in bundle, f'Private variable unexpectedly bundled: {name.strip()}'

print('PASS: video/audio byte ranges, invalid ranges, UTF-8 Markdown, local fonts, missing files, API methods, ETag and no private env values in browser build.')
