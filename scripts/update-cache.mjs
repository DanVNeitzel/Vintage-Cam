import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {cameras} from '../presets.js';

const root=new URL('../',import.meta.url);
const core=[
 'index.html','manifest.webmanifest','style.css','app.js','render.js',
 'icons.js','presets.js','devices.js','photo.js','photo-worker.js','logo.svg','grain.svg','images/demo.jpg'
];
const manifest=JSON.parse(await readFile(new URL('manifest.webmanifest',root),'utf8'));
const css=await readFile(new URL('style.css',root),'utf8');
const fonts=[...css.matchAll(/url\(["']?(fonts\/[^"')]+)["']?\)/g)].map(match=>match[1]);
const files=[...new Set([...core,...manifest.icons.map(icon=>icon.src),...cameras.map(camera=>camera.src),...fonts])].sort();
const hash=createHash('sha256');
for(const file of [...files,'sw.js']){
 try{
  const bytes=await readFile(new URL(file,root));
  hash.update(file).update('\0').update(String(bytes.length)).update('\0').update(bytes);
 }catch(error){
  throw new Error(`Recurso offline indisponível: ${file}`,{cause:error});
 }
}
const version=hash.digest('hex').slice(0,20);
const assets=new URL('sw-assets.js',root);
const content=`// Gerado por node scripts/update-cache.mjs.
self.vintageShell=${JSON.stringify({version,files:files.map(file=>'./'+file)},null,1)};
`;
const current=await readFile(assets,'utf8').catch(error=>{
 if(error.code!=='ENOENT')throw error;
 return '';
});
if(current===content)console.log('Cache offline atualizado.');
else if(process.argv.includes('--check')){
 console.error('Cache offline desatualizado. Execute node scripts/update-cache.mjs.');
 process.exitCode=1;
}else{
 await writeFile(assets,content);
 console.log(`Cache offline gerado (${files.length} recursos).`);
}
