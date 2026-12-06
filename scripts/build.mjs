import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'dist');
// Explicit publication boundary: coursework, notebooks, customer/staff tables and
// repository files are never traversed or copied into the browser application.
export const files=['index.html','styles.css','lab.mjs','app.mjs','hb-mark.png'];
await fs.rm(output,{recursive:true,force:true});
await fs.mkdir(output,{recursive:true});
for(const file of files)await fs.copyFile(path.join(root,'web',file),path.join(output,file));
await fs.copyFile(path.join(root,'CNAME'),path.join(output,'CNAME'));
await fs.writeFile(path.join(output,'.nojekyll'),'');
await fs.mkdir(path.join(output,'.well-known'),{recursive:true});
await fs.copyFile(path.join(root,'.well-known/hb-product.json'),path.join(output,'.well-known/hb-product.json'));
console.log(`Built ${files.length} reviewed application assets; legacy coursework excluded.`);
