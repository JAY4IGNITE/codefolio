import test from 'node:test';
import assert from 'node:assert/strict';
import { templateSchema } from './models.ts';

const template = {title:'Binary search',topic:'Searching',language:'C++',code:'\nint search() {\n    return -1;\n}\n',explanation:'Use a sorted array.',timeComplexity:'O(log n)',spaceComplexity:'O(1)',status:'Learning',referenceUrl:''};

test('template validation preserves code whitespace and round-trips every learning status',()=>{
  for(const status of ['To learn','Learning','Practicing','Confident']) {
    const result=templateSchema.parse({...template,status});
    assert.equal(result.code,template.code);
    assert.equal(result.status,status);
  }
});
test('template validation rejects blank code, unknown statuses, unsafe links and oversized snippets',()=>{
  for(const change of [{code:' \n\t'}, {title:' '}, {topic:''}, {status:'Done'}, {language:'Unknown'}, {referenceUrl:'javascript:alert(1)'}, {code:'x'.repeat(100001)}]) {
    assert.equal(templateSchema.safeParse({...template,...change}).success,false);
  }
});
test('template accepts literal HTML-looking code as text and optional explanation',()=>{
  const result=templateSchema.parse({...template,code:'std::string value = "<script>alert(1)</script>";',explanation:''});
  assert.match(result.code,/<script>/);
});
