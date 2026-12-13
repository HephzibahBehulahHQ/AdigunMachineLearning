import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'dist');
// Explicit publication boundary: only individually reviewed application assets and
// cleaned study editions are copied. Raw coursework is never traversed or copied.
export const files=['account-authority.mjs','account-bootstrap.mjs','account-candidate/controller-runtime.mjs','account-candidate/production-controller.mjs','account-candidate/release-attestation.mjs','account.html','account-page.mjs','account-page.css','account-candidate/account-client.mjs','account-candidate/native-adapter.mjs','account-candidate/lifecycle-client.mjs','account-candidate/native-account.mjs','account-candidate/native-account.css','index.html','interface.mjs','studio.mjs','canvas-editor.mjs','styles.css','lab.mjs','app.mjs','hb-mark.png','csv-import.mjs','library.mjs','library-data.mjs',
 'workbench-data.mjs','workbench-models.mjs','workbench-run.mjs','workbench-worker.mjs','workbench-ui.mjs','workbench-copy.mjs','workbench-comparison.mjs','workbench-assistant.mjs','local-llm/llm-client.mjs','local-llm/llm-worker.mjs','local-llm/llm-model-registry.mjs','local-llm/runtime/transformers.min.js','local-llm/runtime/ort-wasm-simd-threaded.jsep.mjs','local-llm/runtime/ort-wasm-simd-threaded.jsep.wasm','local-llm/licenses/TRANSFORMERS-APACHE-2.0.txt','local-llm/licenses/ONNX-RUNTIME-MIT.txt','local-llm/licenses/ONNX-RUNTIME-THIRD-PARTY-NOTICES.txt','local-llm/licenses/SMOLLM2-MODEL-CARD.md','local-llm/licenses/SMOLLM2-APACHE-2.0.txt','local-llm/NOTICE.md',
 'media/data-lab-demo.mp4','media/data-lab-demo.jpg','media/data-lab-demo.en.vtt','media/data-lab-studio.mp4','media/data-lab-studio.jpg','media/data-lab-studio.en.vtt',
 'resources/study-rights.txt','resources/study-pack-readme.txt','resources/sales-study.ipynb','resources/sales-analysis.py','resources/sales-practice.csv','resources/sales-practice.xlsx','resources/sales-study-pack.zip',
 'resources/bicycle-study.ipynb','resources/bicycle-practice.db','resources/bicycle-schema.sql','resources/bicycle-queries.sql','resources/bicycle-csv.zip','resources/bicycle-study-pack.zip','resources/dashboard-measures.dax'];
await fs.rm(output,{recursive:true,force:true});
await fs.mkdir(output,{recursive:true});
for(const file of files){await fs.mkdir(path.dirname(path.join(output,file)),{recursive:true});await fs.copyFile(path.join(root,'web',file),path.join(output,file));}
await fs.copyFile(path.join(root,'CNAME'),path.join(output,'CNAME'));
await fs.writeFile(path.join(output,'.nojekyll'),'');
await fs.mkdir(path.join(output,'.well-known'),{recursive:true});
await fs.copyFile(path.join(root,'.well-known/hb-product.json'),path.join(output,'.well-known/hb-product.json'));
console.log(`Built ${files.length} reviewed application/study assets; raw legacy coursework excluded.`);
