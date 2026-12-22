import {build} from 'esbuild'

// Both portrait baking and the geometry checks load the production rig and GLB.
const library = await build({
  stdin:{
    resolveDir:process.cwd(),
    contents:`
      export {friend} from './src/art/friend'
      export {WebGLRenderer} from 'three'
      export {columns,rows,placement,portrait} from './src/art/atlas'
      export {colors,looks,styles,tempers,extras,outfits} from './src/companions'
    `
  },
  format:'iife', globalName:'art', bundle:true, write:false, loader:{'.glb':'binary'}
})

export const rendererSource = library.outputFiles[0].text
