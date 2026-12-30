import {build} from 'esbuild'
import fs from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import sharp from 'sharp'

const classic=process.argv.includes('--four')
const {version}=JSON.parse(await fs.readFile('package.json','utf8'))
const filename=classic?'Ava-Four.html':'Ava-V16.html'
const destination=resolve('outputs',filename)
const title=classic?'آوا · ورود و انتخاب دستیار':'آوا V16 · تقویم، گفت‌وگو و دستیار صوتی'
const images={
  name:'inline-encoded-art',
  setup(builder){
    builder.onLoad({filter:/\.png$/},async ({path})=>{
      const contents=await sharp(path).webp({quality:94,effort:5}).toBuffer()
      return {contents,loader:'dataurl'}
    })
  }
}
const result=await build({
  entryPoints:[classic?'src/Preview.tsx':'src/duo/Main.tsx'],outdir:'outputs',metafile:true,
  plugins:[images],bundle:true,format:'iife',jsx:'automatic',platform:'browser',
  target:['chrome113','safari16.4','firefox123'],minify:true,charset:'utf8',
  loader:{'.glb':'binary','.woff2':'dataurl','.webp':'dataurl','.mp3':'dataurl','.svg':'dataurl'},
  write:false,legalComments:'inline',define:{
    'process.env.NODE_ENV':'"production"',
    __AVA_VERSION__:JSON.stringify(version),
    __AVA_BUILT_AT__:JSON.stringify(new Date().toISOString())
  }
})
const data=ext=>result.outputFiles.find(f=>f.path.endsWith(ext)).text
const js=data('.js').replace(/<\/script/gi,'<\\/script')
const css=data('.css')
const packages=new Set(['vendor/bencho'])
for(const path of Object.keys(result.metafile.inputs)){
  const scope=path.match(/^node_modules\/(?:@[^/]+\/)?[^/]+/)
  if(scope) packages.add(scope[0])
}
const notices=['IRANYekanXVF · Copyright (c) 2021 by www.fontiran.com (Moslem Ebrahimi). All rights reserved. https://fontiran.com/licenses',
  await fs.readFile('assets/liquid-glass.LICENSE','utf8'),
  'Bencho · Toast Stack (adapted) https://bencho.dev/blocks/toast-stack',
  'Skiper UI · #106 (adapted) https://skiper-ui.com/v1/skiper106',
  'Transitions.dev · notification-badge, tabs-sliding, shimmer-text and thinking-states (adapted) https://transitions.dev/library.html',
  'Gesture reference · Milkinside, Generative Launcher https://dribbble.com/shots/27652758-Gen-UI-for-AI-phone-OS-launcher-by-Milkinside',
  'Skiper UI · #63, SquiCircleFilterStatic https://skiper-ui.com/v1/skiper63',
  'Text States Swap · Transitions.dev https://transitions.dev/studio.html?lib=text-states-swap (adapted)']
for(const name of packages){
  const license= (await fs.readdir(name)).find(f=>/^licen[cs]e(\.(md|txt))?$/i.test(f))
  if(license){
    notices.push(name.replace('node_modules/','')+'\n'+await fs.readFile(join(name,license),'utf8'))
  } else console.warn('See package notice',name)
}
const credits=notices.join('\n\n').replace(/&/g,'&amp;').replace(/</g,'&lt;')
const html=`<!DOCTYPE html><html lang="fa" dir="rtl">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="referrer" content="no-referrer"><title>${title}</title>
<link rel="icon" href="data:,">
<style>${css}</style></head>
<body><div id="app"></div><pre hidden id="notices" dir="ltr">${credits}</pre>
<script>${js}</script></body></html>`
await fs.mkdir(dirname(destination),{recursive:true})
await fs.writeFile(destination+'.tmp',html)
await fs.rename(destination+'.tmp',destination)
console.log(filename, (Buffer.byteLength(html)/1048576).toFixed(2)+' MB',packages.size,'packages')
