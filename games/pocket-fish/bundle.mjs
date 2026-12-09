import {build} from 'esbuild';
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const destination=resolve(process.argv[2] || resolve(root,'dist/index.html'));
const [template,css,license,visionNotice,bundle]=await Promise.all([
  readFile(resolve(root,'web/index.html'),'utf8'),
  readFile(resolve(root,'web/style.css'),'utf8'),
  readFile(resolve(root,'node_modules/three/LICENSE'),'utf8'),
  readFile(resolve(root,'web/vendor/NOTICE.txt'),'utf8'),
  build({absWorkingDir:root,entryPoints:['web/main.js'],bundle:true,format:'iife',minify:true,write:false,charset:'utf8',target:['safari16','chrome105'],loader:{'.bin':'binary','.jpg':'dataurl','.webp':'dataurl','.png':'dataurl'}})
]);
const html=template.replace('/* CSS */',()=>css).replace('/* GAME */',()=>bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')).replace('THREE_LICENSE',()=>license+'\n'+visionNotice);
await mkdir(dirname(destination),{recursive:true});
const tmp=destination+'.'+process.pid+'.tmp';
await writeFile(tmp,html);
await rename(tmp,destination);
console.log(destination, (Buffer.byteLength(html)/1048576).toFixed(2)+' MiB');
