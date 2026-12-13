import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {studyResources,salesPractice,bicyclePractice,sqlExamples} from '../web/library-data.mjs';

test('all seven study entries have reviewed provenance and real local downloads',async()=>{
 assert.equal(studyResources.length,7);assert.equal(new Set(studyResources.map(r=>r.id)).size,7);
 for(const entry of studyResources){assert.ok(entry.origin.length>30);assert.ok(entry.downloads.length);for(const file of entry.downloads){assert.match(file.href,/^resources\/[a-z0-9.-]+$/);const stat=await fs.stat(new URL('../web/'+file.href,import.meta.url));assert.ok(stat.isFile()&&stat.size>0);}}
 const assets=await fs.readdir(new URL('../web/resources',import.meta.url));assert.equal(assets.length,14);assert.ok(!assets.some(name=>/GlobalSuperstore|bike_store|customers\.csv|staffs\.csv|\.pbit|\.png/.test(name)));
});
test('reviewed notebook editions contain no stored outputs, attachments, contact details or private paths',async()=>{
 for(const name of ['sales-study.ipynb','bicycle-study.ipynb']){
  const raw=await fs.readFile(new URL('../web/resources/'+name,import.meta.url),'utf8'),book=JSON.parse(raw);assert.equal(book.nbformat,4);assert.ok(book.cells.length>=10);
  for(const cell of book.cells){assert.deepEqual(cell.metadata,{});assert.equal(cell.attachments,undefined);if(cell.cell_type==='code'){assert.deepEqual(cell.outputs,[]);assert.equal(cell.execution_count,null);}}
  assert.doesNotMatch(raw,/@gmail\.com|user-attachments|attachment:|powerbi\.com\/groups\/me|[A-Z]:\\\\|\/Users\/|os\.getcwd|os\.listdir|%pip|Jamaal|Morrison/);
 }
});
test('practice data is explicitly invented and previews have checked, finite aggregates',()=>{
 assert.equal(salesPractice.length,48);assert.equal(new Set(salesPractice.map(r=>r['Customer ID'])).size,12);assert.ok(salesPractice.every(r=>/^Learner \d+$/.test(r['Customer Name'])));
 assert.equal(Object.keys(bicyclePractice).length,9);for(const name of ['customers','staffs','stores'])for(const row of bicyclePractice[name])assert.ok(row.email.endsWith('@example.invalid'));
 assert.equal(sqlExamples.length,12);assert.ok(sqlExamples.every(q=>q.columns.length&&q.rows.length));assert.equal(sqlExamples.find(q=>q.title==='Join orders to customer regions').rows.reduce((s,row)=>s+row[1],0),24);
 const total=salesPractice.reduce((s,r)=>s+r.Sales,0);assert.ok(Number.isFinite(total)&&total>0);
});
test('own demo is a local real product capture and HTML keeps the no-upload boundary',async()=>{
 const html=await fs.readFile(new URL('../web/index.html',import.meta.url),'utf8');assert.match(html,/connect-src 'self' https:\/\/huggingface\.co https:\/\/us\.aws\.cdn\.hf\.co https:\/\/fqcbfnktdvqojyezxeis\.supabase\.co\/functions\/v1\/adigunmachinelearning-accounts;/);assert.match(html,/src="\.\/media\/data-lab-studio\.mp4"/);assert.match(html,/poster="\.\/media\/data-lab-studio\.jpg"/);assert.match(html,/id="local-csv" type="file"/);assert.doesNotMatch(html,/<video[^>]*autoplay/);
 for(const file of ['data-lab-studio.mp4','data-lab-studio.jpg','data-lab-studio.en.vtt'])assert.ok((await fs.stat(new URL('../web/media/'+file,import.meta.url))).size>0);
});
