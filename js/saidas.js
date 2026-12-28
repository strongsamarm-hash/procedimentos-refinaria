// Arquivos gerados: planilha, CSV, PDF, pôster, calendário e backup.
'use strict';
const _js = {};
const carregarJS = src => _js[src] ??= new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete _js[src]; erro(new Error('Não foi possível carregar um componente do app. Abra o app uma vez com internet e tente de novo.')); }; document.head.append(s); });
const carimbo = () => hojeReal().replace(/-/g,'');

async function salvar(blob, nome){
  if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) throw new Error('Esta visualização não permite baixar arquivos.'); await d.save({filename:nome, data:blob}); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

const COLUNAS = [['Código',x=>x.r.Name],['Versão',x=>x.r['Versão']],['Título',x=>x.r['Título']],['Processo',x=>x.r.Processo],['Natureza',x=>x.r.Natureza],['Approval Status',x=>x.r['Approval Status']],['Aprovação',x=>x.r['Aprovação']],['Validade',x=>x.r.Validade],['Vencimento',x=>x.r.Vencimento],['Autor',x=>x.r.Autor],['Aprovador',x=>x.r.Aprovador],['Situação',x=>SIT[x.st].nome],['Dias para vencer',x=>x.n ?? ''],['Andamento',x=>ETAPAS[x.a.et||'']],['Data-alvo',x=>x.a.alvo||''],['Observação',x=>x.a.nota||'']];
const EH_DATA = ['Aprovação','Vencimento','Data-alvo'];

