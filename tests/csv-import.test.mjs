import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCSV,numericColumns,selectNumeric,splitNumeric} from '../web/csv-import.mjs';
import {evaluate} from '../web/lab.mjs';

test('quoted commas, escaped quotes, CRLF and embedded line breaks parse correctly',()=>{
 const parsed=parseCSV('\uFEFFlabel,x,y\r\n"Example, ""quoted""",10,21\r\n"Second\nlabel",11,23\r\nThird,12,25\r\nFourth,13,27\r\n');
 assert.equal(parsed.rows[0][0],'Example, "quoted"');assert.equal(parsed.rows[1][0],'Second\nlabel');assert.deepEqual(numericColumns(parsed).map(c=>c.name),['x','y']);
 const points=selectNumeric(parsed,1,2),fit=evaluate(points,1);assert.ok(fit.test.rmse<1e-9);assert.ok(points.every(p=>Object.keys(p).sort().join(',')==='id,partition,x,y'));
});
test('local column extraction discards all unselected text and supports explicit row position',()=>{
 const parsed=parseCSV('contact,value\nsynthetic@example.invalid,3\nother@example.invalid,5\nthird@example.invalid,7\nfinal@example.invalid,9\n');
 const points=selectNumeric(parsed,-1,1);assert.deepEqual(points.map(p=>[p.x,p.y]),[[1,3],[2,5],[3,7],[4,9]]);assert.ok(!JSON.stringify(points).includes('@'));
 assert.throws(()=>selectNumeric(parsed,0,1),RangeError);assert.throws(()=>selectNumeric(parsed,1,1),RangeError);
});
test('malformed, binary, ambiguous, oversized or nonfinite inputs stop with bounded validation',()=>{
 for(const source of ['a,b\n"open,1','a,a\n1,2','a,b\n1,2,3','a,b\n\0,2','a,b\n"closed"oops,2'])assert.throws(()=>parseCSV(source),RangeError);
 assert.throws(()=>parseCSV('a,b\n1,2\n3,4\n5,6',{maxRows:2}),RangeError);assert.throws(()=>parseCSV('a,b\n123456,2',{maxField:5}),RangeError);assert.throws(()=>parseCSV('a,b\n1,2',{maxBytes:4}),RangeError);
 for(const value of ['Infinity','NaN','1e309','0x10','=2+2','10000000000001','']){const parsed=parseCSV(`a,b\n1,${value}\n2,3\n3,4`);assert.throws(()=>selectNumeric(parsed,0,1),RangeError);}
 assert.throws(()=>splitNumeric([{x:1,y:2},{x:2,y:3}],70),RangeError);assert.throws(()=>splitNumeric([{x:1,y:2},{x:2,y:3},{x:3,y:4}],100),RangeError);
});
test('10,000 rows fit without test-label leakage and splits preserve every selected observation',()=>{
 const rows=Array.from({length:10_000},(_,i)=>`${i},${2*i+1}`).join('\n'),parsed=parseCSV('x,y\n'+rows),points=selectNumeric(parsed,0,1),result=evaluate(points,1);
 assert.equal(points.length,10_000);assert.equal(result.train.count,7000);assert.equal(result.test.count,3000);assert.ok(result.test.rmse<1e-8);
 const changed=evaluate(points.map(p=>p.partition==='test'?{...p,y:p.y+100}:p),1);assert.deepEqual(result.model.coefficients,changed.model.coefficients);
 assert.throws(()=>parseCSV('x,y\n'+rows+'\n10000,20001'),RangeError);
});
