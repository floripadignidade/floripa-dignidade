2. Comando Actualizado sharp (Para Rasterizar .png y .ico Desde el Nuevo Imagotipo Fiel) Tras
   guardar los .svg anteriores, ejecuta este bloque para generar los .png y .ico en
   apps/floripa-dignidade/public/ con el nuevo emblema fiel (incluido meta/opengraph-image.png y
   brand/floripa-dignidade-logo-\*.png): Powershell pnpm exec node --input-type=module -e @" import
   { mkdir, readFile, writeFile } from 'node:fs/promises'; import { join } from 'node:path'; import
   { createRequire } from 'node:module'; const req = createRequire(import.meta.url); const sharp =
   req(join(process.cwd(), 'apps/content-manager-system/node_modules/sharp')); const pub =
   join(process.cwd(), 'apps/floripa-dignidade/public'); for (const d of
   ['brand/favicon','brand/pwa','meta']) await mkdir(join(pub, d), { recursive: true }); const
   hColor = await readFile(join(pub, 'brand/logos/horizontal/logo-horizontal-color.svg')); const
   hWhite = await readFile(join(pub, 'brand/logos/horizontal/logo-horizontal-white.svg')); const sym
   = await readFile(join(pub, 'brand/logos/symbol/brand-symbol-color.svg')); const fav = await
   readFile(join(pub, 'brand/favicon/favicon.svg')); await sharp(hColor).resize(360, 90, { fit:
   'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(join(pub,
   'brand/floripa-dignidade-logo-color.png')); await sharp(hWhite).resize(360, 90, { fit: 'contain',
   background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(join(pub,
   'brand/floripa-dignidade-logo-white.png')); await sharp(fav).resize(16,
   16).png().toFile(join(pub, 'brand/favicon/favicon-16x16.png')); const png32 = await
   sharp(fav).resize(32, 32).png().toBuffer(); await writeFile(join(pub,
   'brand/favicon/favicon-32x32.png'), png32); await sharp(fav).resize(48,
   48).png().toFile(join(pub, 'brand/favicon/favicon-48x48.png')); const icoHeader =
   Buffer.alloc(22); icoHeader.writeUInt16LE(0, 0); icoHeader.writeUInt16LE(1, 2);
   icoHeader.writeUInt16LE(1, 4); icoHeader[6] = 32; icoHeader[7] = 32; icoHeader.writeUInt16LE(1,
   10); icoHeader.writeUInt16LE(32, 12); icoHeader.writeUInt32LE(png32.length, 14);
   icoHeader.writeUInt32LE(22, 18); const ico = Buffer.concat([icoHeader, png32]); await
   writeFile(join(pub, 'brand/favicon.ico'), ico); await writeFile(join(pub,
   'brand/favicon/favicon.ico'), ico); await sharp(sym).resize(180, 180).flatten({ background:
   '#FFFFFF' }).png().toFile(join(pub, 'brand/pwa/apple-touch-icon.png')); await
   sharp(sym).resize(192, 192).png().toFile(join(pub, 'brand/pwa/icon-192x192.png')); await
   sharp(sym).resize(192, 192).png().toFile(join(pub, 'brand/icon-192x192.png')); await
   sharp(sym).resize(192, 192).png().toFile(join(pub, 'brand/pwa/maskable-icon-192x192.png')); await
   sharp(sym).resize(384, 384).png().toFile(join(pub, 'brand/pwa/icon-384x384.png')); await
   sharp(sym).resize(512, 512).png().toFile(join(pub, 'brand/pwa/icon-512x512.png')); await
   sharp(sym).resize(512, 512).png().toFile(join(pub, 'brand/pwa/maskable-icon-512x512.png')); const
   symPng = await sharp(sym).resize(340, 340).png().toBuffer(); const ogBg = Buffer.from('<svg
   xmlns=\"http://www.w3.org/2000/svg\" width=\"1200\" height=\"630\"><rect width=\"1200\"
   height=\"630\" fill=\"#003366\"/><text x=\"500\" y=\"290\" fill=\"#FFFFFF\"
   font-family=\"Georgia,serif\" font-size=\"64\" font-weight=\"bold\">Floripa</text><text x=\"500\"
   y=\"365\" fill=\"#FFFFFF\" font-family=\"Arial,sans-serif\" font-size=\"64\"
   font-weight=\"bold\">Dignidade</text><text x=\"500\" y=\"425\" fill=\"#F5A623\"
   font-family=\"Arial,sans-serif\" font-size=\"28\" font-weight=\"bold\">Transparência Pública e
   Direitos Humanos</text></svg>'); await sharp(ogBg).composite([{ input: symPng, top: 145, left:
   110 }]).png().toFile(join(pub, 'meta/opengraph-image.png')); await sharp(ogBg).resize(1200,
   600).png().toFile(join(pub, 'meta/twitter-image.png')); await sharp(sym).resize(400,
   400).flatten({ background: '#FFFFFF' }).png().toFile(join(pub,
   'meta/whatsapp-preview-square.png')); console.log('FAITHFUL_BRAND_ASSETS_GENERATED_OK'); "@