async function gerarXLSX(lista, nome, extra){
  await carregarJS('vendor/xlsx.full.min.js');
  const wb = XLSX.utils.book_new();
  const aba = (cab, linhas, titulo, larg) => {
    const ws = XLSX.utils.aoa_to_sheet([cab, ...linhas]);
    cab.forEach((h,c) => { if (EH_DATA.includes(h)) linhas.forEach((_,i) => { const cel = ws[XLSX.utils.encode_cell({r:i+1,c})]; const d = cel && dia(cel.v); if (d != null) { cel.t = 'n'; cel.v = d+25569; cel.z = 'dd/mm/yyyy'; delete cel.w; } }); });
    ws['!cols'] = larg.map(w => ({wch:w})); ws['!autofilter'] = {ref:XLSX.utils.encode_range({s:{r:0,c:0},e:{r:linhas.length,c:cab.length-1}})};
    XLSX.utils.book_append_sheet(wb, ws, titulo);
  };
  if (extra) aba(extra.cab, extra.linhas, extra.titulo, extra.larg);
  aba(COLUNAS.map(c => c[0]), lista.map(x => COLUNAS.map(c => c[1] === COLUNAS[7][1] ? +c[1](x) || c[1](x) : c[1](x))), 'Procedimentos', [15,8,60,20,14,14,12,9,12,26,28,12,10,14,12,40]);
  await salvar(new Blob([XLSX.write(wb,{type:'array',bookType:'xlsx'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), nome);
}
async function gerarCSV(lista, nome){
  const cel = v => { v = String(v ?? ''); if (/^[=+@]|^-(?!\d)/.test(v)) v = "'"+v; return `"${v.replace(/"/g,'""')}"`; };
  await salvar(new Blob(['\ufeff' + [COLUNAS.map(c => cel(c[0])), ...lista.map(x => COLUNAS.map(c => cel(c[1](x))))].map(l => l.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}), nome);
}
async function gerarBackup(){ await salvar(new Blob([JSON.stringify({app:'procedimentos-refinaria', ...E},null,1)],{type:'application/json'}), `backup-procedimentos-${carimbo()}.json`); }

async function gerarICS(lista, nome){
  const t = s => String(s).replace(/([\\;,])/g,'\\$1').replace(/\n/g,'\\n'), d = iso => iso.replace(/-/g,'');
  const dobra = l => { const enc = new TextEncoder(); let o = '', n = 0; for (const c of l) { const b = enc.encode(c).length; if (n+b > 73) { o += '\r\n '; n = 1; } o += c; n += b; } return o; };
  const agora = new Date().toISOString().replace(/[-:]|\.\d+/g,'');
  const ev = lista.filter(x => x.n !== null).flatMap(x => { const alvo = dia(x.a.alvo) !== null ? x.a.alvo : x.r.Vencimento; return ['BEGIN:VEVENT',`UID:${encodeURIComponent(x.id)}@procedimentos-refinaria`,`DTSTAMP:${agora}`,`DTSTART;VALUE=DATE:${d(alvo)}`,`DTEND;VALUE=DATE:${d(isoDe(dia(alvo)+1))}`,
    `SUMMARY:${t(`${alvo !== x.r.Vencimento ? 'Meta de revisão' : 'Vence'}: ${x.cod} ${x.r['Título']}`)}`,`DESCRIPTION:${t(`Vencimento: ${fmt(x.r.Vencimento)}\nAutor: ${pessoa(x.r.Autor)}\nAprovador: ${pessoa(x.r.Aprovador)}\nProcesso: ${x.r.Processo}`)}`,
    'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${t('Procedimento próximo do vencimento')}`,'TRIGGER:-P30D','END:VALARM','END:VEVENT']; });
  await salvar(new Blob([['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Procedimentos da Refinaria//PT-BR','CALSCALE:GREGORIAN',...ev,'END:VCALENDAR'].map(dobra).join('\r\n')+'\r\n'],{type:'text/calendar'}), nome);
}

function mensagem(nomeBruto, papel, lista){
  const nome = pessoa(nomeBruto).split(' ')[0], l = lista.slice().sort(porPrazo), v = l.filter(x => x.n < 0), a = l.filter(x => x.n >= 0);
  const item = x => `• ${x.cod} – ${x.r['Título'].trim()} (${fmt(x.r.Vencimento)}, ${prazo(x.n)})`;
  const de = E.prefs.eu ? `\n\nObrigado,\n${pessoa(E.prefs.eu)}` : '\n\nObrigado!';
  return `Olá, ${nome}. Tudo bem?\n\nEstou organizando as revisões de procedimentos e ${l.length === 1 ? 'há um documento' : `há ${l.length} documentos`} em que você consta como ${papel.toLowerCase()} e que ${l.length === 1 ? 'precisa' : 'precisam'} de atenção.`
    + (v.length ? `\n\nJá vencido${v.length>1?'s':''}:\n${v.map(item).join('\n')}` : '') + (a.length ? `\n\nA vencer:\n${a.map(item).join('\n')}` : '')
    + `\n\nConsegue me dizer a previsão para concluir ${l.length === 1 ? 'a revisão' : 'cada revisão'}? Se algum já estiver em andamento ou não for mais seu, me avise para eu atualizar o controle.${de}`;
}

/* ---------- textos de síntese ---------- */
function manchete(l){
  const c = contar(l), lim = fmtLongo(isoDe(dia(hoje())+E.prefs.janela)).replace(/ de \d{4}$/,'');
  if (!l.length) return 'Nenhum procedimento na base.';
  const v = c.vencido ? `${qtd(c.vencido,'procedimento vencido','procedimentos vencidos')}` : 'Nenhum procedimento vencido';
  return c.avencer ? `${v} e ${c.avencer} a vencer até ${lim}` : `${v} e nada a vencer até ${lim}`;
}
const conformidade = l => { const c = contar(l), b = c.vencido+c.avencer+c.vigente; return b ? (c.avencer+c.vigente)/b*100 : 0; };
const pct = v => (v < 100 ? Math.min(99.9, v) : v).toLocaleString('pt-BR',{maximumFractionDigits:1}) + '%';
function pico(l){ const h = horizonte(l).filter(m => !m.antes && !m.depois && mesNum(m.k) >= mesNum(hoje())); if (!h.length) return null; const p = h.reduce((a,b) => b.itens.length > a.itens.length ? b : a); return {k:p.k, n:p.itens.length, media:h.reduce((s,m) => s+m.itens.length,0)/h.length}; }

/* ---------- pôster ---------- */
async function gerarPoster(){
  await document.fonts.load('800 60px Archivo');
  const L = 1080, A = 1350, M = 72, c = document.createElement('canvas'); c.width = L; c.height = A;
  const g = c.getContext('2d'), l = ativos(), n = contar(l), campo = getComputedStyle(document.documentElement).getPropertyValue('--campo').trim();
  const f = (peso, t, larg='normal') => { g.font = `${peso} ${t}px Archivo, Arial, sans-serif`; g.fontStretch = larg; };
  const quebra = (txt, x, y, max, alt, linhas=9) => { const ps = txt.split(' '); let lin = '', q = 0; ps.forEach((p,i) => { const t = lin ? lin+' '+p : p; if (g.measureText(t).width > max && lin) { q++; if (q < linhas) { g.fillText(lin,x,y); y += alt; lin = p; } } else if (q < linhas) lin = t; }); g.fillText(lin,x,y); return y+alt; };
  const COR = {vencido:'#ff7468', avencer:'#ffc53d', vigente:'rgba(255,255,255,.42)', rejeitado:'rgba(255,255,255,.2)', semdata:'rgba(255,255,255,.2)'};
  g.fillStyle = campo; g.fillRect(0,0,L,A); g.fillStyle = '#fff'; f(600,28); g.fillText('Procedimentos da Refinaria',M,104);
  g.fillStyle = 'rgba(255,255,255,.75)'; f(400,28); g.textAlign = 'right'; g.fillText(fmtLongo(hoje()),L-M,104); g.textAlign = 'left';
  g.fillStyle = '#fff'; f(750,66,'expanded'); let y = quebra(manchete(l),M,212,L-2*M,76,4) + 22;
  // linha do tempo
  const h = horizonte(l), W = L-2*M, passo = W/Math.max(1,h.length), max = Math.max(1,...h.map(m => m.itens.length)), topo = y, base = 800, cel = Math.min(passo, (base-topo)/max), folga = cel > 5 ? 2 : .6;
  h.forEach((m,i) => { const x = M+i*passo; m.itens.forEach((it,j) => { g.fillStyle = COR[it.st]; g.fillRect(x, base-(j+1)*cel, passo-2, cel-folga); }); });
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(M,base+4,W,2); f(500,24); g.fillStyle = 'rgba(255,255,255,.8)';
  let ult = -999; h.forEach((m,i) => { const x = M+i*passo; if ((i === 0 || m.k.endsWith('-01')) && x-ult > 80 && !(i === 0 && h.slice(0,Math.ceil(80/passo)).some((q,j) => j && q.k.endsWith('-01')))) { g.fillText(m.k.slice(0,4),x,base+36); ult = x; } });
  // números
  y = 930; const col = W/4;
  [['Vencidos',n.vencido,'#ff7468'],['A vencer',n.avencer,'#ffc53d'],['Vigentes',n.vigente,'#fff'],['Dentro do prazo',pct(conformidade(l)),'#fff']].forEach((k,i) => { const x = M+i*col; g.fillStyle = k[2]; f(750, i === 3 ? 56 : 76); g.fillText(String(k[1]),x,y); g.fillStyle = 'rgba(255,255,255,.8)'; f(500,25); g.fillText(k[0],x,y+40); });
  // prioridades
  y = 1052; g.fillStyle = '#fff'; f(700,30); const pr = l.filter(x => x.st === 'vencido' || x.st === 'avencer').sort(porPrazo).slice(0,4);
  g.fillText(pr.length ? 'Resolver primeiro' : 'Sem pendências no período',M,y); y += 14;
  const corta = (t,w) => { if (g.measureText(t).width <= w) return t; while (g.measureText(t+'…').width > w) t = t.slice(0,-1); return t.trimEnd()+'…'; };
  pr.forEach(x => { y += 41; g.fillStyle = COR[x.st]; g.fillRect(M,y-19,8,22); g.fillStyle = '#fff'; f(500,25); g.fillText(corta(x.r['Título'].trim(),620),M+24,y); g.fillStyle = 'rgba(255,255,255,.8)'; g.textAlign = 'right'; f(400,24); g.fillText(prazo(x.n),L-M,y); g.textAlign = 'left'; });
  g.fillStyle = 'rgba(255,255,255,.7)'; f(400,22); g.fillText(`${qtd(n.total,'procedimento','procedimentos')} na base. Uso interno.`,M,1300);
  return new Promise(ok => c.toBlob(ok,'image/png'));
}

/* ---------- PDF ---------- */
async function gerarPDF(completo, lista, titulo){
  await carregarJS('vendor/jspdf.umd.min.js'); await carregarJS('vendor/jspdf.plugin.autotable.min.js');
  const doc = new jspdf.jsPDF({unit:'mm', format:'a4'}), auto = o => { (doc.autoTable ? doc.autoTable.bind(doc) : o => (window.jspdf_autotable || jspdf.autoTable).default?.(doc,o))(o); return doc.lastAutoTable.finalY; };
  const l = lista || ativos(), c = contar(l), M = 15, W = 180, cx = document.createElement('canvas').getContext('2d');
  const rgb = v => { cx.fillStyle = v; const h = cx.fillStyle; return [1,3,5].map(i => parseInt(h.slice(i,i+2),16)); };
  let campo = rgb(getComputedStyle(document.documentElement).getPropertyValue('--campo').trim()); if (campo.every(v => v < 12)) campo = [20,30,34];
  const COR = {vencido:[198,47,47], avencer:[227,154,0], vigente:[125,160,155], rejeitado:[170,170,170], semdata:[170,170,170]}, limpa = s => corrigirTexto(s || '').replace(/[^\x20-\x7e\xa0-\xff–—‘’“”•…]/g,'');
  doc.setFillColor(...campo).rect(0,0,210,58,'F'); doc.setTextColor(255); doc.setFont('helvetica','normal').setFontSize(10.5).text('Procedimentos da Refinaria',M,16).text(fmtLongo(hoje()),210-M,16,{align:'right'});
  doc.setFont('helvetica','bold').setFontSize(20).text(doc.splitTextToSize(limpa(titulo || manchete(l)),W).slice(0,3),M,28);
  let y = 72; [['Vencidos',c.vencido],['A vencer em '+E.prefs.janela+' dias',c.avencer],['Vigentes',c.vigente],['Dentro do prazo',pct(conformidade(l))]].forEach((k,i) => { const x = M+i*45; doc.setTextColor(...(i === 0 ? COR.vencido : i === 1 ? [150,95,0] : [25,35,35])); doc.setFont('helvetica','bold').setFontSize(22).text(String(k[1]),x,y); doc.setTextColor(80).setFont('helvetica','normal').setFontSize(9.5).text(k[0],x,y+6); });
  const secao = (t, y) => { if (y > 258) { doc.addPage(); y = 20; } doc.setTextColor(25,35,35).setFont('helvetica','bold').setFontSize(13).text(t,M,y); return y+4; };
  y = secao('Vencimentos por mês',92) + 2; const h = horizonte(l), max = Math.max(1,...h.map(m => m.itens.length)), p = W/Math.max(1,h.length), alt = 38;
  h.forEach((m,i) => { let b = y+alt; const g = contar(m.itens); ['vencido','avencer','vigente','rejeitado'].forEach(s => { if (g[s]) { const a = g[s]/max*alt; doc.setFillColor(...COR[s]).rect(M+i*p,b-a,p-.7,a-.25,'F'); b -= a; } }); });
  doc.setDrawColor(150).setLineWidth(.2).line(M,y+alt+.6,M+W,y+alt+.6).setTextColor(80).setFont('helvetica','normal').setFontSize(8.5);
  h.forEach((m,i) => { if (m.k.endsWith('-01') || (i === 0 && !['11','12'].includes(m.k.slice(5)) && +m.k.slice(5) < 8)) doc.text(m.k.slice(0,4),M+i*p,y+alt+4.6); }); 
  const k = pico(l); if (k) doc.setFontSize(9.5).text(`Maior concentração: ${mesNome(k.k)}, com ${qtd(k.n,'documento','documentos')}. Média de ${k.media.toLocaleString('pt-BR',{maximumFractionDigits:1})} por mês.`,M,y+alt+11);
  y += alt+21; const est = {margin:{left:M,right:M,bottom:16}, styles:{font:'helvetica',fontSize:8.5,cellPadding:1.7,textColor:[30,40,40],lineColor:[215,222,221],lineWidth:{bottom:.15}}, headStyles:{fillColor:campo,textColor:255,fontStyle:'bold'}, theme:'plain'};
  const pinta = i => ({didParseCell:d => { if (d.section === 'body' && d.column.index === i) { const s = d.cell.raw; if (/^vencido/i.test(s)) { d.cell.styles.textColor = COR.vencido; d.cell.styles.fontStyle = 'bold'; } else if (/^vence (em|hoje)/i.test(s) || s === 'A vencer') d.cell.styles.textColor = [150,95,0]; } }});
  const pend = l.filter(x => x.st === 'vencido' || x.st === 'avencer').sort(porPrazo);
  if (pend.length) y = auto({...est, ...pinta(4), startY:secao(`Pendências (${pend.length})`,y), head:[['Código','Procedimento','Autor','Vencimento','Prazo']], body:pend.map(x => [x.cod,limpa(x.r['Título']),pessoa(x.r.Autor),fmt(x.r.Vencimento),x.n < 90 ? prazo(x.n) : `vence em ${x.n} dias`]), columnStyles:{0:{cellWidth:17},2:{cellWidth:38},3:{cellWidth:20},4:{cellWidth:35}}})+12;
  if (!lista) {
    const res = (f) => [...agrupar(l,f)].map(([k,v]) => { const q = contar(v); return [k,q.total,q.vencido,q.avencer,q.vigente]; });
    y = auto({...est, startY:secao('Por processo',y), head:[['Processo','Total','Vencidos','A vencer','Vigentes']], body:res(x => processo(x.r.Processo)).sort((a,b) => b[1]-a[1])})+12;
    y = auto({...est, startY:secao('Autores com mais pendências',y), head:[['Autor','Total','Vencidos','A vencer','Vigentes']], body:res(x => pessoa(x.r.Autor)).filter(r => r[2]+r[3]).sort((a,b) => b[2]+b[3]-a[2]-a[3] || b[2]-a[2]).slice(0,10)})+12;
  }
  if (completo) { doc.addPage(); auto({...est, ...pinta(5), startY:secao(`Relação completa (${l.length})`,20), styles:{...est.styles,fontSize:7.5,cellPadding:1.3}, head:[['Código','Versão','Procedimento','Autor','Vencimento','Situação']], body:l.slice().sort(porPrazo).map(x => [x.cod,x.r['Versão'],limpa(x.r['Título']),pessoa(x.r.Autor),fmt(x.r.Vencimento),SIT[x.st].nome]), columnStyles:{0:{cellWidth:16},1:{cellWidth:13},3:{cellWidth:36},4:{cellWidth:19},5:{cellWidth:17}}}); }
  const t = doc.getNumberOfPages(); for (let i = 1; i <= t; i++) { doc.setPage(i).setTextColor(110).setFont('helvetica','normal').setFontSize(8).text(`Uso interno. Base: ${limpa(E.meta.nome)}`,M,290).text(`Página ${i} de ${t}`,210-M,290,{align:'right'}); }
  await salvar(doc.output('blob'), `${titulo ? 'procedimentos-selecao' : completo ? 'relatorio-completo-procedimentos' : 'relatorio-executivo-procedimentos'}-${carimbo()}.pdf`);
}
