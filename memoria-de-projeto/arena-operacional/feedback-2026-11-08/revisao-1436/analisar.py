from pathlib import Path
from PIL import Image,ImageDraw
base=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\arena-operacional\feedback-2026-11-08\revisao-1436');frames=list((base/'frames').glob('*.jpg'))
for batch in range(0,len(frames),12):
 canvas=Image.new('RGB',(1200,4*250));d=ImageDraw.Draw(canvas)
 for k,p in enumerate(frames[batch:batch+12]):
  im=Image.open(p);im.thumbnail((400,225));x=(k%3)*400;y=(k//3)*250;canvas.paste(im,(x,y));d.text((x+8,y+227),str((batch+k)*20)+'s',fill='white')
 canvas.save(base/f'contato-{batch//12+1}.jpg')
from faster_whisper import WhisperModel
model=WhisperModel('tiny',device='cpu',compute_type='int8',cpu_threads=2,local_files_only=True)
segments,info=model.transcribe(str(base/'audio.wav'),language='pt',beam_size=3,vad_filter=False)
with (base/'transcricao.txt').open('w',encoding='utf-8') as f:
 for s in segments:f.write(f'[{s.start:.1f}-{s.end:.1f}] {s.text.strip()}\n');f.flush()
print('Transcrição local concluída.')
