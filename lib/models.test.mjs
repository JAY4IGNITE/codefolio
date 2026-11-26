import test from 'node:test';
import assert from 'node:assert/strict';
import {problemSchema,profileSchema,noteSchema} from './models.ts';
const problem={title:'Binary search',platform:'LeetCode',topic:'Arrays',difficulty:'Easy',url:'',due:'',completed:''};
test('rejects executable links and invalid dates',()=>{
 assert.equal(problemSchema.safeParse({...problem,url:'javascript:alert(1)'}).success,false);
 assert.equal(problemSchema.safeParse({...problem,completed:'2026-02-30'}).success,false);
 assert.equal(problemSchema.safeParse({...problem,completed:'2024-02-29'}).success,true);
});
test('rejects empty titles, negative counts, and path-injecting handles',()=>{
 assert.equal(noteSchema.safeParse({title:' ',body:'note',topic:''}).success,false);
 assert.equal(profileSchema.safeParse({platform:'Codeforces',username:'../../admin',solved:0,rating:null}).success,false);
 assert.equal(profileSchema.safeParse({platform:'LeetCode',username:'krishna_0409',solved:-1,rating:null}).success,false);
});
