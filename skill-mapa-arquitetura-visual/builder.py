#!/usr/bin/env python3
"""
Builder do Mapa de Arquitetura Visual — V2.

Lê um inventário JSON e produz um HTML único e offline com a vista 3D + 2D + árvore expansível.

Uso:
    python3 builder.py inventory.json saida.html [--titulo "Nome do Projeto"]

O builder:
1. Valida o inventário contra regras estritas (rejeita campos fora do schema)
2. Lê o template.html (que está na mesma pasta deste script)
3. Substitui {{PROJECT_NAME}} e {{INVENTORY_JSON}} no template
4. Escreve o HTML final

Não roda código do projeto do usuário. Não acessa rede. Não instala nada.
"""

import argparse
import json
import sys
from pathlib import Path


# ===== SCHEMA VALIDATION (STRICT) =====

ALLOWED_META_FIELDS = {"titulo", "subtitulo", "raiz_codigo", "gerado_por", "data_geracao",
                        "modo_entrada", "vocabulario"}
ALLOWED_BAIRRO_FIELDS = {"id", "nome", "posicao", "cor", "casas", "responsabilidade", "caminho", "descricao"}
ALLOWED_CASA_FIELDS = {"id", "nome", "bairro", "caminho", "responsabilidade",
                       "contratos_publicos", "contrato_nao_verificado", "modulos_reais",
                       "dependencias_verificadas", "relacoes_documentadas_apenas", "posicao_relativa"}
ALLOWED_DEP_FIELDS = {"alvo", "tipo", "evidencia"}
ALLOWED_RELACAO_FIELDS = {"origem", "destino", "tipo", "evidencia"}
ALLOWED_FLUXO_FIELDS = {"origem", "destino", "rotulo", "tipo"}
ALLOWED_RESP_FIELDS = {"nome", "arquivo", "descricao"}  # descricao, NÃO detalhe
ALLOWED_CUSTOM_FIELDS = {"tipo", "cor", "estilo", "seta", "rotulo_padrao"}

FORBIDDEN_CASA_FIELDS = {
    "modulos": "Use 'contratos_publicos' (símbolos do barrel) ou 'modulos_reais' (caminhos de arquivos).",
    "evidencia": "Evidência em nível de casa não é suportada. Coloque em dependencias_verificadas ou relacoes.",
    "doc_apenas": "doc_apenas é um tipo de relação, não uma propriedade de casa. Use em 'relacoes' com tipo='doc_apenas'.",
    "detalhe": "Campo 'detalhe' não existe. Use 'descricao' em responsabilidades_concentradas.",
}

FORBIDDEN_RESP_FIELDS = {
    "detalhe": "Use 'descricao' em vez de 'detalhe'",
}

FORBIDDEN_TOP_FIELDS = {
    "notas": "Campo 'notas' não existe. Use _meta.subtitulo para observações.",
}


class ValidationError(Exception):
    pass


