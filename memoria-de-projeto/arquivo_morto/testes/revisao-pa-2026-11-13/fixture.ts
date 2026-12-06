import {randomUUID} from 'node:crypto'
export function session(marker='old'):any {
 const id=randomUUID();
 return {id,slug:id,title:marker,workspace:'fixture',workspacePath:process.env.AGENTE_WINDOW_TEST_HOME,section:'today',status:'completed',updated:'now',diffAdded:0,diffRemoved:0,branch:null,persistenceRevision:1,mainChatId:'main',chats:[{id:'main',title:'Main',status:'completed',messages:[{id:'m1',role:'user',content:marker,time:'10:00'}]}]};
}
export function changed(s:any, marker:string, base=1, rev=2, mutationId=randomUUID()):any {
 return {...s,title:marker,persistenceRevision:rev,expectedRevision:base,mutationId,chats:[{...s.chats[0],messages:[{...s.chats[0].messages[0],content:marker}]}]};
}
