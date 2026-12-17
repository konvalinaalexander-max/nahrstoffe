/* Blattsaft & Giesswasser in Chromium: Punkt anklicken → Bericht → oben das
   Häkchen weg → der Punkt ist aus der Grafik → «ausgeblendet ›» → wieder
   zeigen. Aufruf: CHROME=… NODE_PATH=… node pruefung/verlaufwahl.js        */
const {chromium}=require('playwright');
const path=require('path').resolve(__dirname,'..','basilikum.html');
const daten=__dirname+'/testdaten.json';
let fehler=0;
const ok=(b,t)=>{if(!b)fehler++;console.log((b?'  ✓ ':'  ✗ FEHLER ')+t)};

(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:{});
  const stoerung=[];
  for(const [w,h,touch] of [[1280,1000,false],[390,844,true]]){
    console.log(`── ${w} px ──`);
    const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
    const p=await ctx.newPage();
    p.on('pageerror',e=>stoerung.push('pageerror: '+e.message));
    p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR_/.test(m.text()))stoerung.push('console: '+m.text())});
    await p.goto('file://'+path);await p.waitForTimeout(900);
    await p.setInputFiles('#fileJson',daten);await p.waitForTimeout(800);
    if(await p.$eval('#dlg',d=>d.open))await p.click('#dlgFoot button.primary');
    await p.evaluate(()=>{tab='kombi';render()});await p.waitForTimeout(400);
    const anzahl=()=>p.evaluate(()=>ZEIT.treffer.flat().length);
    const vorher=await anzahl();
    /* den ersten Blattsaft-Punkt anklicken (am Handy: erst zeigen, dann öffnen) */
    const pt=await p.evaluate(()=>{const e=ZEIT.treffer[0][0],s=document.querySelector('#cKb svg.spur[data-spur="0"]');
      s.scrollIntoView({block:'center'});const r=s.getBoundingClientRect(),k=r.width/ZEIT.W;return {x:r.left+e.cx*k,y:r.top+e.cy*k}});
    await p.waitForTimeout(200);
    if(touch){await p.touchscreen.tap(pt.x,pt.y);await p.waitForTimeout(300);await p.touchscreen.tap(pt.x,pt.y)}else await p.mouse.click(pt.x,pt.y);
    await p.waitForTimeout(400);
    ok(await p.$eval('#dlg',d=>d.open)&&!!(await p.$('#dlgBody .verlaufWahl input[data-aend="verlaufAn"]')),'Punkt angeklickt: der Bericht hat oben das Häkchen «In der Grafik zeigen»');
    const haken=await p.$$('#dlgBody input[data-aend="verlaufAn"]');
    ok(haken.length>=1&&(await Promise.all(haken.map(x=>x.isChecked()))).every(Boolean),'Alle Proben des Berichts sind angehakt ('+haken.length+')');
    const id=await haken[0].getAttribute('data-id');
    await haken[0].click();await p.waitForTimeout(400);
    ok(await p.$eval('#dlg',d=>d.open)&&!(await p.$eval(`#dlgBody input[data-id="${id}"]`,e=>e.checked)),'Abgehakt: der Bericht bleibt offen, das Häkchen ist weg');
    ok(await p.evaluate(i=>db.analysen.find(a=>a.id===i).verlaufAus===true,id),'… an der Probe gespeichert');
    await p.click('#dlgFoot button:text-is("Schliessen")');await p.waitForTimeout(300);
    ok(await anzahl()===vorher-1,'Die Grafik hat einen Punkt weniger ('+vorher+' → '+await anzahl()+')');
    const hin=await p.$('#cKb button[data-tun="verlaufAusListe"]');
    ok(!!hin&&/1 Probe ausgeblendet/.test(await hin.innerText()),'Im Kopf: «1 Probe ausgeblendet ›»');
    await hin.click();await p.waitForTimeout(300);
    ok(await p.$$eval('#dlgBody button[data-tun="verlaufZurueck"]',x=>x.length)===1,'Die Liste nennt den Bericht mit «wieder zeigen»');
    await p.click('#dlgBody button[data-tun="verlaufZurueck"]');await p.waitForTimeout(400);
    ok(!(await p.$eval('#dlg',d=>d.open))&&await anzahl()===vorher,'«wieder zeigen»: der Punkt ist zurück, die Liste zu');
    ok(!(await p.$('#cKb button[data-tun="verlaufAusListe"]')),'… und der Hinweis weg');
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'Kein waagrechtes Scrollen');
    await ctx.close();
  }
  console.log('\n── Ergebnis ──');
  if(stoerung.length){fehler+=stoerung.length;stoerung.forEach(x=>console.log('  ✗',x))}
  console.log(fehler?`  ${fehler} FEHLER`:'  ✓ Werte ein- und ausblenden tut, was es soll.');
  await b.close();process.exit(fehler?1:0);
})().catch(e=>{console.error('ABBRUCH',e);process.exit(1)});
