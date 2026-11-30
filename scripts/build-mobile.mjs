// 안드로이드 앱용 www/ 만들기: 정적 파일 복사 + src/app.js를 하나로 묶기(esbuild)
import { build } from 'esbuild';
import { rmSync, mkdirSync, cpSync } from 'node:fs';

rmSync('www', { recursive: true, force: true });
mkdirSync('www/src', { recursive: true });
for (const f of ['index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'CREDITS.md', 'sw.js']) cpSync(f, `www/${f}`);
cpSync('src/styles.css', 'www/src/styles.css');
cpSync('art', 'www/art', { recursive: true });
cpSync('vendor', 'www/vendor', { recursive: true });
await build({ entryPoints: ['src/app.js'], bundle: true, format: 'esm', target: 'es2020', outfile: 'www/src/app.js', minify: true, legalComments: 'none' });
console.log('www 준비 완료');
