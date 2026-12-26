/* F24 client unit checks with a small DOM double. Real HTTP/OCR and browser checks are separate. */
const test = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const clientSource = readFileSync(path.join(__dirname, '../public/js/truelabel-label-ocr.js'), 'utf8');
const assert=require("node:assert/strict"); const vm=require("node:vm"); 
class Element {
  constructor(id) {
    this.id=id; this.value=''; this.textContent=''; this.disabled=false; this.checked=false; this.readOnly=false;
    this.handlers={}; this.attributes={}; this.classes=new Set(['hidden']); this.maxLength=12000;
    this.dataset={maxFileMb:"5"};
    this.classList={toggle:(n,on)=>on?this.classes.add(n):this.classes.delete(n),contains:n=>this.classes.has(n)};
  }
  addEventListener(name, handler){this.handlers[name]=handler;}
  setAttribute(name,value){this.attributes[name]=value;}
  removeAttribute(name){delete this.attributes[name];delete this[name];}
  focus(){this.focused=true;}
  click(){return this.handlers.click?.({preventDefault(){}});}
  dispatch(name, event={}){return this.handlers[name]?.(event);}
}
const ids=['page','photo-controls','photo-empty','photo-preview','photo-meta','take-photo','upload-photo','upload-photo-label','camera-input','file-input','extract','remove-photo','upload-status','upload-error','manual-entry','confidence-panel','confidence-value','confidence-state','confidence-progress','review-warning','confirm-form','review-text','clear-text','confirmed','confirm-submit'];
function makeEnvironment(source, disabled=false) {
  const nodes=new Map(ids.map(id=>[id,new Element(id)]));
  if(disabled)nodes.delete('photo-controls');
  const el=id=>nodes.get(id),form=el('confirm-form');
  form.elements={_csrf:{value:'fixture-csrf'},reviewToken:{value:'initial-token'}};
  const browserState={requests:[],revoked:[],fetchResult:null,fetchDeferred:null};
  const context={
    document:{getElementById:id=>el(id==='label-ocr-page'?'page':id.slice(6))||null},
    window:{addEventListener(){}},
    URL:{createObjectURL:()=>"blob:test-photo",revokeObjectURL:u=>browserState.revoked.push(u)},
    AbortController,
    FormData:class {constructor(){this.parts=[];}append(key,value){this.parts.push([key,value]);}},
    fetch:async(url,options)=>{browserState.requests.push({url,options});return browserState.fetchDeferred||browserState.fetchResult;},
  };
  vm.runInNewContext(source,context,{filename:'client.js'});
  return {el,browserState};
}
const VALID_FILE={name:'label.png',type:'image/png',size:2048};
function select(env, file=VALID_FILE){env.el('file-input').dispatch('change',{target:{files:[file],value:'mock'}});}
function response(status,body){return {ok:status>=200&&status<300,status,json:async()=>body};}
function successReview(overrides={}){return {status:'ready',text:'Ingredients: milk <img src=x>',confidence:92.3,message:'Review required.',reviewToken:'ocr-token',...overrides};}

test('photo validation, replacement, and object URL cleanup', () => {
  const env=makeEnvironment(clientSource); const {el,browserState}=env;
  assert.equal(el('extract').disabled,true);
  select(env,{name:'bad.gif',type:'image/gif',size:123});
  assert.match(el('upload-error').textContent,/JPEG and PNG/);
  select(env,{name:'large.png',type:'image/png',size:5*1024*1024+1});
  assert.match(el('upload-error').textContent,/too large/);
  select(env);
  assert.equal(el('photo-preview').src,'blob:test-photo');
  assert.equal(el('upload-photo-label').textContent,'Replace image');
  assert.equal(el('extract').disabled,false);
  el('remove-photo').click();
  assert.equal(el('photo-preview').src,undefined);
  assert(browserState.revoked.includes('blob:test-photo'));
});

test('ready response uses multipart CSRF request and plaintext review, requiring fresh confirmation', async () => {
  const env=makeEnvironment(clientSource); const {el,browserState}=env;
  select(env); browserState.fetchResult=response(200,successReview()); el('confirmed').checked=true;
  await el('extract').click();
  assert.equal(el('review-text').value,successReview().text);
  assert.equal(el('confidence-value').textContent,'OCR confidence: 92.3%');
  assert.equal(el('confirmed').checked,false);
  assert.equal(el('confirm-form').elements.reviewToken.value,'ocr-token');
  const req=browserState.requests[0];
  assert.equal(req.url,'/catalog/label-ocr/extract');
  assert.equal(req.options.headers['X-CSRF-Token'],'fixture-csrf');
  assert.deepEqual(req.options.body.parts,[['image',VALID_FILE]]);
  el('confirmed').checked=true; el('review-text').dispatch('input');
  assert.equal(el('confirmed').checked,false);
});

test('low-confidence OCR displays warning and editable text', async () => {
  const env=makeEnvironment(clientSource); const {el,browserState}=env;
  select(env);
  browserState.fetchResult=response(200,successReview({status:'low-confidence',confidence:38,message:'Careful correction.'}));
  await el('extract').click();
  assert.equal(el('review-warning').textContent,'Careful correction.');
  assert(!el('review-warning').classList.contains('hidden'));
  assert.equal(el('review-text').readOnly,false);
});

test('service failure or manual fallback preserves user-entered text', async () => {
  const env=makeEnvironment(clientSource); const {el,browserState}=env;
  select(env); el('review-text').value='manual correction';
  browserState.fetchResult=response(503,{}); await el('extract').click();
  assert.equal(el('review-text').value,'manual correction');
  assert.match(el('upload-error').textContent,/unavailable/);
  assert.equal(el('extract').textContent,'Retry extraction');
  browserState.fetchResult=response(200,successReview({status:'manual',text:'',confidence:null,message:'Enter manually.'}));
  await el('extract').click();
  assert.equal(el('review-text').value,'manual correction');
  assert.equal(el('review-warning').textContent,'Enter manually.');
});

test('malformed extraction response cannot replace text or review token', async () => {
  const env=makeEnvironment(clientSource); const {el,browserState}=env;
  select(env); el('review-text').value='manual correction';
  browserState.fetchResult=response(200,{status:'ready',text:'untrusted',confidence:101,message:'bad',reviewToken:'bad-token'});
  await el('extract').click();
  assert.match(el('upload-error').textContent,/incomplete/);
  assert.equal(el('confirm-form').elements.reviewToken.value,'initial-token');
  assert.equal(el('review-text').value,'manual correction');
});

test('switching to manual while OCR runs ignores stale response', async () => {
  const env=makeEnvironment(clientSource); const {el,browserState}=env;
  select(env); el('review-text').value='manual correction';
  let release; browserState.fetchDeferred=new Promise(resolve=>{release=resolve;});
  const pending=el('extract').click();
  assert.equal(el('confirm-submit').disabled,true);
  el('manual-entry').click();
  assert(el('review-text').focused);
  assert(browserState.requests.at(-1).options.signal.aborted);
  release(response(200,successReview({text:'late response'}))); await pending;
  assert.equal(el('review-text').value,'manual correction');
  assert.equal(el('confirm-submit').disabled,false);
});

test('manual editing and clear work when photo extraction is disabled', () => {
  const env=makeEnvironment(clientSource,true); const {el}=env;
  el('manual-entry').click(); assert(el('review-text').focused);
  el('review-text').value='Milk'; el('confirmed').checked=true;
  el('clear-text').click();
  assert.equal(el('review-text').value,'');
  assert.equal(el('confirmed').checked,false);
});
