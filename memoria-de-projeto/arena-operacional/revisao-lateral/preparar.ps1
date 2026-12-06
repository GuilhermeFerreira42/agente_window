$prior = '../lateral-direita-1.135/'
$root = 'C:/Users/Usuario/Desktop/arena/arena-operacional/revisao-lateral'
$require = 'C:/Users/Usuario/Desktop/arena/agente_window/platform/package.json'
foreach ($name in 'validar-candidato','validar-explorer','validar-avancado','validar-diff-rascunho','capturar-oficial') {
  $code = (Get-Content -Raw -Encoding UTF8 -LiteralPath "$root/$prior/$name.mjs").Replace('C:/Users/Usuario/Desktop/agente_window/arena/agente_window/platform/package.json',$require).Replace("new URL('fixture/", "new URL('../lateral-direita-1.135/fixture/").Replace("getByText(/Repository Actions/)","getByRole('button',{name:'Repository Actions'})").Replace("name:'Refresh Repository'","name:'Refresh Source Control'").Replace("out('remote-fixture/","out('../lateral-direita-1.135/remote-fixture/")
  if ($name -eq 'validar-candidato') {
    $a = $code.IndexOf(' await sash.hover();')
    $b = $code.IndexOf(' await page.mouse.down();',$a)
    $code = $code.Substring(0,$a) + @'
 const b=await sash.boundingBox();
 const x=b.x+b.width-1;
 const y=b.y+b.height/2;
 expect(b.width).toBe((await left.boundingBox()).width);
 expect(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.getAttribute('data-testid'),[x,y])).toBe('side-bar-sash');
 expect(await sash.evaluate(e=>getComputedStyle(e,'::before').width)).toBe('4px');
 await page.mouse.move(x,y);
 
'@ + $code.Substring($b)
    $code=$code.Replace('b.x+b.width/2-76,b.y+b.height/2','x-76,y')
    $code=$code.Replace(" await search.fill('needle');",@'
 const details=side.getByRole('button',{name:'Toggle Search Details'});
 await expect(details).toHaveAttribute('aria-expanded','false');
 await details.click();
 await expect(side.getByRole('textbox',{name:'Search Include Patterns'})).toBeVisible();
 await details.click();
 await expect(side.getByRole('textbox',{name:'Search Include Patterns'})).toHaveCount(0);
 await search.fill('needle');
'@)
    $code=$code.Replace(" await metric('scm',side);",@'
 await metric('scm',side);
 const changes=scm.getByRole('treeitem',{name:'Changes',exact:true});
 await changes.click();
 await expect(changes).toHaveAttribute('aria-expanded','false');
 await expect(scm.getByRole('treeitem',{name:/example.txt/})).toHaveCount(0);
 await changes.press('ArrowRight');
 await expect(changes).toHaveAttribute('aria-expanded','true');
'@)
    $code=$code.Replace(" await side.getByRole('button',{name:'Repository Actions'}).click();",@'
 await expect(side.getByRole('region',{name:'Repository History'}).getByText('Commit from Agent Window').first()).toBeVisible();
 await side.getByRole('button',{name:'Repository Actions'}).click();
'@)
  }
  if ($name -eq 'validar-avancado') {
    $code=$code.Replace(" await side.getByRole('button',{name:'Refresh Source Control'}).click();"," await side.getByRole('button',{name:'Refresh Source Control'}).click();`n await side.getByRole('button',{name:'Repository Actions'}).click();")
    $code=$code.Replace(" await side.getByRole('button',{name:'Repository Actions'}).click();`n await side.getByRole('combobox',{name:'Remote'", " if (!(await side.getByRole('combobox',{name:'Remote',exact:true}).isVisible())) await side.getByRole('button',{name:'Repository Actions'}).click();`n await side.getByRole('combobox',{name:'Remote'")
  }
  [IO.File]::WriteAllText("$root/$name.mjs",$code)
}
