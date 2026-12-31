#!/usr/bin/env node
/**
 * Generates all PWA PNG icons and Capacitor Android resource assets
 * from public/icon.svg and public/icon-maskable.svg.
 *
 * Usage:
 *   npm install --no-save --legacy-peer-deps sharp
 *   node scripts/generate-icons.mjs
 *
 * Automatically runs in GitHub Actions (.github/workflows/build-android.yml)
 * right before `npx @capacitor/assets generate --android`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const resourcesDir = path.join(rootDir, 'resources');

const iconSvgPath = path.join(publicDir, 'icon.svg');
const maskableSvgPath = path.join(publicDir, 'icon-maskable.svg');

async function loadSharp() {
  try {
    const mod = await import('sharp');
    return mod.default;
  } catch {
    console.error(
      'Missing "sharp". Run:\n  npm install --no-save --legacy-peer-deps sharp && node scripts/generate-icons.mjs'
    );
    process.exit(1);
  }
}

async function renderPng(sharp, svgBuffer, size, outPath, background = null) {
  let pipeline = sharp(svgBuffer, { density: 384 }).resize(size, size, {
    fit: 'contain',
    background: background || { r: 255, g: 255, b: 255, alpha: 0 },
  });
  if (background) {
    pipeline = pipeline.flatten({ background });
  }
  await pipeline.png({ compressionLevel: 9 }).toFile(outPath);
  console.log(`  generated ${path.relative(rootDir, outPath)} (${size}x${size})`);
}

async function generateSplash(sharp, iconBuffer, outPath, bgHex) {
  const size = 2732;
  const logoSize = 680;
  const logoBuf = await sharp(iconBuffer, { density: 384 })
    .resize(logoSize, logoSize)
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: bgHex,
    },
  })
    .composite([{ input: logoBuf, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(outPath);
  console.log(`  generated ${path.relative(rootDir, outPath)} (${size}x${size})`);
}

async function main() {
  if (!fs.existsSync(iconSvgPath) || !fs.existsSync(maskableSvgPath)) {
    throw new Error('Expected public/icon.svg and public/icon-maskable.svg to exist.');
  }

  const sharp = await loadSharp();
  fs.mkdirSync(resourcesDir, { recursive: true });

  const iconSvg = fs.readFileSync(iconSvgPath);
  const maskableSvg = fs.readFileSync(maskableSvgPath);

  console.log('Generating PWA icons...');
  await renderPng(sharp, iconSvg, 192, path.join(publicDir, 'pwa-192x192.png'));
  await renderPng(sharp, iconSvg, 512, path.join(publicDir, 'pwa-512x512.png'));
  await renderPng(
    sharp,
    maskableSvg,
    512,
    path.join(publicDir, 'pwa-maskable-512x512.png'),
    { r: 240, g: 253, b: 244 }
  );
  await renderPng(
    sharp,
    maskableSvg,
    180,
    path.join(publicDir, 'apple-touch-icon.png'),
    { r: 240, g: 253, b: 244 }
  );

  console.log('Generating Capacitor Android resource assets...');
  await renderPng(
    sharp,
    maskableSvg,
    1024,
    path.join(resourcesDir, 'icon-only.png'),
    { r: 240, g: 253, b: 244 }
  );
  await renderPng(
    sharp,
    maskableSvg,
    1024,
    path.join(resourcesDir, 'icon-foreground.png')
  );
  await sharp({
    create: {
      width: 1024,
      height: 1024,
      channels: 4,
      background: '#f0fdf4',
    },
  })
    .png({ compressionLevel: 9 })
    .toFile(path.join(resourcesDir, 'icon-background.png'));
  console.log('  generated resources/icon-background.png (1024x1024)');

  await generateSplash(sharp, iconSvg, path.join(resourcesDir, 'splash.png'), '#f0fdf4');
  await generateSplash(sharp, iconSvg, path.join(resourcesDir, 'splash-dark.png'), '#0f172a');

  console.log('Done! Run `npx @capacitor/assets generate --android` to update android/ mipmaps.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