def validate_inventory(inv):
    """Valida o inventário contra regras estritas."""
    errors = []

    if not isinstance(inv, dict):
        raise ValidationError("Inventário deve ser um objeto JSON")

    # Top-level forbidden fields
    for field, msg in FORBIDDEN_TOP_FIELDS.items():
        if field in inv:
            errors.append(f"Campo proibido '{field}' no topo do inventário: {msg}")

    # _meta
    meta = inv.get("_meta", {})
    if not isinstance(meta, dict):
        errors.append("_meta deve ser um objeto")
    else:
        for field in meta:
            if field not in ALLOWED_META_FIELDS:
                errors.append(f"Campo não reconhecido '_meta.{field}'. Permitidos: {sorted(ALLOWED_META_FIELDS)}")

    # bairros
    bairros = inv.get("bairros")
    if not isinstance(bairros, list):
        raise ValidationError("Campo 'bairros' é obrigatório e deve ser uma lista")
    if len(bairros) == 0:
        raise ValidationError("Campo 'bairros' não pode ser vazio")
    if len(bairros) > 10:
        errors.append(f"Muitos bairros ({len(bairros)}). Máximo recomendado: 5, absoluto: 10.")

    bairro_ids = set()
    casa_ids = set()
    for i, b in enumerate(bairros):
        if not isinstance(b, dict):
            errors.append(f"Bairro {i} deve ser objeto")
            continue
        for field in b:
            if field not in ALLOWED_BAIRRO_FIELDS:
                errors.append(f"Campo não reconhecido 'bairros[{i}].{field}'")

        if "id" not in b:
            errors.append(f"Bairro {i} sem 'id'")
        elif not isinstance(b["id"], str) or not b["id"].startswith("b"):
            errors.append(f"Bairro {i}.id deve começar com 'b' (ex: 'b1-pedidos'). Encontrado: '{b.get('id')}'")
        else:
            if b["id"] in bairro_ids:
                errors.append(f"Bairro {i}.id duplicado: '{b['id']}'")
            bairro_ids.add(b["id"])

        if "nome" not in b:
            errors.append(f"Bairro {i} ({b.get('id', '?')}) sem 'nome'")
        if "casas" not in b:
            errors.append(f"Bairro {i} ({b.get('id', '?')}) sem 'casas'")
            continue

        casas = b["casas"]
        if not isinstance(casas, list):
            errors.append(f"bairros[{i}].casas deve ser lista")
            continue

        for j, c in enumerate(casas):
            if not isinstance(c, dict):
                errors.append(f"bairros[{i}].casas[{j}] deve ser objeto")
                continue

            # Forbidden fields check (CRITICAL)
            for field, msg in FORBIDDEN_CASA_FIELDS.items():
                if field in c:
                    errors.append(f"bairros[{i}].casas[{j}] ({c.get('id', '?')}): campo proibido '{field}' — {msg}")

            for field in c:
                if field not in ALLOWED_CASA_FIELDS:
                    errors.append(f"Campo não reconhecido 'bairros[{i}].casas[{j}].{field}'")

            if "id" not in c:
                errors.append(f"Casa {j} do bairro {b.get('id')} sem 'id'")
            elif not isinstance(c["id"], str) or not c["id"].startswith("casa-"):
                errors.append(f"Casa {j}.id deve começar com 'casa-' (ex: 'casa-pedidos'). Encontrado: '{c.get('id')}'")
            else:
                if c["id"] in casa_ids:
                    errors.append(f"Casa {j}.id duplicado: '{c['id']}'")
                casa_ids.add(c["id"])

            if "nome" not in c:
                errors.append(f"Casa {j} ({c.get('id', '?')}) sem 'nome'")
            if "caminho" not in c:
                errors.append(f"Casa {j} ({c.get('id', '?')}) sem 'caminho'")

            # Validate contratos_publicos
            if "contratos_publicos" in c:
                cp = c["contratos_publicos"]
                if not isinstance(cp, list) or not all(isinstance(x, str) for x in cp):
                    errors.append(f"Casa {j} ({c.get('id', '?')}): contratos_publicos deve ser lista de strings")

            # Validate contrato_nao_verificado (new in V2)
            if "contrato_nao_verificado" in c:
                if not isinstance(c["contrato_nao_verificado"], bool):
                    errors.append(f"Casa {j} ({c.get('id', '?')}): contrato_nao_verificado deve ser booleano")

            # Validate modulos_reais (new in V2)
            if "modulos_reais" in c:
                mr = c["modulos_reais"]
                if not isinstance(mr, list) or not all(isinstance(x, str) for x in mr):
                    errors.append(f"Casa {j} ({c.get('id', '?')}): modulos_reais deve ser lista de strings")

            # Sanity: if contrato_nao_verificado is true, contratos_publicos should be empty
            if c.get("contrato_nao_verificado") and c.get("contratos_publicos"):
                errors.append(f"Casa {j} ({c.get('id', '?')}): contrato_nao_verificado=true mas contratos_publicos não está vazio. Inconsistência.")

            # Validate dependencias_verificadas
            if "dependencias_verificadas" in c:
                deps = c["dependencias_verificadas"]
                if not isinstance(deps, list):
                    errors.append(f"Casa {j} ({c.get('id', '?')}): dependencias_verificadas deve ser lista")
                else:
                    for k, d in enumerate(deps):
                        if not isinstance(d, dict):
                            errors.append(f"Casa {j}.dependencias_verificadas[{k}] deve ser objeto")
                            continue
                        for field in d:
                            if field not in ALLOWED_DEP_FIELDS:
                                errors.append(f"Campo não reconhecido 'dependencias_verificadas[{k}].{field}'")
                        if "alvo" not in d:
                            errors.append(f"Casa {j}.dependencias_verificadas[{k}] sem 'alvo'")
                        if "tipo" not in d:
                            errors.append(f"Casa {j}.dependencias_verificadas[{k}] sem 'tipo'")
                        elif d["tipo"] != "doc_apenas" and "evidencia" not in d:
                            errors.append(f"Casa {j}.dependencias_verificadas[{k}] sem 'evidencia' (obrigatório quando tipo != doc_apenas)")

    # relacoes
    relacoes = inv.get("relacoes", [])
    if not isinstance(relacoes, list):
        errors.append("'relacoes' deve ser lista")
    else:
        for i, r in enumerate(relacoes):
            if not isinstance(r, dict):
                errors.append(f"relacoes[{i}] deve ser objeto")
                continue
            for field in r:
                if field not in ALLOWED_RELACAO_FIELDS:
                    errors.append(f"Campo não reconhecido 'relacoes[{i}].{field}'")
            if "origem" not in r:
                errors.append(f"relacoes[{i}] sem 'origem'")
            if "destino" not in r:
                errors.append(f"relacoes[{i}] sem 'destino'")
            if "tipo" not in r:
                errors.append(f"relacoes[{i}] sem 'tipo'")
            elif r["tipo"] != "doc_apenas" and r.get("tipo") != "contains" and "evidencia" not in r:
                errors.append(f"relacoes[{i}] sem 'evidencia' (obrigatório quando tipo != doc_apenas e != contains)")

    # fluxo_de_dados
    fluxo = inv.get("fluxo_de_dados", [])
    if not isinstance(fluxo, list):
        errors.append("'fluxo_de_dados' deve ser lista")
    else:
        for i, f in enumerate(fluxo):
            if not isinstance(f, dict):
                errors.append(f"fluxo_de_dados[{i}] deve ser objeto")
                continue
            for field in f:
                if field not in ALLOWED_FLUXO_FIELDS:
                    errors.append(f"Campo não reconhecido 'fluxo_de_dados[{i}].{field}'")
            if "origem" not in f:
                errors.append(f"fluxo_de_dados[{i}] sem 'origem'")
            if "destino" not in f:
                errors.append(f"fluxo_de_dados[{i}] sem 'destino'")

    # responsabilidades_concentradas
    resp = inv.get("responsabilidades_concentradas", [])
    if not isinstance(resp, list):
        errors.append("'responsabilidades_concentradas' deve ser lista")
    else:
        for i, r in enumerate(resp):
            if not isinstance(r, dict):
                errors.append(f"responsabilidades_concentradas[{i}] deve ser objeto")
                continue
            for field, msg in FORBIDDEN_RESP_FIELDS.items():
                if field in r:
                    errors.append(f"responsabilidades_concentradas[{i}]: campo proibido '{field}' — {msg}")
            for field in r:
                if field not in ALLOWED_RESP_FIELDS:
                    errors.append(f"Campo não reconhecido 'responsabilidades_concentradas[{i}].{field}'")
            if "nome" not in r:
                errors.append(f"responsabilidades_concentradas[{i}] sem 'nome'")

    # relacoes_customizadas
    custom = inv.get("relacoes_customizadas", [])
    if not isinstance(custom, list):
        errors.append("'relacoes_customizadas' deve ser lista")
    else:
        for i, c in enumerate(custom):
            if not isinstance(c, dict):
                errors.append(f"relacoes_customizadas[{i}] deve ser objeto")
                continue
            for field in c:
                if field not in ALLOWED_CUSTOM_FIELDS:
                    errors.append(f"Campo não reconhecido 'relacoes_customizadas[{i}].{field}'")
            if "tipo" not in c:
                errors.append(f"relacoes_customizadas[{i}] sem 'tipo'")
            if "cor" not in c:
                errors.append(f"relacoes_customizadas[{i}] sem 'cor'")

    if errors:
        raise ValidationError("Inventário inválido. Corrija antes de gerar o HTML:\n  - " + "\n  - ".join(errors))


