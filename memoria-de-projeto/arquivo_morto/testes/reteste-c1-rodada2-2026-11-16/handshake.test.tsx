import {act,cleanup,fireEvent,render,screen} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/@testing-library/react/dist/index.js'
import {afterEach,expect,it} from 'vitest'
import {SessionLanding} from '../../agente_window/platform/apps/workbench-v2/src/components/SessionLanding'

afterEach(cleanup)

it('devolve o primeiro rascunho quando falha assíncrona ocorre com campo vazio',async()=>{
 let devolver!: (value:boolean)=>void
 const resultado=new Promise<boolean>(resolve=>{devolver=resolve})
 render(<SessionLanding workspace="fixture" onSubmit={()=>resultado}/> )
 const campo=screen.getByLabelText('Mensagem para a nova sessão')
 fireEvent.change(campo,{target:{value:'PRIMEIRA mensagem ainda não salva'}})
 fireEvent.click(screen.getByRole('button',{name:'Enviar mensagem'}))
 await act(async()=>{devolver(false);await resultado})
 expect(campo).toHaveValue('PRIMEIRA mensagem ainda não salva')
})

it('não perde o primeiro rascunho recusado se usuário começou outro enquanto aguardava',async()=>{
 let devolver!: (value:boolean)=>void
 const resultado=new Promise<boolean>(resolve=>{devolver=resolve})
 render(<SessionLanding workspace="fixture" onSubmit={()=>resultado}/> )
 const campo=screen.getByLabelText('Mensagem para a nova sessão')
 fireEvent.change(campo,{target:{value:'PRIMEIRA mensagem ainda não salva'}})
 fireEvent.click(screen.getByRole('button',{name:'Enviar mensagem'}))
 fireEvent.change(campo,{target:{value:'SEGUNDA mensagem em edição'}})
 await act(async()=>{devolver(false);await resultado})
 expect(campo).toHaveValue('SEGUNDA mensagem em edição')
 // Não há ACK, sessão criada ou qualquer outro destino para a primeira.
 // Preservar o texto novo é correto, mas o original também precisa continuar
 // acessível ao usuário (no campo ou em aviso/recuperação).
 expect(document.body.textContent+' '+(campo as HTMLTextAreaElement).value)
   .toContain('PRIMEIRA mensagem ainda não salva')
})
