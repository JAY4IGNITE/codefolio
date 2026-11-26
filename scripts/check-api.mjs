import assert from 'node:assert/strict';
const base=process.env.TEST_URL || 'http://localhost:5173';
const headers={'Cookie':'__sites_local_auth=1','Origin':base,'Content-Type':'application/json'};
const created=[];
async function call(path,method='GET',body,extra={}) {
 const response=await fetch(base+path,{method,headers:{...headers,...extra},body:body===undefined?undefined:JSON.stringify(body)});
 const text=await response.text();let data;try{data=JSON.parse(text);}catch{data={error:text};}return {response,data};
}
try {
 assert.equal((await fetch(base+'/api/records')).status,401,'unauthenticated records blocked');
 assert.equal((await call('/api/records','POST',{kind:'note',data:{title:'test',topic:'',body:'test'}},{Origin:'https://untrusted.example'})).response.status,403,'cross-origin write blocked');
 assert.equal((await call('/api/records','POST',{kind:'problem',data:{title:'bad'}})).response.status,400,'invalid input rejected');
 const note=await call('/api/records','POST',{kind:'note',data:{title:'Verification note',topic:'Testing',body:'<script>not executed</script>\nUTF-8: నమస్తే'}});
 assert.equal(note.response.status,200);created.push([note.data.id,'note']);
 const edited=await call('/api/records','POST',{id:note.data.id,kind:'note',data:{title:'Verification updated',topic:'Testing',body:'Persistent text'}});
 assert.equal(edited.data.data.title,'Verification updated');
 const list=await call('/api/records');assert.ok(list.data.some(r=>r.id===note.data.id&&r.data.data===undefined&&r.data.body==='Persistent text'));
 const problem=await call('/api/records','POST',{kind:'problem',data:{title:'Verification problem',platform:'LeetCode',topic:'Arrays',difficulty:'Easy',url:'https://leetcode.com/problems/two-sum/',due:'',completed:'2026-11-19'}});
 assert.equal(problem.response.status,200);created.push([problem.data.id,'problem']);
 assert.equal((await call('/api/records','POST',{id:problem.data.id,kind:'note',data:{title:'Bad kind',body:'',topic:''}})).response.status,400);
 const form=new FormData();form.append('file',new File(['Codefolio upload verification'],'verification.txt',{type:'text/plain'}));
 const uploaded=await fetch(base+'/api/documents',{method:'POST',headers:{Cookie:headers.Cookie,Origin:base},body:form});
 assert.equal(uploaded.status,200);const file=await uploaded.json();created.push([file.id,'document']);
 const download=await fetch(base+'/api/documents?id='+file.id,{headers:{Cookie:headers.Cookie}});
 assert.equal(await download.text(),'Codefolio upload verification');assert.match(download.headers.get('Content-Disposition'),/^attachment/);
 assert.equal((await fetch(base+'/api/documents?id='+file.id)).status,401);
 assert.equal((await call('/api/documents?id=00000000-0000-0000-0000-000000000000')).response.status,404);
 console.log('PASS: auth, origin protection, input validation, create/edit/read, type protection, file upload/download, private file access.');
} finally {
 for(const [id,kind] of created){const r=await call(kind==='document'?'/api/documents':'/api/records','DELETE',{id});assert.equal(r.response.status,200);}
 console.log('Verification records removed.');
}
