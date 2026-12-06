import os,sys,json
from pathlib import Path
from PIL import Image,ImageDraw
p=Path('C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/revisao-visual-C2-2026-11-16')
frames=sorted((p/'frames').glob('*.jpg'))
canvas=Image.new('RGB',(1872,((len(frames)+1)//2)*564),'#eeeeee')
d=ImageDraw.Draw(canvas)
for i,f in enumerate(frames):
 im=Image.open(f); x=(i%2)*936;y=(i//2)*564
 canvas.paste(im,(x,y+24));d.text((x+8,y+4),f'{i*3:02d}s aproximados | {f.name}',fill='#000000')
canvas.save(p/'contato.jpg',quality=88)
os.environ['HF_HUB_OFFLINE']='1'
try: import pkg_resources
except ModuleNotFoundError:
 from pip._vendor import pkg_resources
 sys.modules['pkg_resources']=pkg_resources
from faster_whisper import WhisperModel
model=WhisperModel('base',device='cpu',compute_type='int8',cpu_threads=4,local_files_only=True)
segments,info=model.transcribe('C:/Users/Usuario/Videos/Record_2026_11_16_17_30_57_182.mp4',language='pt',beam_size=5,vad_filter=True,condition_on_previous_text=False)
rows=[{'inicio':round(s.start,2),'fim':round(s.end,2),'texto':s.text.strip()} for s in segments]
(p/'transcricao.json').write_text(json.dumps({'metodo':'faster-whisper base local; transcricao automatica auxiliar','segmentos':rows},ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(rows,ensure_ascii=False))
