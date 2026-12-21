import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const output=resolve(process.argv[2]);
const definitions={
 'footprint-data.js':'text/javascript; charset=utf-8',
 'app.js':'text/javascript; charset=utf-8',
 'style.css':'text/css; charset=utf-8',
 'manifest.webmanifest':'application/manifest+json',
 'icon-192.png':'image/png',
 'icon-512.png':'image/png'
};
const files=Object.fromEntries(await Promise.all(Object.entries(definitions).map(async ([file,type])=>{
 const binary=type==='image/png';
 const content=await readFile('dist/'+file,binary?'base64':'utf8');
 return ['/'+file,{type,content,binary}];
})));
const assets={html:await readFile('dist/index.html','utf8'),files};
const worker=await readFile('worker/index.js','utf8');
await mkdir(output,{recursive:true});
await writeFile(resolve(output,'index.js'),worker.replace('/* SITE_ASSETS */ null',()=>JSON.stringify(assets)));
