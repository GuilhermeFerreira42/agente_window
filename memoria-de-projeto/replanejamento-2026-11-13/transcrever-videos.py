"""Análise operacional local de mídia fornecida; usa somente modelo já em cache."""
import json
import os
import sys
from pathlib import Path
os.environ['HF_HUB_OFFLINE'] = '1'
# CTranslate2 instalado ainda importa a API antiga; usar a implementação
# já distribuída no pip local, sem instalar/alterar pacotes ou simular o motor.
try:
    import pkg_resources
except ModuleNotFoundError:
    from pip._vendor import pkg_resources
    sys.modules['pkg_resources'] = pkg_resources
from faster_whisper import WhisperModel

home = Path(__file__).parent / 'videos'
model = WhisperModel('base', device='cpu', compute_type='int8', cpu_threads=4, local_files_only=True)
for stem in ('Record_2026_11_13_09_44_22_228', 'Record_2026_11_13_08_15_12_503'):
    target = home / (stem + '.transcricao.json')
    if target.exists():
        raise RuntimeError('Destino ocupado, preservar transcrição existente')
    segments, info = model.transcribe(str(Path('C:/Users/Usuario/Videos') / (stem + '.mp4')),
        language='pt', beam_size=5, vad_filter=True, condition_on_previous_text=False)
    lines = [{'inicio': round(s.start, 3), 'fim': round(s.end, 3), 'texto': s.text.strip()} for s in segments]
    target.write_text(json.dumps({'fonte': stem, 'metodo': 'faster-whisper base local int8; saída automática não validada',
        'duracao': info.duration, 'segmentos': lines}, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'video': stem, 'segmentos': len(lines), 'arquivo': str(target)}), flush=True)
