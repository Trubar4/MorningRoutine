// Erzeugt die PWA-Icons (Sonnenaufgang über dem Morgenbogen) nach public/icons/.
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const svg = (pad = 0) => `
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F7F7FB"/>
      <stop offset="1" stop-color="#EFEAF6"/>
    </linearGradient>
    <linearGradient id="arc" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#5E6BB8"/>
      <stop offset="0.2" stop-color="#8A72C2"/>
      <stop offset="0.4" stop-color="#BF74A8"/>
      <stop offset="0.6" stop-color="#E0836A"/>
      <stop offset="0.8" stop-color="#E39F4E"/>
      <stop offset="1" stop-color="#D9B44A"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#sky)"/>
  <g transform="translate(0 ${pad})">
    <circle cx="256" cy="300" r="86" fill="#C97F2A"/>
    <path d="M96 300 a160 160 0 0 1 320 0" fill="none" stroke="url(#arc)" stroke-width="26" stroke-linecap="round"/>
    <rect x="72" y="330" width="368" height="18" rx="9" fill="#23283D"/>
  </g>
</svg>`

mkdirSync('public/icons', { recursive: true })

const targets = [
  { file: 'public/icons/icon-192.png', size: 192, pad: 0 },
  { file: 'public/icons/icon-512.png', size: 512, pad: 0 },
  { file: 'public/icons/icon-maskable-512.png', size: 512, pad: -20 },
  { file: 'public/icons/apple-touch-icon.png', size: 180, pad: 0 },
]

for (const t of targets) {
  await sharp(Buffer.from(svg(t.pad))).resize(t.size, t.size).png().toFile(t.file)
  console.log('✓', t.file)
}
