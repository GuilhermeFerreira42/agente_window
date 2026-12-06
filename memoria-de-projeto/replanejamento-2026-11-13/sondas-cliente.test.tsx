// Sondas diagnósticas: afirmam comportamento observado, NÃO simulam correções.
// Rede/browser são sintéticos; código importado é o do HEAD do produto.
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useSessionPersistence } from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/useSessionPersistence';
import { SessionPersistenceNotice } from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/SessionPersistenceNotice';
import { persistSession, removePersistedSession } from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/sessionsClient';

const json = (body: unknown, status=200) => new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
const session = () => ({id:crypto.randomUUID(),title:'Sonda sintética',workspace:'synthetic',workspacePath:'C:/synthetic',
  section:'today',status:'completed',updated:'agora',diffAdded:0,diffRemoved:0,branch:null,
  mainChatId:'main',persistenceRevision:1,chats:[{id:'main',title:'Principal',status:'completed',messages:[]}]});
function Harness({ initial }: {initial:any[]}) {
  const [sessions,setSessions]=useState(initial);
  const p=useSessionPersistence(sessions,true,()=>{});
  return <><SessionPersistenceNotice {...p} onRecover={p.recover}/>
    <button onClick={()=>setSessions(old=>old.map((s,i)=>i===0?{...s,title:s.title+' edit'}:s))}>Editar</button></>;
}
beforeEach(()=>localStorage.clear());
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.restoreAllMocks()});

it('S01: falha transitória 500 mantém autosave bloqueado mesmo depois de rede recuperada e nova edição',async()=>{
  let healthy=false;
  const fetchMock=vi.fn(async()=>healthy?json({persistenceRevision:20}):json({code:'session_persistence_error'},500));
  vi.stubGlobal('fetch',fetchMock);
  render(<Harness initial={[session()]}/>);
  await screen.findByRole('alert');
  healthy=true;
  fireEvent.click(screen.getByText('Editar'));
  await act(async()=>{await new Promise(r=>setTimeout(r,400))});
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('alert')).toHaveTextContent('Unsaved conversation');
});

it('S02: cópia aceita e GET subsequente falho deixa aviso; nova tentativa cria segunda cópia',async()=>{
  const source=session();
  const copies:any[]=[];
  vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{
    if(init?.method==='PUT'){
      const data=JSON.parse(String(init.body)).session;
      if(data.id===source.id)return json({code:'stale_session_snapshot',currentRevision:50},409);
      copies.push(data);return json({persistenceRevision:data.persistenceRevision});
    }
    return json({code:'session_persistence_error'},500);
  }));
  render(<Harness initial={[source]}/>);
  await screen.findByRole('alert');
  fireEvent.click(screen.getByRole('button',{name:'Save a separate copy'}));
  await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent('Recovery could not finish'));
  expect(copies).toHaveLength(1);
  await waitFor(()=>expect(screen.getByRole('button',{name:'Save a separate copy'})).not.toBeDisabled());
  fireEvent.click(screen.getByRole('button',{name:'Save a separate copy'}));
  await waitFor(()=>expect(copies).toHaveLength(2));
  expect(copies[0].id).not.toBe(copies[1].id);
});

it('S03: editar uma sessão volta a enviar também a sessão sem alterações',async()=>{
  const a=session(),b=session();
  const bodies:any[]=[];
  vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{const body=JSON.parse(String(init?.body)).session;bodies.push(body);return json({persistenceRevision:body.persistenceRevision})}));
  render(<Harness initial={[a,b]}/>);
  await waitFor(()=>expect(bodies).toHaveLength(2));
  fireEvent.click(screen.getByText('Editar'));
  await waitFor(()=>expect(bodies).toHaveLength(4));
  expect(bodies.filter(s=>s.id===b.id)).toHaveLength(2);
});

it('S04: o cliente aceita novo PUT atrasado para o mesmo ID depois de DELETE confirmado',async()=>{
  const source=session();
  const methods:string[]=[];
  vi.stubGlobal('fetch',vi.fn(async(_url,init)=>{
    methods.push(init?.method??'GET');return json(init?.method==='PUT'?{persistenceRevision:30}:{ok:true});
  }));
  await persistSession(source as any);
  await removePersistedSession(source.id);
  await persistSession(source as any);
  expect(methods).toEqual(['PUT','DELETE','PUT']);
});