# ===== BUILD =====

def detect_copy(inventory, example_path):
    """Detecta se o inventário é uma cópia do exemplo fictício.

    Compara nomes de bairros e casas com o exemplo. Se mais de 50% dos
    nomes batem, considera cópia e retorna True + os conjuntos de overlap.
    """
    with open(example_path, 'r', encoding='utf-8') as f:
        example = json.load(f)

    # Comparar nomes de bairros
    inv_bairros = set(b.get('nome', '') for b in inventory.get('bairros', []))
    ex_bairros = set(b.get('nome', '') for b in example.get('bairros', []))
    overlap_bairros = inv_bairros & ex_bairros

    # Comparar nomes de casas
    inv_casas = set()
    for b in inventory.get('bairros', []):
        for c in b.get('casas', []):
            inv_casas.add(c.get('nome', ''))
    ex_casas = set()
    for b in example.get('bairros', []):
        for c in b.get('casas', []):
            ex_casas.add(c.get('nome', ''))
    overlap_casas = inv_casas & ex_casas

    # Se mais de 50% dos nomes batem com o exemplo, é cópia
    total = len(inv_bairros) + len(inv_casas)
    overlap = len(overlap_bairros) + len(overlap_casas)
    if total > 0 and overlap / total > 0.5:
        return True, overlap_bairros, overlap_casas
    return False, overlap_bairros, overlap_casas


