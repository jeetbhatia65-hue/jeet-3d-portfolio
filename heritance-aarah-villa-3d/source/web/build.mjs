import fs from 'fs';import {buildSync} from 'esbuild';import {execSync} from 'child_process';import {createHash} from 'crypto';
const B='../build/',T='../b2/tex/';
const md=JSON.parse(execSync(`python3 -c "exec(open('../matdef.py').read());import json;print(json.dumps(MD_))"`));
fs.writeFileSync('src/data.js',`export const MD=${JSON.stringify(md)};export const LMAX=${fs.readFileSync(B+'lm.json')};export const LMAX2=${fs.existsSync(B+'lm2.json')?fs.readFileSync(B+'lm2.json'):'{}'};export const DUSK=${fs.readFileSync('../b2/dusk.json')};export const HMH=${fs.existsSync(B+'hmh.json')?fs.readFileSync(B+'hmh.json'):'{"groups":[],"flames":[],"bulbs":[],"col":[],"glow":{},"lmax":[1,1],"tub":[[1,1,1],[1,1,1]]}'};export const COL=${fs.readFileSync(B+'col.json')};export const SEAD=${fs.readFileSync('../b2/sea.json')};export const PATH=${fs.readFileSync(B+'path.json')};`);
buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',outfile:'out.js',target:'es2021'});
const used=new Set();for(const d of Object.values(md))for(const k of [d.tex,d.n])if(k){used.add(`${k}_c.webp`);used.add(fs.existsSync(T+k+'_n.jpg')?`${k}_n.jpg`:`${k}_n.webp`)}
used.add('crease_n.jpg');
const files=fs.readdirSync(T).filter(f=>/^(l[ms]|hx)_/.test(f)||used.has(f)||['sky.webp','sky2.webp','seaA.webp','seaB.webp','sand_c.webp','reef_c.webp','thatchcard_a.webp','tv_c.webp'].includes(f));
let a='<script>window.ASSETS={};</script>\n',n=0;const add=(k,p)=>{const b=fs.readFileSync(p);n+=b.length;a+=`<script>ASSETS[${JSON.stringify(k)}]="${b.toString('base64')}"</script>\n`};
files.forEach(f=>add(f,T+f));add('villa.glb',B+'villa.opt.glb');add('props.glb',B+'props.opt.glb');const HMB=fs.existsSync(B+'hm.bin');if(HMB)add('hm.bin',B+'hm.bin');
const ff=(p,fam,w,st)=>`@font-face{font-family:'${fam}';font-weight:${w};font-style:${st};src:url(data:font/woff2;base64,${fs.readFileSync('node_modules/@fontsource/'+p).toString('base64')}) format('woff2')}`;
const fonts=[ff('cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2','Cormorant Garamond',500,'normal'),ff('cormorant-garamond/files/cormorant-garamond-latin-400-italic.woff2','Cormorant Garamond',400,'italic'),ff('jost/files/jost-latin-400-normal.woff2','Jost',400,'normal'),ff('jost/files/jost-latin-500-normal.woff2','Jost',500,'normal')].join('\n');
let h=fs.readFileSync('index.tpl.html','utf8');h=h.replace('/*FONTS*/',()=>fonts).replace('<!--ASSETS-->',()=>a).replace('/*BUNDLE*/',()=>fs.readFileSync('out.js','utf8').replace(/<\/script/g,'<\\/script'));
fs.writeFileSync('index.html',h);console.log('assets MB',(n/1e6).toFixed(1),'html MB',(h.length/1e6).toFixed(1));

// node build.mjs --web <public address>  ->  dist/ : same page with separate files, for hosting
if(process.argv.includes('--web')){
  const url=process.argv[process.argv.indexOf('--web')+1]||'';fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist/assets',{recursive:true});
  const list=[...files.map(f=>[f,T+f]),['villa.glb',B+'villa.opt.glb'],['props.glb',B+'props.opt.glb'],...(HMB?[['hm.bin',B+'hm.bin']]:[])],hs=createHash('md5');
  for(const [k,p] of list){fs.copyFileSync(p,'dist/assets/'+k);hs.update(fs.readFileSync(p))}hs.update(fs.readFileSync('out.js'));const v=hs.digest('hex').slice(0,8);
  fs.copyFileSync('out.js','dist/app.js');
  const og=`<meta property="og:type" content="website"><meta property="og:title" content="Heritance Aarah villa in 3D (unofficial)"><meta property="og:description" content="Walk through an overwater villa in the Maldives, by day, at sunset or set up for a honeymoon. Unofficial 3D recreation."><meta property="og:url" content="${url}"><meta property="og:image" content="${url}preview.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0f1a19">`;
  let w=fs.readFileSync('index.tpl.html','utf8');w=w.replace('<style>',()=>og+`\n<link rel="preload" href="app.js?v=${v}" as="script">\n<style>`).replace('/*FONTS*/',()=>fonts).replace('<!--ASSETS-->',()=>`<script>window.VER="${v}";window.FILES=${JSON.stringify(list.map(x=>x[0]))}</script>`).replace('<script>/*BUNDLE*/</script>',()=>`<script src="app.js?v=${v}"></script>`);
  fs.writeFileSync('dist/index.html',w);console.log('web version',v,(w.length/1e3).toFixed(0)+' KB page,',list.length,'files')}
