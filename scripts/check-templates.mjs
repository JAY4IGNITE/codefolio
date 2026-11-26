import assert from 'node:assert/strict';
const base = process.env.TEST_URL || 'http://127.0.0.1:5173';
const headers = {Cookie:'__sites_local_auth=1',Origin:base,'Content-Type':'application/json'};
const sample = {title:`Template verification ${Date.now()}`,topic:'Searching',language:'C++',code:'\nint find() {\n    return -1;\n}\n',explanation:'A verification record.',timeComplexity:'O(log n)',spaceComplexity:'O(1)',status:'Learning',referenceUrl:''};
let id;
async function post(body) {return fetch(base+'/api/records',{method:'POST',headers,body:JSON.stringify(body)});}
try {
  // The existing local app has a local-owner fallback; a mock signed-in owner
  // must still have records isolated from that fallback workspace.
  assert.equal((await post({kind:'template',data:{...sample,code:' \n '}})).status,400);
  assert.equal((await post({kind:'template',data:{...sample,status:'Invented'}})).status,400);
  assert.equal((await post({kind:'template',data:{...sample,referenceUrl:'javascript:alert(1)'}})).status,400);
  const created = await post({kind:'template',data:sample});
  assert.equal(created.status,200);const first=await created.json();id=first.id;
  assert.equal(first.data.code,sample.code);
  const otherOwnerUpdate=await fetch(base+'/api/records',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({kind:'template',id,data:sample})});
  assert.equal(otherOwnerUpdate.status,404);
  const edited=await post({kind:'template',id,data:{...sample,status:'Practicing',explanation:'Changed without losing indentation.'}});
  assert.equal(edited.status,200);
  const rows=await (await fetch(base+'/api/records',{headers})).json();
  const saved=rows.find(row=>row.id===id);
  assert.equal(saved.data.code,sample.code);assert.equal(saved.data.status,'Practicing');
  assert.equal(saved.data.explanation,'Changed without losing indentation.');
  assert.equal(saved.owner,undefined);
  assert.equal((await post({kind:'note',id,data:{title:'Change kind',body:'',topic:''}})).status,400);
  console.log('PASS: private template create/edit/read, code whitespace, learning status, input validation, type protection.');
} finally {
  if(id) {
    const deleted=await fetch(base+'/api/records',{method:'DELETE',headers,body:JSON.stringify({id})});
    assert.equal(deleted.status,200);
    const remaining=await (await fetch(base+'/api/records',{headers})).json();
    assert.equal(remaining.some(row=>row.id===id),false);
    console.log('PASS: template deletion; verification record removed.');
  }
}
