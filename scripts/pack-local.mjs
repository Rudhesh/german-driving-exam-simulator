import { cpSync, mkdirSync, copyFileSync } from 'node:fs';
mkdirSync('play-build/_next', { recursive: true });
cpSync('.next/static', 'play-build/_next/static', { recursive: true });
copyFileSync('.next/server/app/index.html', 'play-build/index.html');
copyFileSync('.next/server/app/icon.svg.body', 'play-build/icon.svg');
