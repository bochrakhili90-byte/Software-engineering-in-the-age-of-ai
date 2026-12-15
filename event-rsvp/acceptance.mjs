import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, copyFile, cp, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
const input = resolve(process.argv[2] || '.');
const dir = await mkdtemp(join(tmpdir(), 'event-rsvp-'));
await copyFile(join(input,'server.js'),join(dir,'server.js'));
await cp(join(input,'public'),join(dir,'public'),{recursive:true});
const socket=createServer();
socket.listen(0, '127.0.0.1');
await once(socket,'listening');
const port=socket.address().port;
await new Promise(done=>socket.close(done));
const url='http://127.0.0.1:'+port;
let server;
async function stop(){
  if (server && server.exitCode===null && server.signalCode===null) {
    const exit=once(server,'exit');server.kill();await exit;
  }
}
async function start(){
  server=spawn(process.execPath,[join(dir,'server.js')],{env:{...process.env,PORT:String(port),NODE_PATH:join(input,'node_modules')},stdio:['ignore','ignore','pipe']});
  let err='';server.stderr.on('data',c=>{err+=c});
  for(let i=0;i<100;i++){
    if(server.exitCode!==null)throw new Error(err||'App failed to start');
    try {const r=await fetch(url+'/api/events');if(r.ok){await r.arrayBuffer();return}} catch {}
    await new Promise(res=>setTimeout(res,30));
  }
  throw new Error(err||'App did not become ready');
}
before(start);
after(async()=>{await stop();await rm(dir,{recursive:true,force:true});});
async function api(method,p,body){
  const r=await fetch(url+p,{method,...(body?{headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})});
  return [r.status,await r.json()];
}
const event={title:'Course lab',description:'Acceptance test event',dateTime:'2027-01-06T13:00',location:'Lab',capacity:2};
const create=async body=>{const [s,j]=await api('POST','/api/events',body);assert.equal(s,201);return '/api/events/'+j.event.id;};
const rsvp=(p,i,status='yes')=>api('POST',p+'/rsvps',{name:'Test student '+i,email:'student'+i+'@example.test',status});
test('serves the Event RSVP interface',async()=>{const r=await fetch(url);assert.equal(r.status,200);assert.match(await r.text(),/Event RSVP/);});
test('event CRUD and required-field validation',async()=>{assert.equal((await api('POST','/api/events',{...event,title:''}))[0],400);const p=await create(event);assert.equal((await api('GET',p))[1].event.title,event.title);assert.equal((await api('PUT',p,{...event,location:'Room 5'}))[1].event.location,'Room 5');assert.equal((await api('DELETE',p))[0],200);assert.equal((await api('GET',p))[0],404);});
test('yes/no RSVP, valid email, and full capacity',async()=>{const p=await create({...event,capacity:1});const invalid=await api('POST',p+'/rsvps',{name:'Student',email:'not-an-email',status:'yes'});assert.equal(invalid[0],400);assert.equal((await rsvp(p,1))[1].event.confirmedCount,1);const full=await rsvp(p,2);assert.equal(full[0],409);assert.equal(full[1].error,'Event full');assert.equal((await rsvp(p,2,'no'))[1].event.confirmedCount,1);assert.equal((await rsvp(p,1,'no'))[1].event.confirmedCount,0);assert.equal((await rsvp(p,2))[1].event.confirmedCount,1);});
test('events and RSVPs persist across a server restart',async()=>{const p=await create(event);await rsvp(p,1);await stop();await start();assert.equal((await api('GET',p))[1].event.confirmedCount,1);});
test('editing cannot set capacity below existing yes RSVPs',async()=>{const p=await create(event);await rsvp(p,1);await rsvp(p,2);const [status,body]=await api('PUT',p,{...event,capacity:1});assert.equal(status,400);assert.match(body.errors.capacity,/confirmed/i);assert.equal((await api('GET',p))[1].event.capacity,2);});
test('deleting all events stays empty across a server restart',async()=>{let list=(await api('GET','/api/events'))[1].events;for(const {id} of list)assert.equal((await api('DELETE','/api/events/'+id))[0],200);await stop();await start();assert.equal((await api('GET','/api/events'))[1].events.length,0);});
