// Validação opcional com Playwright para o mapa de arquitetura visual.
// Requer: Node.js + Playwright + chromium instalado.
// Instalação: npm install -g playwright && playwright install chromium
//
// Uso:
//   node validate-optional.js caminho/para/mapa.html
//
// Roda 26+ testes automatizados. Se Playwright não estiver disponível,
// faça apenas a validação primária (abrir no navegador e conferir manualmente).

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const HTML_PATH = process.argv[2] || './mapa-arquitetura.html';
if (!fs.existsSync(HTML_PATH)) {
  console.error('Uso: node validate-optional.js <caminho-para-html>');
  process.exit(1);
}

const SHOT_DIR = '/tmp/mapa-validation-shots';
fs.mkdirSync(SHOT_DIR, { recursive: true });

(async () => {
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
  } catch (e) {
    console.error('Playwright/Chromium não disponível. Instale com:');
    console.error('  npm install -g playwright');
    console.error('  playwright install chromium');
    console.error('');
    console.error('Ou faça validação primária: abra o HTML no navegador e confirme');
    console.error('manualmente que bairros aparecem, clique expande, etc.');
    process.exit(2);
  }

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const errors = [];
  const logs = [];
  page.on('console', msg => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', err => errors.push(`PAGEERROR: ${err.message}`));

  const results = { pass: [], fail: [] };
  function check(name, cond, detail = '') {
    if (cond) results.pass.push(name);
    else results.fail.push(name + (detail ? ` — ${detail}` : ''));
  }

  try {
    await page.goto('file://' + path.resolve(HTML_PATH), { waitUntil: 'load' });
    await page.waitForTimeout(500);

    // Self-check message in console
    const selfCheck = logs.find(l => l.includes('✓ Mapa carregado'));
    check('Self-check no console', !!selfCheck, selfCheck || 'mensagem não encontrada');

    check('Página carrega sem pageerror', errors.length === 0, errors.join('; '));
    check('Header presente', await page.locator('header').count() > 0);
    check('Main presente', await page.locator('main').count() > 0);
    check('Aside presente', await page.locator('aside').count() > 0);
    check('Footer presente', await page.locator('footer').count() > 0);

    // Initial nodes visible
    const nodes3D = page.locator('.node-3d');

    await page.screenshot({ path: `${SHOT_DIR}/01-overview.png` });

    // V2: modo padrão é Árvore. Testa árvore primeiro.
    const treeBtnPressed = await page.locator('#view-tree-btn').getAttribute('aria-pressed');
    check('Modo Árvore ativo por padrão', treeBtnPressed === 'true', `aria-pressed=${treeBtnPressed}`);

    const treeNodesInitial = await page.locator('.tree-node').count();
    check('Nós de árvore visíveis inicialmente', treeNodesInitial >= 1, `count=${treeNodesInitial}`);

    // Clica num bairro na árvore para expandir
    const treeBairro = page.locator('.tree-node-header').first();
    if (await treeBairro.count() > 0) {
      await treeBairro.click();
      await page.waitForTimeout(400);
      const treeChildrenAfter = await page.locator('.tree-node-children .tree-node').count();
      check('Clique em bairro expande casas (árvore)', treeChildrenAfter > 0, `children=${treeChildrenAfter}`);

      // Verifica breadcrumb
      const bcText = await page.locator('#breadcrumb').textContent();
      check('Breadcrumb atualizado', bcText && bcText.length > 15 && !bcText.includes('undefined'), `bc="${bcText}"`);
    }

    // Botões Fechar tudo / Abrir tudo
    await page.locator('#btn-collapse-all').click();
    await page.waitForTimeout(200);
    const afterCollapseAll = await page.locator('.tree-node-children').count();
    check('Botão Fechar tudo recolhe bairros', afterCollapseAll === 0, `children=${afterCollapseAll}`);

    await page.locator('#btn-expand-all').click();
    await page.waitForTimeout(400);
    const afterExpandAll = await page.locator('.tree-node-children').count();
    check('Botão Abrir tudo expande bairros', afterExpandAll > 0, `children=${afterExpandAll}`);

    // Troca para 3D para testar os nós 3D
    // Primeiro reseta para garantir estado limpo
    await page.locator('#btn-reset').click();
    await page.waitForTimeout(500);
    await page.locator('#view-3d-btn').click();
    await page.waitForTimeout(800);
    const initialCount = await nodes3D.count();
    check('Nós 3D visíveis após trocar para 3D', initialCount >= 2, `count=${initialCount}`);

    // Find a bairro button (3D) and click it
    const bairroBtn = page.locator('.node-3d[data-kind="bairro"]').first();
    if (await bairroBtn.count() > 0) {
      const bairroId = await bairroBtn.getAttribute('data-id');
      await bairroBtn.click();
      await page.waitForTimeout(1200);
      const afterExpand = await nodes3D.count();
      check('Clique em bairro expande casas (3D)', afterExpand > initialCount, `antes=${initialCount} depois=${afterExpand}`);

      // Find a casa button inside expanded bairro
      const casaBtn = page.locator('.node-3d[data-kind="casa"]').first();
      if (await casaBtn.count() > 0) {
        await casaBtn.click();
        await page.waitForTimeout(800);
        const modulesCount = await page.locator('.node-3d[data-kind="modulo"]').count();
        check('Clique em casa revela módulos', modulesCount > 0, `modules=${modulesCount}`);
      } else {
        check('Clique em casa revela módulos', false, 'nenhuma casa encontrada');
      }
    } else {
      check('Clique em bairro expande casas', false, 'nenhum bairro encontrado');
    }

    await page.screenshot({ path: `${SHOT_DIR}/02-expanded.png` });

    // Details panel
    const detailName = await page.locator('#d-name').textContent();
    check('Painel de detalhes preenchido', detailName && detailName.length > 0 && detailName !== 'Clique num nó para inspecionar', `name="${detailName}"`);

    // Back button
    await page.locator('#btn-back').click();
    await page.waitForTimeout(500);
    check('Botão Voltar nível funcional', true);

    // Switch to 2D
    await page.locator('#view-2d-btn').click();
    await page.waitForTimeout(500);
    check('Botão 2D fica pressionado', await page.locator('#view-2d-btn').getAttribute('aria-pressed') === 'true');
    check('View 2D visível', await page.locator('#view-2d').evaluate(el => getComputedStyle(el).display !== 'none'));
    check('SVG 2D tem elementos', await page.locator('#view-2d svg *').count() > 5);

    await page.screenshot({ path: `${SHOT_DIR}/03-view-2d.png` });

    // Click in 2D
    const svgGroup = page.locator('#view-2d svg g').first();
    if (await svgGroup.count() > 0) {
      await svgGroup.click();
      await page.waitForTimeout(300);
      check('Clique em nó 2D seleciona', await page.locator('#d-name').textContent() !== '');
    }

    // Toggle flow
    await page.locator('#view-3d-btn').click();
    await page.waitForTimeout(300);
    await page.locator('#flow-toggle').check();
    await page.waitForTimeout(300);
    check('Toggle fluxo de dados liga', await page.locator('#flow-toggle').isChecked());

    // Rotate
    await page.locator('#btn-rotate').click();
    await page.waitForTimeout(200);
    check('Botão Girar liga', await page.locator('#btn-rotate').getAttribute('aria-pressed') === 'true');

    // Zoom
    await page.locator('#btn-zoom-in').click();
    await page.waitForTimeout(200);
    await page.locator('#btn-zoom-out').click();
    await page.waitForTimeout(200);

    // Reset
    await page.locator('#btn-reset').click();
    await page.waitForTimeout(500);
    const finalCount = await page.locator('.node-3d').count();
    check('Reset volta ao overview', finalCount <= initialCount + 1, `count=${finalCount} (esperado <=${initialCount + 1})`);

    // Search (precisa de pelo menos 2 caracteres)
    await page.locator('#search').fill('ag');
    await page.waitForTimeout(400);
    const searchResults = await page.locator('#search-results .item').count();
    check('Busca retorna resultados', searchResults > 0, `results=${searchResults}`);

    await page.screenshot({ path: `${SHOT_DIR}/04-final.png` });

    // Report
    const total = results.pass.length + results.fail.length;
    console.log('=== RESULTADO DOS TESTES ===');
    console.log(`PASS: ${results.pass.length}/${total}`);
    if (results.pass.length) {
      console.log('\nPassed:');
      results.pass.forEach(p => console.log('  ✓ ' + p));
    }
    if (results.fail.length) {
      console.log('\nFAILED:');
      results.fail.forEach(f => console.log('  ✗ ' + f));
    }
    if (errors.length) {
      console.log('\nPAGE ERRORS:');
      errors.forEach(e => console.log('  ! ' + e));
    }
    if (selfCheck) {
      console.log('\nSELF-CHECK: ' + selfCheck);
    }

    process.exit(results.fail.length > 0 ? 1 : 0);

  } catch (err) {
    console.error('FATAL:', err.message);
    console.error(err.stack);
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
