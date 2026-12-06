import fs from 'node:fs';
const info=JSON.parse(fs.readFileSync(new URL('./servidor-info.json',import.meta.url)));
const request=async(route,method='GET',body)=>{const r=await fetch(info.url+route,{method,headers:{origin:info.url,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()};
const sessions=(await request('/api/sessions')).sessions.sort((a,b)=>a.id.localeCompare(b.id));
const state=await Promise.all(sessions.map(s=>request('/api/sessions/'+s.id)));
if(process.argv[2]==='capture'){
 fs.writeFileSync(new URL('./reinicio-antes.json',import.meta.url),JSON.stringify({pid:info.pid,profile:info.profile,state},null,2));console.log('Estado confirmado capturado',state.length);
}else{
 const before=JSON.parse(fs.readFileSync(new URL('./reinicio-antes.json',import.meta.url)));
 if(before.pid===info.pid)throw new Error('O processo não mudou');
 if(JSON.stringify(before.state)!==JSON.stringify(state))throw new Error('Estado/ACK mudou após reinício');
 for(const item of state){const ack=await request('/api/sessions','POST',{session:item.session,creationId:item.ack.creationId});if(ack.revision!==item.ack.creationRevision)throw new Error('ACK de criação não foi reconhecido')}
 fs.writeFileSync(new URL('./reinicio-resultado.json',import.meta.url),JSON.stringify({passed:true,node:process.version,previousPid:before.pid,pid:info.pid,sessions:state.length,identical:true,replayedCreationAcks:true},null,2));console.log('Reinício de processo: sessões e ACKs íntegros; replay reconhecido',state.length);
}
