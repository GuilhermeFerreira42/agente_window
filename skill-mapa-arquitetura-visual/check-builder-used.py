#!/usr/bin/env python3
"""
Teste de não-regressão para o mapa de arquitetura visual.

Verifica que um HTML foi gerado pelo builder.py (e não escrito do zero por uma IA).

Uso:
    python3 check-builder-used.py caminho/para/mapa.html

Retorna:
    exit 0 se o HTML passou em todos os checks (foi gerado pelo builder)
    exit 1 se falhou em algum check (provavelmente foi escrito do zero)

Checks:
    1. HTML tem mais de 30KB (template sozinho é 44KB)
    2. HTML contém "const INVENTORY =" (marca do builder)
    3. HTML NÃO contém "{{INVENTORY_JSON}}" (placeholder não substituído)
    4. HTML contém "project3D" ou função equivalente (projeção 3D real)
    5. HTML contém "cameraTarget" (sistema de look-at)
    6. HTML contém "yaw" E "pitch" (controles 3D reais)
    7. HTML contém marker-end em SVG (vista 2D com setas)
    8. HTML contém ".node-3d" (classe do template)
    9. HTML contém self-check "✓ Mapa carregado"
"""

import sys
import re
from pathlib import Path


def check(html_content):
    """Roda todos os checks. Retorna lista de (check_name, passed, detail)."""
    results = []
    size_kb = len(html_content.encode('utf-8')) / 1024

    # Check 1: tamanho mínimo
    results.append((
        "Tamanho > 30KB",
        size_kb > 30,
        f"tamanho: {size_kb:.1f} KB"
    ))

    # Check 2: const INVENTORY = (marca do builder)
    results.append((
        "Contém 'const INVENTORY ='",
        "const INVENTORY =" in html_content,
        "marca que o builder substituiu o placeholder"
    ))

    # Check 3: placeholder não substituído (sinal de erro)
    has_unreplaced = "{{INVENTORY_JSON}}" in html_content or "{{PROJECT_NAME}}" in html_content
    results.append((
        "Sem placeholders não substituídos",
        not has_unreplaced,
        "placeholders {{...}} não devem aparecer no HTML final"
    ))

    # Check 4: projeção 3D real (função project3D ou similar)
    has_3d_proj = ("project3D" in html_content or
                   "function project" in html_content or
                   "Math.cos(state.yaw)" in html_content)
    results.append((
        "Projeção 3D real (yaw/pitch/perspectiva)",
        has_3d_proj,
        "não é Canvas 2D com rotação simples"
    ))

    # Check 5: cameraTarget (sistema de look-at)
    results.append((
        "Sistema de câmera look-at (cameraTarget)",
        "cameraTarget" in html_content,
        "câmera centra no cluster ao expandir"
    ))

    # Check 6: yaw E pitch (controles 3D reais)
    has_yaw_pitch = "state.yaw" in html_content and "state.pitch" in html_content
    results.append((
        "Variáveis yaw e pitch",
        has_yaw_pitch,
        "rotação 3D real, não 2D"
    ))

    # Check 7: SVG com marker-end (vista 2D com setas direcionais)
    has_svg_arrows = "marker-end" in html_content and "arrow-flow" in html_content
    results.append((
        "Vista 2D SVG com setas direcionais",
        has_svg_arrows,
        "vista 2D própria, não árvore reutilizada"
    ))

    # Check 8: classe .node-3d do template
    results.append((
        "Classe CSS '.node-3d' do template",
        ".node-3d" in html_content or 'node-3d' in html_content,
        "estilos do template aplicados"
    ))

    # Check 9: self-check no console
    results.append((
        "Self-check '✓ Mapa carregado'",
        "Mapa carregado" in html_content,
        "log de verificação embutido"
    ))

    # Check 10: MÚLTIPLOS tipos de aresta (não só um cor)
    # O template diferencia flow/contains/import/doc_apenas com cores
    has_multiple_edge_types = (
        "edge.kind === 'flow'" in html_content and
        "edge.kind === 'contains'" in html_content
    )
    results.append((
        "Múltiplos tipos de aresta diferenciados",
        has_multiple_edge_types,
        "não é um único tipo de linha laranja"
    ))

    # Check 11: função selectNode e toggle entre 2D/3D
    has_toggle = "switchView" in html_content or "view-3d-btn" in html_content
    results.append((
        "Toggle 2D/3D implementado",
        has_toggle,
        "botões para alternar entre vistas"
    ))

    # Check 12: busca com dropdown de resultados
    has_search = "performSearch" in html_content or "search-results" in html_content
    results.append((
        "Busca com dropdown de resultados",
        has_search,
        "não é só filtro de árvore"
    ))

    return results


def main():
    # Usa a mesma codificação do builder ao imprimir o resultado em um pipe no Windows.
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding='utf-8', errors='backslashreplace')

    if len(sys.argv) < 2:
        print("Uso: python3 check-builder-used.py caminho/para/mapa.html")
        sys.exit(2)

    html_path = Path(sys.argv[1])
    if not html_path.exists():
        print(f"Arquivo não encontrado: {html_path}", file=sys.stderr)
        sys.exit(2)

    html = html_path.read_text(encoding='utf-8')
    results = check(html)

    passed = sum(1 for _, p, _ in results if p)
    total = len(results)
    failed = [(name, detail) for name, p, detail in results if not p]

    print(f"=== Verificação anti-regressão ===")
    print(f"PASS: {passed}/{total}")
    print()
    for name, p, detail in results:
        marker = "✓" if p else "✗"
        print(f"  {marker} {name} ({detail})")

    if failed:
        print(f"\n❌ FALHOU em {len(failed)} checks.", file=sys.stderr)
        print(f"Este HTML provavelmente foi escrito do zero em vez de gerado pelo builder.py.", file=sys.stderr)
        print(f"Use: python3 builder.py inventory.json mapa.html", file=sys.stderr)
        sys.exit(1)
    else:
        print(f"\n✓ HTML foi gerado pelo builder.py corretamente.")
        sys.exit(0)


if __name__ == '__main__':
    main()
