import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const origin='https://kevinsydney.com';
const skip=new Set(['assets','admin','api','scripts','sitemap','node_modules','dist','build']);
const urls=new Set();
async function walk(dir='.'){
 for(const entry of await readdir(dir,{withFileTypes:true})){
  if(entry.name.startsWith('.')||skip.has(entry.name))continue;
  const path=join(dir,entry.name);
  if(entry.isDirectory()){await walk(path);continue;}
  if(!entry.isFile()||!/\.html$/i.test(entry.name)||/^(404|500)\.html$/i.test(entry.name))continue;
  const html=await readFile(path,'utf8');
  if(/<meta\b[^>]*\bnoindex\b[^>]*>/i.test(html))continue;
  const tag=html.match(/<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/i)?.[0];
  const canonical=tag?.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
  const url=new URL(canonical||('/'+path.replace(/\\/g,'/').replace(/(^|\/)index\.html$/,'$1')),origin);
  if(url.origin===origin&&!url.search&&!url.hash)urls.add(url.href);
 }
}
await walk();
if(!urls.has(origin+'/'))throw new Error('Missing homepage');
const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
await writeFile('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...urls].sort().map(u=>'  <url><loc>'+escape(u)+'</loc></url>').join('\n')+'\n</urlset>\n');
