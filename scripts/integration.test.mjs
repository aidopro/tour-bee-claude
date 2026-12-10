import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';

test('Claude MCP imports an editable private product and returns the local A4 quote URL',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'tourbi-integration-'));
 const client=new Client({name:'tourbi-integration',version:'1.0.0'});
 const transport=new StdioClientTransport({command:process.execPath,args:['dist/server.cjs','--mcp'],env:{TOURBI_DATA_DIR:dir}});
 try{
   await client.connect(transport);
   const listed=await client.listTools();
   assert.ok(listed.tools.some(tool=>tool.name==='save_travel_product'));
   const insert=async(args)=>{
     const output=await client.callTool({name:'save_travel_product',arguments:args});
     assert.equal(output.isError??false,false,JSON.stringify(output));
     return JSON.parse(output.content[0].text);
   };
   const product={
     name:'테스트 항공 단체 3박 5일',destination:'예시 도시',people:12,start:'2027-02-15',end:'2027-02-19',
     referencePrice:950000,vehicle:'33인승 버스',rows:[
       {day:1,region:'부산 / 예시 도시',transport:'ZZ8001',time:'22:00 / 01:40',hotel:'테스트 호텔',detail:'공항 출발 후 호텔 이동'},
       {day:5,region:'예시 도시 / 부산',transport:'ZZ8002',time:'03:00 / 07:00',detail:'공항 도착'},
     ],
   };
   const saved=await insert(product);
   const duplicate=await insert(product);
   assert.equal(saved.product_id,duplicate.product_id);
   assert.match(duplicate.status,/이미 저장/);
   assert.deepEqual(saved.missing,['판매가']);
   assert.match(saved.quote_url,/^http:\/\/127\.0\.0\.1:\d+\/\?product=[a-f0-9]{32}&view=quote$/);
   const page=await fetch(saved.quote_url),html=await page.text();
   assert.equal(page.status,200);
   assert.match(html,/투어비/);
   const js=html.match(/src="(\/assets\/[^"]+\.js)"/)[1],base=new URL(saved.quote_url).origin;
   assert.equal((await fetch(base+js)).status,200);
   assert.equal((await fetch(base+'/tourbi-dawn.webp')).status,200);
   assert.equal((await fetch(base+'/api/tourbi')).status,403);
   const headers={'X-Tourbi':'workspace'};
   const state=await (await fetch(base+'/api/tourbi',{headers})).json();
   assert.equal(state.products.length,1);
   assert.equal(state.products[0].referencePrice,950000);
   assert.equal(state.products[0].price,0);
   assert.equal(state.products[0].published,false);
   assert.equal(state.products[0].rows[0].transport,'ZZ8001');
   const edited={...state.products[0],price:1250000};
   const edit=()=>({method:'POST',headers:{...headers,'Content-Type':'application/json',Origin:base},body:JSON.stringify({action:'product',product:edited})});
   assert.equal((await fetch(base+'/api/tourbi',{...edit(),headers:{...edit().headers,Origin:'https://example.invalid'}})).status,403);
   assert.equal((await fetch(base+'/api/tourbi',edit())).status,200);
   assert.equal((await insert(product)).product_id,saved.product_id);
   const untimed=await insert({name:'일정 미정의 예시 상품'});
   assert.ok(untimed.missing.includes('출발일'));
   assert.ok(untimed.missing.includes('인원'));
   const local=JSON.parse(await readFile(join(dir,'workspace.json'),'utf8'));
   assert.equal(local.products.find(p=>p.id===saved.product_id).price,1250000);
   assert.equal(local.products.length,2);
 }finally{
   await client.close();
   await rm(dir,{force:true,recursive:true});
 }
});
