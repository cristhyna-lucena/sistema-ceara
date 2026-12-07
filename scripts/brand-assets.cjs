// Rasterize the existing portal's white italic i / green mark; no external artwork.
const fs=require('node:fs'),sharp=require('sharp'),assert=require('node:assert/strict');
async function main(){
 const icon='<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#17684f"/><text x="480" y="810" text-anchor="middle" font-family="Georgia,DejaVu Serif,serif" font-style="italic" font-weight="bold" font-size="880" fill="white">i</text></svg>';
 const foreground='<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><text x="490" y="730" text-anchor="middle" font-family="Georgia,DejaVu Serif,serif" font-style="italic" font-weight="bold" font-size="650" fill="white">i</text></svg>';
 fs.writeFileSync('apps/mobile/assets/brand-mark.svg',icon);await sharp(Buffer.from(icon)).png().toFile('apps/mobile/assets/ciptea-icon.png');await sharp(Buffer.from(foreground)).png().toFile('apps/mobile/assets/ciptea-adaptive.png');
 await sharp(Buffer.from(icon)).resize(192,192).png().toFile('apps/web/src/app/icon.png');
 const metadata=await sharp('apps/mobile/assets/ciptea-icon.png').metadata();assert.equal(metadata.width,1024);assert.equal(metadata.height,1024);assert.equal(metadata.hasAlpha,true);
 // iOS requires an opaque icon, even when all pixels in the original SVG are opaque.
 await sharp('apps/mobile/assets/ciptea-icon.png').flatten({background:'#17684f'}).png().toFile('apps/mobile/assets/ciptea-icon-opaque.png');
 console.log('Icones da marca existente gerados e dimensoes conferidas.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
