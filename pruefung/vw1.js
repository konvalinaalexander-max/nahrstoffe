/* Blattsaft & Giesswasser: einzelne Proben aus der Grafik nehmen – im
   Bericht oben, je Probe, gilt für alle, die Werte bleiben. */
const A=require('./harness.js');
let fehler=0;
const ok=(b,t)=>{if(!b)fehler++;console.log((b?'  ✓ ':'  ✗ FEHLER ')+t)};
const $=id=>document.getElementById(id);
const toasts=[];global.document.createElement=t=>{const e={className:'',textContent:'',remove(){},classList:{add(){},remove(){}}};toasts.push(e);return e};
const letzterToast=()=>(toasts[toasts.length-1]||{}).textContent||'';
const daten=()=>{const d=A.leer();d.analysen=[
  {id:'b1',typ:'blattsaft',labor:'NovaCropControl',datum:'2026-08-18',satz:'28-478',blattalter:'jung',werte:{K:{wert:1040}},optima:{K:[3975,4800]}},
  {id:'b2',typ:'blattsaft',labor:'NovaCropControl',datum:'2026-08-18',satz:'28-478',blattalter:'alt',werte:{K:{wert:1418}},optima:{K:[3975,4800]}},
  {id:'b3',typ:'blattsaft',labor:'NovaCropControl',datum:'2026-09-01',satz:'28-478',blattalter:'jung',werte:{K:{wert:3100}},optima:{K:[3975,4800]}},
  {id:'g1',typ:'giesswasser',labor:'NovaCropControl',datum:'2026-09-01',stelle:'Reservoir vorne',werte:{gw_K:{wert:0.7}},optima:{}},
  {id:'g2',typ:'giesswasser',labor:'NovaCropControl',datum:'2026-09-08',stelle:'Reservoir vorne',werte:{gw_K:{wert:0.9}},optima:{}}];return d};
const punkte=()=>A.getZeit().ZEIT.treffer.flat().length;
const zeichne=()=>{A.setTab('kombi');A.setKombi({blatt:['K'],wasser:['gw_K']});const h=A.vKombi();A.nachRenderRun();return h};

console.log('════ Im Bericht: oben je Probe ein Häkchen ════');
{
  A.setDb(daten());zeichne();
  const vorher=punkte();
  A.detail('b1');
  const h=$('dlgBody').innerHTML;
  ok((h.match(/data-aend="verlaufAn"/g)||[]).length===2&&/junges Blatt/.test(h)&&/altes Blatt/.test(h),'Blattsaft mit jung und alt: zwei Häkchen, beide gesetzt');
  ok(h.indexOf('verlaufWahl')<h.indexOf('<table'),'… ganz oben im Bericht');
  A.detail('g1');
  ok((($('dlgBody').innerHTML).match(/data-aend="verlaufAn"/g)||[]).length===1&&/In der Grafik zeigen/.test($('dlgBody').innerHTML),'Giesswasser: ein Häkchen «In der Grafik zeigen»');
  A.AKTION.verlaufAn({id:'b2'},{target:{checked:false}});
  ok(A.getDb().analysen.find(a=>a.id==='b2').verlaufAus===true,'Altes Blatt abgehakt: gespeichert an der Probe (gilt für alle)');
  ok(A.getDb().analysen.length===5&&A.getDb().analysen.find(a=>a.id==='b2').werte.K.wert===1418,'… die Werte bleiben im Bestand');
  zeichne();
  ok(punkte()===vorher-1,'In der Grafik ein Punkt weniger ('+vorher+' → '+punkte()+')');
  ok(/1 Probe ausgeblendet ›/.test($('cKb').innerHTML),'Im Kopf des Blattsafts: «1 Probe ausgeblendet ›»');
  A.detail('b1');
  ok(/class="verlaufHaken aus"/.test($('dlgBody').innerHTML)&&/Im Verlauf zeigen/.test($('dlgBody').innerHTML),'Der Bericht zeigt das alte Blatt als aus; jung steht noch im Verlauf');
  A.AKTION.verlaufAn({id:'b1'},{target:{checked:false}});A.detail('b1');
  ok(!/data-tun="imVerlauf"/.test($('dlgBody').innerHTML),'Beide aus: kein «Im Verlauf zeigen» mehr');
  ok(/nicht in der Grafik/.test(A.vAnalysen()),'In den Analysen steht «nicht in der Grafik»');
  A.AKTION.verlaufAn({id:'g2'},{target:{checked:false}});zeichne();
  ok(/1 Probe ausgeblendet ›/.test($('cKb').innerHTML.split('Giesswasser')[1]||''),'Giesswasser: eigener Hinweis im Kopf');
  A.AKTION.verlaufAusListe({});
  const l=$('dlgBody').innerHTML;
  ok((l.match(/data-tun="verlaufZurueck"/g)||[]).length===2&&/28-478/.test(l)&&/Reservoir vorne/.test(l),'«ausgeblendet ›»: Liste der Berichte mit «wieder zeigen»');
  A.AKTION.verlaufZurueck({id:'b1'});
  ok(!A.getDb().analysen.some(a=>a.typ==='blattsaft'&&a.verlaufAus),'«wieder zeigen» holt den ganzen Bericht zurück');
  zeichne();
  ok(!/ausgeblendet ›/.test($('cKb').innerHTML.split('Giesswasser')[0])&&/1 Probe ausgeblendet ›/.test($('cKb').innerHTML),'Blattsaft wieder ohne Hinweis, Giesswasser behält seinen');
  const m=A.migriere(JSON.parse(JSON.stringify(A.getDb())));
  ok(m.db.analysen.find(a=>a.id==='g2').verlaufAus===true,'Gesichert und geladen: bleibt ausgeblendet');
  A.AKTION.verlaufAn({id:'g2'},{target:{checked:true}});
  ok(!('verlaufAus' in A.getDb().analysen.find(a=>a.id==='g2')),'Wieder angehakt: das Feld ist weg');
}

console.log('\n════ Alles ausgeblendet ════');
{
  const d=daten();d.analysen.forEach(a=>a.verlaufAus=true);A.setDb(d);
  const h=zeichne();
  ok(/Alle Analysen sind aus der Grafik genommen/.test(h)&&/data-tun="verlaufAusListe"/.test(h),'Leerer Verlauf sagt, warum, und führt zur Liste');
  d.analysen.find(a=>a.id==='g1').verlaufAus=false;delete d.analysen.find(a=>a.id==='g1').verlaufAus;
  zeichne();
  ok(/3 Proben aus der Grafik genommen/.test($('cKb').innerHTML),'Nur Wasser übrig: der Blattsaft sagt «3 Proben aus der Grafik genommen»');
}

console.log('\n════ Vergleichsproben ════');
{
  const d=A.leer();d.analysen=JSON.parse(JSON.stringify(A.VG_VORLAGE.proben));A.setDb(d);
  A.detail('lh26-202604171288');
  ok(!/data-aend="verlaufAn"/.test($('dlgBody').innerHTML)&&/gehört zum Vergleich/.test($('dlgBody').innerHTML),'Probe aus dem Mail: kein Häkchen, sondern der Hinweis auf den Vergleich');
}

console.log('\n════ Ergebnis ════');
console.log(fehler?`  ${fehler} FEHLER`:'  ✓ Alle Prüfungen bestanden.');
process.exit(fehler?1:0);