def build(inventory_path, output_path, title=None):
    inventory_file = Path(inventory_path).resolve()
    output_file = Path(output_path).resolve()

    if not inventory_file.exists():
        raise FileNotFoundError(f"Inventário não encontrado: {inventory_file}")

    with open(inventory_file, 'r', encoding='utf-8') as f:
        inventory = json.load(f)

    try:
        validate_inventory(inventory)
    except ValidationError as e:
        print(f"❌ Inventário inválido:\n{e}", file=sys.stderr)
        print(f"\nCorrija o JSON e tente novamente. Não tente editar o template — ele espera exatamente os campos do schema.", file=sys.stderr)
        sys.exit(1)

    # Aviso (não erro): vocabulário não customizado em _meta
    vocab = inventory.get('_meta', {}).get('vocabulario', {})
    if not vocab:
        print("⚠️  AVISO: vocabulario não definido em _meta. Usando defaults genéricos.")
        print("    Considere customizar para o vocabulário do seu projeto.")

    if title is None:
        meta = inventory.get("_meta", {})
        title = meta.get("titulo") or inventory_file.stem or 'Codebase'

    script_dir = Path(__file__).parent

    # Detecção de cópia do exemplo fictício (segunda linha de defesa anti-cópia).
    # Pula quando o próprio exemplo está sendo usado para gerar o HTML de demonstração.
    example_path = script_dir / 'examples' / 'exemplo_ficticio.json'
    if example_path.exists() and inventory_file != example_path.resolve():
        try:
            is_copy, overlap_bairros, overlap_casas = detect_copy(inventory, example_path)
        except Exception:
            is_copy = False
        if is_copy:
            print("⚠️  AVISO: Este inventário parece ser uma cópia do exemplo fictício.")
            if overlap_bairros:
                print(f"    Bairros coincidentes: {', '.join(sorted(overlap_bairros))}")
            if overlap_casas:
                print(f"    Casas coincidentes: {', '.join(sorted(overlap_casas))}")
            print("    O exemplo é APENAS referência de formato. Produza um inventário")
            print("    novo a partir do codebase que você está analisando.")

    template_path = script_dir / 'template.html'
    if not template_path.exists():
        raise FileNotFoundError(
            f"Template não encontrado: {template_path}\n"
            f"Certifique-se de que o template.html está na mesma pasta do builder.py. "
            f"Se a skill veio sem template, gere o HTML direto seguindo as instruções do SKILL.md (Caminho 2)."
        )
    with open(template_path, 'r', encoding='utf-8') as f:
        template = f.read()

    if '{{INVENTORY_JSON}}' not in template:
        raise ValueError("Template inválido: placeholder {{INVENTORY_JSON}} não encontrado")
    if '{{PROJECT_NAME}}' not in template:
        raise ValueError("Template inválido: placeholder {{PROJECT_NAME}} não encontrado")

    inventory_json = json.dumps(inventory, ensure_ascii=False, separators=(',', ':'))

    # Stats
    n_bairros = len(inventory.get('bairros', []))
    n_casas = sum(len(b.get('casas', [])) for b in inventory.get('bairros', []))
    n_relacoes = len(inventory.get('relacoes', []))
    n_fluxos = len(inventory.get('fluxo_de_dados', []))
    n_dividas = len(inventory.get('responsabilidades_concentradas', []))
    n_modulos_reais = sum(len(c.get('modulos_reais', []))
                          for b in inventory.get('bairros', [])
                          for c in b.get('casas', []))
    n_nao_verificados = sum(1 for b in inventory.get('bairros', [])
                            for c in b.get('casas', [])
                            if c.get('contrato_nao_verificado'))

    html = template.replace('{{PROJECT_NAME}}', title)
    html = html.replace('{{INVENTORY_JSON}}', inventory_json)

    if '{{INVENTORY_JSON}}' in html or '{{PROJECT_NAME}}' in html:
        raise RuntimeError("Falha ao substituir placeholders no template")

    output_file.parent.mkdir(parents=True, exist_ok=True)
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write(html)

    size_kb = output_file.stat().st_size / 1024
    print(f"✓ Mapa gerado: {output_file}")
    print(f"  Tamanho: {size_kb:.1f} KB")
    print(f"  Bairros: {n_bairros} · Casas: {n_casas} · Módulos reais: {n_modulos_reais}")
    print(f"  Relações: {n_relacoes} · Fluxos: {n_fluxos} · Dívidas: {n_dividas}")
    print(f"  Contratos não verificados: {n_nao_verificados} casa(s)")
    print(f"  Para abrir: file://{output_file}")

    if output_file.stat().st_size < 30000:
        print(f"\n⚠️  AVISO: HTML gerado tem menos de 30KB ({size_kb:.1f} KB).", file=sys.stderr)
        print(f"  Isso geralmente significa que o template está incompleto.", file=sys.stderr)

    return str(output_file)


def main():
    # No Windows, a saída redirecionada pode usar CP1252 e rejeitar os símbolos do relatório.
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding='utf-8', errors='backslashreplace')

    parser = argparse.ArgumentParser(
        description='Gera um mapa de arquitetura visual (HTML) a partir de um inventário JSON.'
    )
    parser.add_argument('inventory', help='Caminho para o arquivo inventory.json')
    parser.add_argument('output', nargs='?', default='mapa-arquitetura.html',
                        help='Caminho do HTML de saída (padrão: mapa-arquitetura.html)')
    parser.add_argument('--titulo', default=None,
                        help='Título do projeto (padrão: usa _meta.titulo do inventário)')
    args = parser.parse_args()

    try:
        build(args.inventory, args.output, args.titulo)
    except (FileNotFoundError, ValueError, RuntimeError) as e:
        print(f"Erro: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
