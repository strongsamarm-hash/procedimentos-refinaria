// Telas e interação.
'use strict';
const $ = (s, el=document) => el.querySelector(s), $$ = (s, el=document) => [...el.querySelectorAll(s)];
const conteudo = $('#conteudo'), folha = $('#folha');
const CAMINHO = {
  painel:'M4 20V10M10 20V4M16 20v-7M21 20H3', docs:'M14 3H6v18h12V7zM14 3v4h4M9 12h6M9 16h6', agenda:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', pessoas:'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.200M18.500 14.500c2 .8 3 2.700 3 5.500', dados:'M4 6c0-4 16-4 16 0v12c0 4-16 4-16 0zM4 6c0 4 16 4 16 0M4 12c0 4 16 4 16 0',
  busca:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', tema:'M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18', baixar:'M12 4v11M7 11l5 5 5-5M4 20h16', subir:'M12 16V5M7 9l5-5 5 5M4 20h16', instalar:'M7 3h10v18H7zM12 8v6M9.500 11.500 12 14l2.500-2.500', fechar:'M6 6l12 12M18 6 6 18', filtro:'M4 6h16M7 12h10M10 18h4', estrela:'M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z', msg:'M4 5h16v11H9l-5 4z', lapis:'M4 20l1-4L16 5l3 3L8 19z', arquivo:'M4 5h16v4H4zM6 9v11h12V9M10 13h4', certo:'M5 12.500l4.500 4.500L19 7.500', pdf:'M14 3H6v18h12V7zM14 3v4h4', planilha:'M4 5h16v14H4zM4 10h16M4 14.500h16M10 5v14', imagem:'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4', voltar:'M9 7l-5 5 5 5M4 12h16', copia:'M9 9h11v11H9zM5 15H4V4h11v1'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${CAMINHO[n]}"/></svg>`;
const TELAS = {painel:['Painel','painel'], documentos:['Documentos','docs'], agenda:['Agenda','agenda'], pessoas:['Pessoas','pessoas'], dados:['Dados','dados']};
const TEMAS = {auto:['Automático','#08393a','#fff','#152321'], alumina:['Alumina','#08393a','#f1f5f4','#0b655d'], bauxita:['Bauxita','#4b1911','#f8f3f1','#8c2f1e'], porto:['Porto','#0c2b5a','#f0f4fa','#1b55a6'], noite:['Turno da noite','#0a2f2e','#0c1615','#62cfbd'], grafite:['Grafite','#24324d','#141619','#93b9ff'], contraste:['Alto contraste','#000','#000','#ffe100']};
const FILTRO0 = () => ({q:'', st:'', processo:'', natureza:'', ano:'', mes:'', Autor:'', Aprovador:'', et:'', fav:false, arq:false, ids:null, rotulo:'', ordem:'prazo', desc:false});
let tela = 'painel', filtro = FILTRO0(), limite = 60, modoAgenda = 'meses', mesSel = null, capac = 0, papel = 'Autor', buscaPessoa = '', ordemPessoa = 'pendencias', eixoBarras = 'processo', colSel = null, convite = null, importacao = null;

/* ---------- avisos e folha ---------- */
function aviso(txt, acao, fn, tempo=6000){
  const d = document.createElement('div'); d.className = 'aviso'; d.innerHTML = `<span>${esc(txt)}</span>${acao ? `<button>${esc(acao)}</button>` : ''}`;
  if (acao) $('button',d).onclick = () => { d.remove(); fn(); };
  const caixa = folha.open ? folha : document.body; // dentro da folha aberta o aviso precisa estar na camada de cima
  const alvo = $('#avisos'); if (caixa !== alvo.parentNode) caixa.append(alvo);
  while (alvo.children.length > 1) alvo.firstChild.remove(); alvo.append(d); setTimeout(() => d.remove(), tempo);
}
const feito = (txt, ok=true) => ok ? aviso(txt,'Desfazer',() => { const t = voltar(); desenhar(); if (folha.open) folha.close(); if (t) aviso('Alteração desfeita.'); }) : aviso('A alteração vale só até fechar o app: o navegador não permitiu gravar. Exporte um backup em Dados.',null,null,9000);
const tentar = async fn => { try { await fn(); } catch(e) { if (e?.name !== 'AbortError' && !/declin|cancel|denied/i.test(e?.code+' '+e?.message)) aviso(e.message || 'Não foi possível gerar o arquivo.'); } };
function abrir(titulo, html, extra=''){
  const av = $('#avisos'); if (folha.contains(av)) document.body.append(av);
  folha.innerHTML = `<div class="fl-cab"><b>${esc(titulo)}</b>${extra}<button class="ico" data-a="fechar" aria-label="Fechar">${ic('fechar')}</button></div><div class="fl">${html}</div>`;
  if (!folha.open) folha.showModal(); folha.scrollTop = 0;
}
folha.addEventListener('close', () => { const av = $('#avisos'); if (av) document.body.append(av); });
folha.addEventListener('click', e => { if (e.target === folha) folha.close(); });

/* ---------- moldura ---------- */
function aplicarTema(){
  const t = E.prefs.tema, escuro = matchMedia('(prefers-color-scheme:dark)').matches;
  document.documentElement.dataset.tema = t === 'auto' ? (escuro ? 'noite' : 'alumina') : t;
  document.body.classList.toggle('compacta', E.prefs.compacta);
  $('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--campo').trim();
}
const instalado = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone;
function moldura(){
  const c = contar(ativos());
  $('#nav').innerHTML = Object.entries(TELAS).map(([k,[n,i]]) => `<a href="#${k}" ${k===tela?'aria-current="page"':''}>${ic(i)}${n}${k==='documentos'&&c.vencido?`<span class="n" aria-label="${c.vencido} vencidos">${c.vencido}</span>`:''}</a>`).join('');
  const naTela = !!window.claude?.use;
  $('#topoAcoes').innerHTML = `${!naTela && !instalado() && (convite || /iphone|ipad/i.test(navigator.userAgent)) ? `<button class="ico" data-a="instalar" aria-label="Instalar o app" title="Instalar o app">${ic('instalar')}<span>Instalar o app</span></button>` : ''}<button class="ico" data-a="exportar" aria-label="Gerar relatórios" title="Gerar relatórios">${ic('baixar')}<span>Relatórios</span></button><button class="ico" data-a="temas" aria-label="Aparência" title="Aparência">${ic('tema')}<span>Aparência</span></button>`;
  if (navigator.setAppBadge) { const n = ativos().filter(x => x.st !== 'rejeitado' && x.n !== null && x.n <= 30).length; (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); }
}
function desenhar(){
  moldura(); if (!E.base.length && tela !== 'dados') { conteudo.innerHTML = `<div class="miolo"><div class="vazio"><h1>Comece carregando a sua base</h1><p class="nota">Escolha a planilha de procedimentos (Excel ou CSV) ou um backup. Os dados ficam só neste aparelho.</p><button class="bt p" data-a="importar">${ic('subir')}Escolher arquivo</button></div></div>`; return; }
  ({painel:telaPainel, documentos:telaDocs, agenda:telaAgenda, pessoas:telaPessoas, dados:telaDados})[tela]();
}
function ir(t){ if (location.hash.slice(1) !== t) location.hash = t; else rota(); }
function rota(){ const t = location.hash.slice(1); const nova = TELAS[t] ? t : 'painel'; const mudou = nova !== tela; tela = nova; if (folha.open) folha.close(); desenhar(); if (mudou) { scrollTo(0,0); conteudo.focus({preventScroll:true}); } }
function filtrarE(f){ filtro = {...FILTRO0(), ...f}; limite = 60; ir('documentos'); }

/* ---------- peças ---------- */
const st = x => `<span class="st ${x.st}">${SIT[x.st].nome}</span>`;
const etapa = x => x.a.et ? ` <span class="et">${ETAPAS[x.a.et]}</span>` : '';
const linha = x => `<button class="ln" data-a="doc" data-id="${esc(x.id)}"><span class="cd">${esc(x.cod)} ${esc(x.r['Versão'])}</span>${st(x)}<span class="ti">${esc(x.r['Título'])}${etapa(x)}</span><span class="so">${esc(processo(x.r.Processo))}</span><span class="so">${esc(pessoa(x.r.Autor))}</span><span class="me">${esc(processo(x.r.Processo))}, ${esc(pessoa(x.r.Autor))}</span><span class="pz"><span>${fmt(x.r.Vencimento)}</span><span class="cd">${prazo(x.n)}</span></span></button>`;
const pilha = (l, max) => { const c = contar(l); return `<div class="pilha" style="width:${Math.max(3,l.length/max*100)}%">${Object.keys(SIT).filter(k => c[k]).map(k => `<i class="${k}" style="flex:${c[k]}" title="${SIT[k].plural}: ${c[k]}"></i>`).join('')}</div>`; };
const resumo = l => { const c = contar(l), p = []; if (c.vencido) p.push(qtd(c.vencido,'vencido','vencidos')); if (c.avencer) p.push(`${c.avencer} a vencer`); return p.join(', '); };
const legenda = '<div class="leg"><span class="vencido"><i></i>Vencido</span><span class="avencer"><i></i>A vencer</span><span class="vigente"><i></i>Vigente</span></div>';
const seg = (acao, at, ops) => `<div class="seg">${ops.map(([v,n]) => `<button data-a="${acao}" data-v="${v}" aria-pressed="${v===at}">${n}</button>`).join('')}</div>`;
const opcoes = (vals, at, vazio) => `<option value="">${vazio}</option>` + vals.map(v => { const [k,n] = Array.isArray(v) ? v : [v,v]; return `<option value="${esc(k)}" ${k===at?'selected':''}>${esc(n)}</option>`; }).join('');
const unicos = c => [...new Set(E.base.map(r => r[c]).filter(Boolean))].sort((a,b) => a.localeCompare(b,'pt-BR'));

/* ---------- painel ---------- */
function telaPainel(){
  const l = ativos(), c = contar(l), pend = l.filter(x => x.st === 'vencido' || x.st === 'avencer').sort(porPrazo), eu = E.prefs.eu, meus = eu ? l.filter(x => x.r.Autor === eu || x.r.Aprovador === eu) : [];
  const h = horizonte(l), max = Math.max(1,...h.map(m => m.itens.length)), alt = innerWidth < 700 ? 200 : 250, cel = Math.max(1.5, Math.min(12, alt/max)), g = cel > 4 ? 1.5 : .5;
  const grupos = [...agrupar(l, x => eixoBarras === 'processo' ? processo(x.r.Processo) : x.r.Natureza || 'Não informado')].sort((a,b) => b[1].length-a[1].length), gm = grupos[0]?.[1].length || 1;
  let ult = -99; const marcas = h.map((m,i) => { const ano = m.k.endsWith('-01'); if (!ano && i) return ''; const px = i/h.length*100; if (px-ult < 9 || (i === 0 && h.slice(1,Math.ceil(h.length*.1)+1).some(q => q.k.endsWith('-01')))) return ''; ult = px; return `<span style="left:${px}%">${m.k.slice(0,4)}</span>`; }).join('');
  conteudo.innerHTML = `<section class="heroi"><div><h1>${esc(manchete(l))}</h1><p class="sub">${pct(conformidade(l))} dos ${c.total} procedimentos estão dentro do prazo em ${fmtLongo(hoje())}${E.prefs.ref ? ' (data simulada)' : ''}.</p>
  <div class="torre" id="torre" tabindex="0" role="slider" aria-label="Vencimentos por mês" aria-valuemin="0" aria-valuemax="${h.length-1}" aria-valuenow="0" style="--alt:${alt}px;--h:${cel-g}px;--g:${g}px"><div class="cols">${h.map(m => `<div class="col">${m.itens.map(x => `<i class="${x.st}"></i>`).join('')}</div>`).join('')}</div><div class="eixo">${marcas}</div></div>
  <div class="leg" aria-hidden="true"><span style="--c:#ff7468"><i></i>Vencido</span><span style="--c:#ffc53d"><i></i>A vencer</span><span style="--c:#ffffff66"><i></i>Vigente</span><span>Cada bloco é um documento.</span></div>
  <div class="leitura" id="leitura" aria-live="polite"></div>
  <div class="kpis">${[['vencido','Vencidos',c.vencido],['avencer',`A vencer em ${E.prefs.janela} dias`,c.avencer],['vigente','Vigentes',c.vigente],['','Na base',c.total]].map(k => `<button data-a="kpi" data-v="${k[0]}"><b>${k[2]}</b><span>${k[1]}</span></button>`).join('')}</div></div></section>
  <div class="miolo duas"><div class="duas" style="grid-template-columns:minmax(0,1fr)">
  ${eu ? `<section class="bloco"><h2>Minha carteira</h2><p class="nota">${meus.length ? `${qtd(meus.length,'documento','documentos')} como autor ou aprovador. ${resumo(meus) ? maiuscula(resumo(meus))+'.' : 'Nenhuma pendência.'}` : 'Nenhum documento no seu nome.'}</p><button class="bt" data-a="pessoa" data-v="${esc(eu)}">Ver minha carteira</button></section>` : ''}
  <section><div class="cab" style="margin-bottom:10px"><h2>Resolver primeiro</h2>${pend.length > 8 ? `<button class="bt" data-a="pendencias">Ver as ${pend.length} pendências</button>` : ''}</div>
  ${pend.length ? `<div class="linhas">${pend.slice(0,8).map(linha).join('')}</div>` : '<div class="bloco vazio"><h3>Nada vencido nem a vencer</h3><p class="nota">Aumente o prazo de alerta em Dados para olhar mais longe.</p></div>'}</section></div>
  <div class="duas" style="grid-template-columns:minmax(0,1fr)"><section class="bloco"><div class="cab" style="margin-bottom:6px"><h2>Onde estão</h2>${seg('eixo',eixoBarras,[['processo','Processo'],['natureza','Natureza']])}</div>${legenda}
  <ul class="barras">${grupos.map(([k,v]) => `<li><button data-a="grupo" data-v="${esc(k)}"><span class="tx"><span class="nm">${esc(k)}</span><span>${v.length}${resumo(v) ? `, ${resumo(v)}` : ''}</span></span>${pilha(v,gm)}</button></li>`).join('')}</ul></section>
  <section class="bloco"><h2>Vale olhar</h2><ul class="alertas">${alertas(l).join('')}</ul></section></div></div>`;
  const ag = h.findIndex(m => m.atual), pi = h.reduce((a,m,i) => !m.antes && !m.depois && m.itens.length > h[a].itens.length ? i : a, 0);
  montarTorre(h, colSel !== null && colSel < h.length ? colSel : Math.max(0, pend.length ? ag : pi));
}
function alertas(l){
  const q = qualidade(), a = [], item = (t,d,acao,bt,v='') => a.push(`<li><div><b>${t}</b><span class="nota">${d}</span></div><button class="bt" data-a="${acao}" data-v="${esc(v)}">${bt}</button></li>`);
  if (q.subst.length) item(`${qtd(q.subst.length,'versão antiga ainda ativa','versões antigas ainda ativas')}`, q.subst.some(x => x.st === 'vencido') ? 'Já existe revisão mais nova do mesmo código, e isso infla os vencidos.' : 'Já existe revisão mais nova do mesmo código.', 'qualidade','Revisar');
  const p = pico(l); if (p && p.n > p.media*2) item(`${mesNome(p.k)} concentra ${p.n} revisões`, `A média é de ${p.media.toLocaleString('pt-BR',{maximumFractionDigits:0})} por mês. Dá para antecipar parte.`, 'nivelar','Nivelar');
  const g = [...agrupar(l.filter(x => x.r.Autor), x => x.r.Autor)].sort((a,b) => b[1].length-a[1].length)[0]; if (g && g[1].length > l.length*.08) item(`${esc(pessoa(g[0]))} tem ${g[1].length} documentos`, `São ${Math.round(g[1].length/l.length*100)}% da base em um só autor${resumo(g[1]) ? `, com ${resumo(g[1])}` : ''}.`, 'pessoa','Ver', g[0]);
  if (q.texto.length) item(qtd(q.texto.length,'título para corrigir','títulos para corrigir'), 'Símbolos trocados ou espaços duplos vindos do sistema de origem.', 'qualidade','Revisar');
  return a.length ? a : ['<li><span class="nota">Nada fora do padrão na base.</span></li>'];
}
function montarTorre(h, sel){
  const t = $('#torre'), cols = $$('.col',t); if (!cols.length) return;
  const escolher = (i, usuario) => { i = Math.max(0,Math.min(h.length-1,i)); cols.forEach((c,j) => c.classList.toggle('on',j===i)); sel = i; if (usuario) colSel = i; const m = h[i], nome = (m.antes ? 'Até ' : m.depois ? 'A partir de ' : '') + (m.antes||m.depois ? mesNome(m.k).toLowerCase() : mesNome(m.k)), r = resumo(m.itens);
    t.setAttribute('aria-valuenow',i); t.setAttribute('aria-valuetext',`${nome}: ${m.itens.length}`);
    $('#leitura').innerHTML = `<span><b>${nome}</b>${m.atual ? ' (mês atual)' : ''}: ${m.itens.length ? qtd(m.itens.length,'documento','documentos')+(r ? `, ${r}` : '') : 'nenhum vencimento'}</span>${m.itens.length ? `<button data-a="coluna">${m.itens.length > 1 ? `Ver os ${m.itens.length}` : 'Ver documento'}</button>` : ''}`; };
  const pos = e => { const b = t.getBoundingClientRect(); return Math.floor((e.clientX-b.left)/b.width*h.length); };
  t.addEventListener('pointerdown', e => escolher(pos(e),true)); t.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'mouse') { const i = pos(e); if (i !== sel) escolher(i,true); } });
  t.addEventListener('keydown', e => { const d = {ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key]; if (d) { e.preventDefault(); escolher(sel+d,true); } if (e.key === 'Enter') verColuna(); });
  telaPainel.ver = () => h[sel]; escolher(sel);
}
function verColuna(){ const m = telaPainel.ver(); if (m?.itens.length) filtrarE({ids:m.itens.map(x => x.id), rotulo:(m.antes?'Até ':m.depois?'Desde ':'')+mesNome(m.k)}); }

/* ---------- documentos ---------- */
function aplicarFiltro(){
  const f = filtro, ps = semAcento(f.q).split(/\s+/).filter(Boolean), ids = f.ids && new Set(f.ids);
  const r = X.filter(x => !!x.a.arq === f.arq && (!ids || ids.has(x.id)) && (!f.st || (f.st === 'pend' ? x.st === 'vencido' || x.st === 'avencer' : x.st === f.st)) && (!f.processo || processo(x.r.Processo) === f.processo) && (!f.natureza || x.r.Natureza === f.natureza)
    && (!f.ano || x.mk.slice(0,4) === f.ano) && (!f.mes || x.mk.slice(5) === f.mes) && (!f.Autor || x.r.Autor === f.Autor) && (!f.Aprovador || x.r.Aprovador === f.Aprovador) && (!f.et || (f.et === 'nao' ? !x.a.et : x.a.et === f.et)) && (!f.fav || x.a.fav) && ps.every(p => x.busca.includes(p)));
  const txt = k => (a,b) => k(a).localeCompare(k(b),'pt-BR') || porPrazo(a,b);
  const o = {prazo:porPrazo, codigo:txt(x => x.cod), titulo:txt(x => x.r['Título'].trim()), processo:txt(x => processo(x.r.Processo)), autor:txt(x => pessoa(x.r.Autor)), situacao:(a,b) => SIT[a.st].ordem-SIT[b.st].ordem || porPrazo(a,b)}[f.ordem];
  r.sort(o); return f.desc ? r.reverse() : r;
}
function telaDocs(){
  conteudo.innerHTML = `<div class="miolo"><div class="cab"><h1>Documentos</h1><div class="acoes"><button class="bt" data-a="exportarLista">${ic('baixar')}Exportar lista</button><button class="bt p" data-a="novo">Novo documento</button></div></div>
  <div class="fil"><div class="busca">${ic('busca')}<input class="campo" id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Código, título, pessoa, mês..." aria-label="Buscar documentos" value="${esc(filtro.q)}"></div><button class="bt" data-a="filtros" id="btFiltros"></button></div>
  <div class="chips" id="chips"></div><div id="lista"></div></div>`;
  listar();
}
const ROT = {processo:'Processo',natureza:'Natureza',ano:'Ano',mes:'Mês',Autor:'Autor',Aprovador:'Aprovador',et:'Andamento'};
function listar(){
  const r = aplicarFiltro(), f = filtro, base = X.filter(x => !!x.a.arq === f.arq), c = contar(base), ex = Object.keys(ROT).filter(k => f[k]);
  const nomeV = k => k === 'mes' ? maiuscula(MESES[+f.mes-1]) : k === 'et' ? (f.et === 'nao' ? 'A iniciar' : ETAPAS[f.et]) : k === 'Autor' || k === 'Aprovador' ? pessoa(f[k]) : f[k];
  $('#btFiltros').innerHTML = `${ic('filtro')}Filtros${ex.length ? ` (${ex.length})` : ''}`;
  $('#chips').innerHTML = `${f.rotulo ? `<button class="chip" aria-pressed="true" data-a="tira" data-v="ids">${esc(f.rotulo)}${ic('fechar')}</button>` : ''}${ex.map(k => `<button class="chip" aria-pressed="true" data-a="tira" data-v="${k}">${ROT[k]}: ${esc(nomeV(k))}${ic('fechar')}</button>`).join('')}`
    + [['','Todos',base.length],['pend','Pendências',c.vencido+c.avencer],['vencido','Vencidos',c.vencido],['avencer','A vencer',c.avencer],['vigente','Vigentes',c.vigente],['rejeitado','Rejeitados',c.rejeitado],['semdata','Sem data',c.semdata]].filter(k => k[2] || !k[0]).map(k => `<button class="chip" data-a="chip" data-v="${k[0]}" aria-pressed="${f.st===k[0]}">${k[1]} ${k[2]}</button>`).join('')
    + `<button class="chip" data-a="fav" aria-pressed="${f.fav}">${ic('estrela')}Favoritos</button>${X.some(x => x.a.arq) || f.arq ? `<button class="chip" data-a="arq" aria-pressed="${f.arq}">Arquivados</button>` : ''}`;
  const cab = [['codigo','Código'],['titulo','Procedimento'],['processo','Processo'],['autor','Autor'],['prazo','Vencimento'],['situacao','Situação']];
  $('#lista').innerHTML = `<p class="nota" role="status" style="margin-bottom:8px">${qtd(r.length,'documento','documentos')}${r.length < base.length ? ` de ${base.length}` : ''}</p>` + (r.length ? `<div class="linhas larga"><div class="cabl">${cab.map(([k,n]) => `<button data-a="ordem" data-v="${k}" ${f.ordem===k?`aria-sort="${f.desc?'descending':'ascending'}"`:''}>${n}${f.ordem===k ? (f.desc?' ↓':' ↑') : ''}</button>`).join('')}</div>${r.slice(0,limite).map(linha).join('')}${r.length > limite ? `<button class="mais" data-a="mais">Mostrar mais ${Math.min(100,r.length-limite)} de ${r.length-limite}</button>` : ''}</div>`
    : `<div class="bloco vazio"><h2>Nenhum documento encontrado</h2><p class="nota">Tente menos palavras ou limpe os filtros. A busca ignora acentos e aceita combinações como “termografia janeiro 2027”.</p><button class="bt" data-a="limpar">Limpar busca e filtros</button></div>`);
}
function folhaFiltros(){
  const f = filtro, anos = [...new Set(X.map(x => x.mk.slice(0,4)).filter(Boolean))].sort(), s = (k,ops,v) => `<label class="r">${ROT[k]}<select class="sel" data-f="${k}">${opcoes(ops,f[k],v)}</select></label>`;
  abrir('Filtros', `<div class="duo">${s('processo',[...new Set(X.map(x => processo(x.r.Processo)))].sort(),'Todos')}${s('natureza',unicos('Natureza'),'Todas')}${s('ano',anos,'Todos')}${s('mes',MESES.map((m,i) => [p2(i+1),maiuscula(m)]),'Todos')}</div>${s('Autor',unicos('Autor').map(v => [v,pessoa(v)]).sort((a,b) => a[1].localeCompare(b[1],'pt-BR')),'Todos')}${s('Aprovador',unicos('Aprovador').map(v => [v,pessoa(v)]).sort((a,b) => a[1].localeCompare(b[1],'pt-BR')),'Todos')}${s('et',[['nao','A iniciar'],['revisao','Em revisão'],['aprovacao','Em aprovação']],'Todos')}
  <label class="r">Ordenar por<select class="sel" data-f="ordem">${[['prazo','Vencimento'],['codigo','Código'],['titulo','Título'],['processo','Processo'],['autor','Autor'],['situacao','Situação']].map(([v,n]) => `<option value="${v}" ${f.ordem===v?'selected':''}>${n}</option>`).join('')}</select></label>
  <div class="acoes"><button class="bt p" data-a="fechar" id="verN">Ver ${qtd(aplicarFiltro().length,'documento','documentos')}</button><button class="bt" data-a="limpar">Limpar tudo</button></div>`);
}

/* ---------- ficha do documento ---------- */
function ficha(id){
  const x = achar(id); if (!x) return; const r = x.r, a = x.a, ap = dia(r['Aprovação']), v = dia(r.Vencimento), h = dia(hoje()), usada = ap !== null && v !== null && v > ap ? Math.max(0,Math.min(100,(h-ap)/(v-ap)*100)) : null;
  abrir(`${x.cod} ${r['Versão']}`, `<div><h2>${esc(r['Título'])}</h2><p style="margin-top:6px">${st(x)} <span class="nota">${x.n !== null && x.n < 0 ? prazo(x.n).replace("vencido ","") : prazo(x.n)}</span></p></div>
  ${x.a.arq ? `<div class="bloco"><b>Arquivado</b><p class="nota">Fora dos indicadores e da agenda.</p><button class="bt" data-a="arquivar" data-id="${esc(id)}">Restaurar documento</button></div>` : x.subst ? `<div class="bloco"><b>Existe uma revisão mais nova</b><p class="nota">${esc(x.subst.Name)} está na ${esc(x.subst['Versão'])} e vence em ${fmt(x.subst.Vencimento)}. Este registro (${esc(r.Name)}, ${esc(r['Versão'])}) parece ser a versão substituída.</p><button class="bt" data-a="arquivar" data-id="${esc(id)}">${ic('arquivo')}Arquivar esta versão</button></div>` : ''}
  ${usada !== null ? `<div class="${x.st}"><div class="vida"><i style="width:${usada}%"></i></div><div class="vida-l"><span>Aprovado em ${fmt(r['Aprovação'])}</span><span>Vence em ${fmt(r.Vencimento)}</span></div></div>` : ''}
  <div><h3 style="margin-bottom:8px">Andamento da revisão</h3>${seg('etapa',a.et||'',[['','A iniciar'],['revisao','Em revisão'],['aprovacao','Em aprovação']])}
  <div class="duo" style="margin-top:12px"><label class="r">Data-alvo<input class="campo" type="date" id="alvo" value="${esc(a.alvo||'')}"></label></div><label class="r" style="margin-top:12px">Observação<textarea class="campo" id="nota" placeholder="Pendência, combinado, quem está com o documento...">${esc(a.nota||'')}</textarea></label>
  <div class="acoes" style="margin-top:12px"><button class="bt" data-a="salvarAcomp">Salvar andamento</button><button class="bt p" data-a="renovar">${ic('certo')}Registrar revisão aprovada</button></div></div>
  <dl><div><dt>Autor</dt><dd>${esc(pessoa(r.Autor))}</dd></div><div><dt>Aprovador</dt><dd>${esc(pessoa(r.Aprovador))}</dd></div><div><dt>Processo</dt><dd>${esc(processo(r.Processo))}</dd></div><div><dt>Natureza</dt><dd>${esc(r.Natureza || 'Não informada')}</dd></div><div><dt>Validade</dt><dd>${r.Validade ? `${esc(r.Validade)} dias` : 'Não informada'}</dd></div><div><dt>Arquivo</dt><dd>${esc(r.Name)}</dd></div></dl>
  <div class="acoes"><button class="bt" data-a="cobrarDoc">${ic('msg')}Mensagem ao autor</button><button class="bt" data-a="icsDoc">${ic('agenda')}Pôr na agenda</button><button class="bt" data-a="editar">${ic('lapis')}Editar</button>${!a.arq && !x.subst ? `<button class="bt" data-a="arquivar" data-id="${esc(id)}">${ic('arquivo')}Arquivar</button>` : ''}</div>`,
  `<button class="ico" data-a="favoritar" aria-pressed="${!!a.fav}" aria-label="${a.fav ? 'Tirar dos favoritos' : 'Favoritar'}" style="${a.fav ? 'color:var(--realce)' : ''}">${ic('estrela').replace('<svg',a.fav ? '<svg style="fill:currentColor"' : '<svg')}</button>`);
  folha.dataset.id = id;
}
function formRenovar(){
  const x = achar(folha.dataset.id), r = x.r, m = /^(\D*)(\d+)$/.exec(r['Versão'] || 'R000'), prox = m ? m[1]+String(+m[2]+1).padStart(m[2].length,'0') : r['Versão'];
  abrir('Registrar revisão aprovada', `<div><h2>${esc(r['Título'])}</h2><p class="nota">Versão atual: ${esc(r['Versão'])}, vencimento em ${fmt(r.Vencimento)}.</p></div><form id="fRenovar" class="fl" style="padding:0"><div class="duo"><label class="r">Nova versão<input class="campo" name="versao" required value="${esc(prox)}"></label><label class="r">Aprovada em<input class="campo" type="date" name="data" required value="${hojeReal()}"></label><label class="r">Validade em dias<input class="campo" type="number" min="1" max="7300" name="val" required value="${esc(r.Validade || 1095)}"></label></div><p id="novoVenc"></p><div class="acoes"><button class="bt p">Registrar revisão</button><button type="button" class="bt" data-a="doc" data-id="${esc(x.id)}">Voltar</button></div></form>`);
  folha.dataset.id = x.id; const f = $('#fRenovar'), calc = () => { const d = dia(f.data.value); $('#novoVenc').innerHTML = d !== null && +f.val.value > 0 ? `Novo vencimento: <b>${fmt(isoDe(d + +f.val.value))}</b>` : ''; };
  f.addEventListener('input',calc); calc();
  f.addEventListener('submit', e => { e.preventDefault(); const ven = isoDe(dia(f.data.value) + +f.val.value); const ok = alterar(`${x.cod}: ${r['Versão']} substituída por ${f.versao.value}`, () => { const b = E.base.find(b => b.id === x.id); Object.assign(b,{'Versão':f.versao.value.trim(),'Aprovação':f.data.value,Validade:String(f.val.value),Vencimento:ven,'Approval Status':'Approved'}); marcar(x.id,{et:'',alvo:''}); }); desenhar(); ficha(x.id); feito('Revisão registrada.',ok); });
}
function formDoc(id){
  const x = id && achar(id), r = x ? x.r : {Name:'','Versão':'R000','Título':'',Processo:'',Natureza:'','Approval Status':'Approved','Aprovação':hojeReal(),Validade:'1095',Vencimento:'',Autor:'',Aprovador:''};
  const c = (n,rot,ex='') => `<label class="r">${rot}<input class="campo" name="${n}" value="${esc(r[n])}" ${ex}></label>`, dl = n => `<datalist id="dl${n}">${unicos(n).map(v => `<option value="${esc(v)}">`).join('')}</datalist>`;
  abrir(x ? 'Editar documento' : 'Novo documento', `<form id="fDoc" class="fl" style="padding:0">${c('Título','Título','required')}<div class="duo">${c('Name','Código','required')}${c('Versão','Versão','required')}${c('Processo','Processo','list="dlProcesso"')}${c('Natureza','Natureza','list="dlNatureza"')}${c('Aprovação','Aprovado em','type="date"')}${c('Validade','Validade em dias','type="number" min="1" max="7300"')}${c('Vencimento','Vencimento','type="date"')}<label class="r">Aprovação<select class="sel" name="Approval Status"><option value="Approved">Aprovado</option><option value="Rejected" ${/^rej/i.test(r['Approval Status'])?'selected':''}>Rejeitado</option></select></label></div>${c('Autor','Autor (Sobrenome, Nome)','list="dlAutor"')}${c('Aprovador','Aprovador (Sobrenome, Nome)','list="dlAprovador"')}${['Processo','Natureza','Autor','Aprovador'].map(dl).join('')}<p id="erro" class="st vencido" hidden style="white-space:normal"></p><div class="acoes"><button class="bt p">${x ? 'Salvar alterações' : 'Adicionar documento'}</button>${x ? '<button type="button" class="bt x" data-a="excluir">Excluir</button>' : ''}</div></form>`);
  folha.dataset.id = id || ''; const f = $('#fDoc');
  f.addEventListener('input', e => { if (['Aprovação','Validade'].includes(e.target.name)) { const d = dia(f['Aprovação'].value); if (d !== null && +f.Validade.value > 0) f.Vencimento.value = isoDe(d + +f.Validade.value); } });
  if (!x) f.Vencimento.value = isoDe(dia(hojeReal())+1095);
  f.addEventListener('submit', e => { e.preventDefault(); const n = Object.fromEntries(CAMPOS.map(k => [k,(f[k]?.value ?? r[k] ?? '').trim()]));
    if (E.base.some(b => b.id !== id && b.Name === n.Name)) { const er = $('#erro'); er.hidden = false; er.textContent = 'Já existe um documento com esse código. Use outro ou edite o existente.'; return; }
    const nid = n.Name; const ok = alterar(x ? `${codigo(n)}: cadastro editado` : `${codigo(n)}: documento adicionado`, () => { if (x) { const i = E.base.findIndex(b => b.id === id); E.base[i] = {...n,id:nid}; if (nid !== id && E.acomp[id]) { E.acomp[nid] = E.acomp[id]; delete E.acomp[id]; } } else E.base.push({...n,id:nid}); }); desenhar(); ficha(nid); feito(x ? 'Alterações salvas.' : 'Documento adicionado.',ok); });
}

/* ---------- agenda ---------- */
function telaAgenda(){
  conteudo.innerHTML = `<div class="miolo"><div class="cab"><h1>Agenda de revisões</h1>${seg('agenda',modoAgenda,[['meses','Meses'],['quadro','Andamento'],['nivel','Nivelar carga']])}</div><div id="ag"></div></div>`;
  ({meses:agMeses, quadro:agQuadro, nivel:agNivel})[modoAgenda]();
}
function agMeses(){
  const l = ativos().filter(x => x.mk), g = agrupar(l, x => x.mk), anos = [...new Set([...g.keys()].map(k => k.slice(0,4)))].sort(), ag = hoje().slice(0,7), max = Math.max(1,...[...g.values()].map(v => v.length)), corte = getComputedStyle(document.documentElement).colorScheme.includes('dark') ? 45 : 80;
  if (!mesSel) mesSel = g.has(ag) ? ag : [...g.keys()].sort().find(k => k > ag) || [...g.keys()].sort().pop();
  const v = (g.get(mesSel) || []).sort(porPrazo);
  $('#ag').innerHTML = `<section class="bloco"><p class="nota">Toque em um mês para ver os vencimentos. Quanto mais forte a cor, mais documentos; em vermelho, meses com vencidos.</p><div class="mapa"><span></span>${MESES.map(m => `<span title="${m}">${innerWidth < 620 ? m[0].toUpperCase() : maiuscula(m.slice(0,3))}</span>`).join('')}${anos.map(a => `<span class="an">${a}</span>${MESES.map((m,i) => { const k = `${a}-${p2(i+1)}`, q = g.get(k) || [], ve = q.some(x => x.st === 'vencido'); const f = 14+q.length/max*86; return `<button data-a="mes" data-v="${k}" class="${q.length ? ve ? 'v' : f > corte ? 'f' : '' : 'z'}" style="--q:${f}%" aria-pressed="${k===mesSel}" aria-label="${m} de ${a}: ${q.length}">${q.length || '·'}</button>`; }).join('')}`).join('')}</div></section>
  <div class="cab" style="margin:22px 0 10px"><div><h2>${mesSel ? mesNome(mesSel) : ''}</h2><p class="nota">${v.length ? `${qtd(v.length,'documento','documentos')}${resumo(v) ? `, ${resumo(v)}` : ''}` : 'Nenhum vencimento neste mês.'}</p></div>${v.length ? `<div class="acoes"><button class="bt" data-a="icsMes">${ic('agenda')}Pôr na agenda</button><button class="bt" data-a="pdfMes">${ic('pdf')}PDF do mês</button></div>` : ''}</div>${v.length ? `<div class="linhas larga">${v.map(linha).join('')}</div>` : ''}`;
}
function agQuadro(){
  const l = ativos(), g = {'':l.filter(x => !x.a.et && (x.st === 'vencido' || x.st === 'avencer')).sort(porPrazo), revisao:l.filter(x => x.a.et === 'revisao').sort(porPrazo), aprovacao:l.filter(x => x.a.et === 'aprovacao').sort(porPrazo)}, prox = {'':['revisao','Iniciar revisão'], revisao:['aprovacao','Enviar para aprovação']}, ant = {revisao:'', aprovacao:'revisao'};
  const cart = x => `<div class="cartao"><button data-a="doc" data-id="${esc(x.id)}"><span class="st ${x.st}">${prazo(x.n)}</span><p class="ti">${esc(x.r['Título'])}</p><p class="me">${esc(x.cod)}, ${esc(pessoa(x.r.Autor))}${x.a.alvo ? `<br>Meta: ${fmt(x.a.alvo)}${dia(x.a.alvo) < dia(hoje()) ? ' (atrasada)' : ''}` : ''}</p>${x.a.nota ? `<p class="me">${esc(x.a.nota)}</p>` : ''}</button><div class="pe">${prox[x.a.et||''] ? `<button class="bt" data-a="mover" data-id="${esc(x.id)}" data-v="${prox[x.a.et||''][0]}">${prox[x.a.et||''][1]}</button>` : `<button class="bt p" data-a="renovarDe" data-id="${esc(x.id)}">Registrar aprovação</button>`}${x.a.et ? `<button class="bt" data-a="mover" data-id="${esc(x.id)}" data-v="${ant[x.a.et]}">Voltar etapa</button>` : ''}</div></div>`;
  $('#ag').innerHTML = `<div class="quadro">${[['','A iniciar'],['revisao','Em revisão'],['aprovacao','Em aprovação']].map(([k,n]) => `<section class="rai"><h2>${n}<span>${g[k].length}</span></h2>${g[k].slice(0,agQuadro.n||8).map(cart).join('') || `<p class="nota">${k ? 'Nenhum documento nesta etapa.' : 'Nenhuma pendência a iniciar.'}</p>`}${g[k].length > (agQuadro.n||8) ? `<button class="mais" data-a="quadroMais">Mostrar os outros ${g[k].length-(agQuadro.n||8)}</button>` : ''}</section>`).join('')}</div>`;
}
function agNivel(){
  const l = ativos(), min = capacidadeMinima(l), at = Math.max(1,...cargaMensal(l).m.map(v => v.length)); if (!capac || capac > at) capac = Math.min(min,at);
  $('#ag').innerHTML = `<section class="bloco"><h2>Distribuir as revisões sem picos</h2><p class="nota">Defina quantas revisões a equipe dá conta por mês. O app antecipa só o necessário e nunca empurra um documento para depois do vencimento. Vencidos entram no mês atual.</p><label class="r">Capacidade: <b id="capN" style="color:var(--tinta)"></b><input type="range" id="cap" min="1" max="${at}" value="${capac}"></label><div id="nv"></div></section><div id="nvLista"></div>`;
  desenharNivel(min);
}
function desenharNivel(min = capacidadeMinima(ativos())){
  const p = nivelar(ativos(),capac), pa = Math.max(...p.antes), pd = Math.max(...p.depois), max = Math.max(pa,pd,capac), n = p.antes.length; agNivel.plano = p;
  $('#capN').textContent = qtd(capac,'revisão por mês','revisões por mês'); $('#cap').setAttribute('aria-valuetext',$('#capN').textContent);
  $('#nv').innerHTML = `<div class="nivel" role="img" aria-label="Pico atual de ${pa} por mês; no plano, ${pd}"><div class="cap" style="position:absolute;height:0;bottom:${capac/max*100}%"></div>${p.antes.map((a,i) => `<div title="${mesNome(mesDe(p.ag+i))}: hoje ${a}, no plano ${p.depois[i]}"><i class="d" style="height:${p.depois[i]/max*100}%"></i><i class="a" style="height:${a/max*100}%"></i></div>`).join('')}</div><div class="anos">${p.antes.map((_,i) => { const k = mesDe(p.ag+i); return k.endsWith('-01') ? `<span style="left:${i/n*100}%">${k.slice(0,4)}</span>` : ''; }).join('')}</div>
  <div class="leg"><span><i style="border:1.5px solid var(--tinta2);background:none"></i>Vencimentos hoje</span><span class="vigente"><i></i>Plano nivelado</span><span class="avencer"><i style="height:3px;vertical-align:middle"></i>Capacidade</span></div>
  <div class="fatos"><div><b>${pa} → ${pd}</b><span>maior carga em um mês</span></div><div><b>${p.mov.length}</b><span>${p.mov.length === 1 ? 'documento antecipado' : 'documentos antecipados'}</span></div><div><b>${p.media.toLocaleString('pt-BR',{maximumFractionDigits:1})}</b><span>meses de antecipação, em média</span></div></div>
  ${p.excesso ? `<p style="margin-bottom:12px"><b>Não cabe:</b> ${qtd(p.excesso,'revisão fica','revisões ficam')} acima da capacidade neste mês. O mínimo que fecha a conta é ${min} por mês.</p>` : ''}
  <p class="nota" style="margin-bottom:14px">Antecipar encurta o uso da validade atual. Quanto menor a capacidade, mais cedo se revisa.</p><div class="acoes"><button class="bt p" data-a="aplicarPlano" ${p.mov.length ? '' : 'disabled'}>Usar como datas-alvo</button><button class="bt" data-a="baixarPlano">${ic('planilha')}Baixar plano</button></div>`;
  const mv = p.mov.slice().sort((a,b) => a.para-b.para || porPrazo(a.x,b.x));
  $('#nvLista').innerHTML = mv.length ? `<h2 style="margin:22px 0 10px">Documentos a antecipar</h2><div class="linhas">${mv.slice(0,agNivel.n||20).map(i => `<button class="ln" data-a="doc" data-id="${esc(i.x.id)}"><span class="cd">${esc(i.x.cod)}, ${esc(pessoa(i.x.r.Autor))}</span><span class="st vigente">${mesCurto(mesDe(i.para))}</span><span class="ti">${esc(i.x.r['Título'])}</span><span class="me">Venceria em ${mesCurto(mesDe(i.de))}, ${qtd(i.de-i.para,'mês','meses')} antes</span></button>`).join('')}${mv.length > (agNivel.n||20) ? `<button class="mais" data-a="nivelMais">Mostrar os outros ${mv.length-(agNivel.n||20)}</button>` : ''}</div>` : '';
}

/* ---------- pessoas ---------- */
function telaPessoas(){
  conteudo.innerHTML = `<div class="miolo"><div class="cab"><h1>Pessoas</h1>${seg('papel',papel,[['Autor','Autores'],['Aprovador','Aprovadores']])}</div><div class="fil"><div class="busca">${ic('busca')}<input class="campo" id="qp" type="search" autocomplete="off" placeholder="Buscar pessoa" aria-label="Buscar pessoa" value="${esc(buscaPessoa)}"></div><select class="sel" id="op" aria-label="Ordenar pessoas" style="width:auto;flex:0 1 230px"><option value="pendencias">Mais pendências</option><option value="carteira" ${ordemPessoa==='carteira'?'selected':''}>Maior carteira</option><option value="nome" ${ordemPessoa==='nome'?'selected':''}>Nome</option></select></div>${legenda}<div class="bloco" style="margin-top:10px;padding-block:6px" id="lp"></div></div>`; listarPessoas();
}
function listarPessoas(){
  const q = semAcento(buscaPessoa), g = [...agrupar(ativos(), x => x.r[papel])].map(([k,l]) => ({k, l, nome:pessoa(k), c:contar(l)})), max = Math.max(1,...g.map(p => p.l.length)), v = g.filter(p => semAcento(p.nome).includes(q));
  v.sort({pendencias:(a,b) => b.c.vencido-a.c.vencido || b.c.avencer-a.c.avencer || b.l.length-a.l.length, carteira:(a,b) => b.l.length-a.l.length, nome:(a,b) => a.nome.localeCompare(b.nome,'pt-BR')}[ordemPessoa]);
  $('#lp').innerHTML = v.length ? `<ul class="barras">${v.map(p => `<li><button data-a="pessoaPapel" data-v="${esc(p.k)}"><span class="tx"><span class="nm">${esc(p.nome)}</span><span>${p.l.length}${resumo(p.l) ? `, ${resumo(p.l)}` : ''}</span></span>${pilha(p.l,max)}</button></li>`).join('')}</ul>` : '<p class="vazio">Ninguém com esse nome.</p>';
}
function folhaPessoa(k, soPapel){
  const l = ativos(), au = l.filter(x => x.r.Autor === k), ap = l.filter(x => x.r.Aprovador === k), pp = soPapel || (au.length ? 'Autor' : 'Aprovador'), v = (pp === 'Autor' ? au : ap).sort(porPrazo), pend = v.filter(x => x.st === 'vencido' || x.st === 'avencer'), c = contar(v);
  abrir(pessoa(k), `${au.length && ap.length ? seg('trocaPapel',pp,[['Autor',`Autor (${au.length})`],['Aprovador',`Aprovador (${ap.length})`]]) : `<p class="nota">Aparece como ${pp.toLowerCase()}.</p>`}
  <div class="fatos" style="margin:0"><div><b>${v.length}</b><span>${v.length===1?'documento':'documentos'}</span></div><div><b>${c.vencido}</b><span>vencidos</span></div><div><b>${c.avencer}</b><span>a vencer</span></div></div>
  <div class="acoes"><button class="bt p" data-a="cobrar" ${pend.length?'':'disabled'}>${ic('msg')}Escrever cobrança</button><button class="bt" data-a="verPessoa">Abrir em Documentos</button><button class="bt" data-a="souEu">${E.prefs.eu === k ? 'Não sou eu' : 'Sou eu'}</button></div>
  <div class="linhas">${v.map(linha).join('')}</div>`);
  folha.dataset.pessoa = k; folha.dataset.papel = pp;
}
function folhaMensagem(k, pp, lista){
  abrir('Mensagem de cobrança', `<label class="r">Texto para ${esc(pessoa(k))}<textarea class="campo" id="msg" style="min-height:330px">${esc(mensagem(k,pp,lista))}</textarea></label><div class="acoes"><button class="bt p" data-a="copiar">${ic('copia')}Copiar texto</button><a class="bt" style="color:inherit;text-decoration:none" id="zap" target="_blank" rel="noopener">Abrir no WhatsApp</a><a class="bt" style="color:inherit;text-decoration:none" id="mail">Abrir no e-mail</a></div><p class="nota">Nada é enviado sozinho. Você escolhe o contato e confirma no outro app.</p>`);
  const lig = () => { const t = encodeURIComponent($('#msg').value); $('#zap').href = 'https://wa.me/?text='+t; $('#mail').href = `mailto:?subject=${encodeURIComponent('Revisão de procedimentos da Refinaria')}&body=${t.replace(/%0A/g,'%0D%0A')}`; }; $('#msg').addEventListener('input',lig); lig();
}

/* ---------- dados ---------- */
function telaDados(){
  const q = qualidade(), p = E.prefs, prob = [['subst','Versões antigas ainda ativas',q.subst],['texto','Títulos com símbolo trocado ou espaço duplo',q.texto],['titulos','Mesmo título em códigos diferentes',q.titulos.flat()],['incompletos','Cadastros incompletos',q.incompletos],['mesmo','Autor e aprovador são a mesma pessoa',q.mesmo]].filter(i => i[2].length);
  conteudo.innerHTML = `<div class="miolo"><div class="cab"><h1>Dados</h1></div><div class="duas"><div class="duas" style="grid-template-columns:minmax(0,1fr)">
  <section class="bloco"><h2>Base de procedimentos</h2><p class="nota">${E.base.length ? `${esc(E.meta.nome)}${E.meta.data ? `, de ${fmt(E.meta.data)}` : ''}. ${qtd(E.base.length,'registro','registros')}. Tudo é gravado neste aparelho a cada alteração.` : 'Nenhuma base carregada.'}</p><div class="solta" id="solta"><h3>Atualizar pela planilha</h3><p class="nota">Excel, CSV ou backup. Você confere as diferenças antes de confirmar.</p><button class="bt p" data-a="importar">${ic('subir')}Escolher arquivo</button></div><div class="acoes" style="margin-top:12px"><button class="bt" data-a="backup">${ic('baixar')}Exportar backup</button>${window.BASE_INICIAL ? '<button class="bt" data-a="restaurar">Voltar à planilha original</button>' : ''}</div></section>
  <section class="bloco" id="qualidade"><h2>Qualidade da base</h2>${prob.length ? prob.map(([k,n,l]) => `<details><summary>${n}: ${l.length}</summary><ul>${l.slice(0,60).map(x => `<li><button data-a="doc" data-id="${esc(x.id)}"><u>${esc(x.r.Name)}</u> ${esc(x.r['Versão'])}: ${esc(x.r['Título'])}${k==='subst' ? ` <span class="nota">(já existe a ${esc(x.subst['Versão'])})</span>` : ''}</button></li>`).join('')}</ul>${k==='subst' ? '<button class="bt" data-a="arquivarSubst">Arquivar todas</button>' : k==='texto' ? '<button class="bt" data-a="corrigir">Corrigir todos</button>' : ''}</details>`).join('') : '<p class="nota">Nenhum problema encontrado.</p>'}</section>
  <section class="bloco"><h2>Histórico</h2>${E.hist.length ? `<ul class="hist">${E.hist.slice(0,12).map(h => `<li><span>${esc(h.t)}</span><time>${new Date(h.q).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</time></li>`).join('')}</ul>` : '<p class="nota">As alterações que você fizer aparecem aqui.</p>'}</section></div>
  <div class="duas" style="grid-template-columns:minmax(0,1fr)"><section class="bloco"><h2>Preferências</h2><div class="fl" style="padding:8px 0 0"><label class="r">Avisar quando faltarem<select class="sel" data-p="janela">${[30,60,90,120,180].map(n => `<option ${n===p.janela?'selected':''} value="${n}">${n} dias</option>`).join('')}</select></label><label class="r">Quem é você<select class="sel" data-p="eu">${opcoes([...new Set([...unicos('Autor'),...unicos('Aprovador')])].map(v => [v,pessoa(v)]).sort((a,b) => a[1].localeCompare(b[1],'pt-BR')),p.eu,'Não informado')}</select></label><label class="r">Simular outra data<input class="campo" type="date" data-p="ref" value="${esc(p.ref)}"></label><p class="nota">${p.ref ? `Os prazos estão calculados para ${fmt(p.ref)}. <button data-a="hojeReal"><u>Voltar para hoje</u></button>` : 'Mostra como o painel estará em uma data futura, se nada for revisado.'}</p><div><button class="bt" data-a="temas">${ic('tema')}Aparência e temas</button></div></div></section>
  <section class="bloco"><h2>Relatórios</h2><p class="nota">PDF, pôster, planilha e agenda, sempre com os dados de hoje.</p><button class="bt" data-a="exportar">${ic('baixar')}Gerar relatórios</button></section></div></div></div>`;
  const z = $('#solta'); ['dragover','dragleave','drop'].forEach(t => z.addEventListener(t, e => { e.preventDefault(); z.classList.toggle('on',t==='dragover'); if (t === 'drop' && e.dataTransfer.files[0]) lerArquivo(e.dataTransfer.files[0]); }));
}
async function lerArquivo(f){
  try {
    aviso('Lendo o arquivo...',null,null,1500); let regs, faltam = [], pacote = null;
    if (/\.json$/i.test(f.name)) { const j = JSON.parse(await f.text()); const b = Array.isArray(j) ? j : j.base; if (!Array.isArray(b)) throw new Error('Este arquivo não é um backup deste app.'); regs = b.filter(r => r && typeof r === 'object').map(normalizar).filter(r => r.Name || r['Título']); if (!Array.isArray(j) && j.acomp) pacote = j; }
    else { let mats; if (/\.csv$/i.test(f.name)) { const buf = await f.arrayBuffer(); let t; try { t = new TextDecoder('utf-8',{fatal:true}).decode(buf); } catch { t = new TextDecoder('windows-1252').decode(buf); } mats = [lerCSV(t)]; }
      else { await carregarJS('vendor/xlsx.full.min.js'); const wb = XLSX.read(await f.arrayBuffer(),{type:'array'}); mats = wb.SheetNames.map(n => XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:'',raw:true})); }
      const m = mats.map(montar).filter(Boolean).sort((a,b) => b.n-a.n || b.regs.length-a.regs.length)[0]; if (!m) throw new Error('Não encontrei as colunas esperadas. A planilha precisa ter ao menos Código (Name), Título e Vencimento.'); regs = m.regs; faltam = m.faltam; }
    if (!regs.length) throw new Error('O arquivo não tem nenhum procedimento.');
    regs = identificar(regs); importacao = {regs, nome:f.name, d:comparar(regs), pacote}; const {d} = importacao, semV = regs.filter(r => !r.Vencimento).length;
    const det = (t,l,fn) => l.length ? `<details><summary>${t}: ${l.length}</summary><ul>${l.slice(0,80).map(x => `<li>${fn(x)}</li>`).join('')}${l.length > 80 ? `<li>e mais ${l.length-80}</li>` : ''}</ul></details>` : '';
    abrir('Conferir atualização', `<div><h2>${esc(f.name)}</h2><p class="nota">${qtd(regs.length,'procedimento lido','procedimentos lidos')}.${pacote ? ' O backup também traz andamento, histórico e preferências.' : ''}</p></div><div class="fatos" style="margin:0"><div><b>${d.novos.length}</b><span>novos</span></div><div><b>${d.mudados.length}</b><span>alterados</span></div><div><b>${d.ausentes.length}</b><span>fora do arquivo</span></div></div>
    ${faltam.length || semV ? `<div class="bloco"><b>Atenção</b><p class="nota">${faltam.length ? `Colunas não encontradas: ${esc(faltam.join(', '))}. ` : ''}${semV ? `${qtd(semV,'registro está','registros estão')} sem data de vencimento reconhecida.` : ''}</p></div>` : ''}<div>${det('Novos',d.novos,r => `${esc(r.Name)}: ${esc(r['Título'])}`)}${det('Alterados',d.mudados,m => `${esc(m.r.Name)}: ${esc(m.campos.join(', '))}`)}${det('Fora do arquivo',d.ausentes,r => `${esc(r.Name)}: ${esc(r['Título'])}`)}</div>
    <div class="ops">${pacote ? `<button class="op" data-a="confirmar" data-v="pacote"><span><b>Restaurar este backup</b><span>Substitui base, andamento e preferências.</span></span></button>` : ''}<button class="op" data-a="confirmar" data-v="trocar"><span><b>Substituir a base</b><span>Fica só o que está no arquivo${d.ausentes.length ? ` e ${qtd(d.ausentes.length,'registro sai','registros saem')}` : ''}. O andamento é mantido.</span></span></button><button class="op" data-a="confirmar" data-v="somar"><span><b>Atualizar e manter o restante</b><span>Entram os novos e as mudanças. Nada é removido.</span></span></button></div>`);
  } catch(e) { aviso(e instanceof SyntaxError ? 'O arquivo de backup está danificado ou incompleto.' : e.message,null,null,9000); }
}
function confirmar(modo){
  const i = importacao; if (!i) return;
  const ok = alterar(modo === 'pacote' ? `Backup restaurado: ${i.nome}` : `Base atualizada: ${i.nome}`, () => {
    if (modo === 'somar') { const m = new Map(E.base.map(r => [r.id,r])); i.regs.forEach(r => m.set(r.id,r)); E.base = [...m.values()]; } else E.base = i.regs;
    if (modo === 'pacote') { E.acomp = limparAcomp(i.pacote.acomp); E.hist = (Array.isArray(i.pacote.hist) ? i.pacote.hist : []).filter(h => h && h.t && !isNaN(new Date(h.q))).map(h => ({q:h.q,t:String(h.t)})); const pr = i.pacote.prefs || {}; if (TEMAS[pr.tema]) E.prefs.tema = pr.tema; if (+pr.janela > 0) E.prefs.janela = +pr.janela; E.prefs.eu = String(pr.eu || ''); }
    E.meta = {nome:i.nome, data:hojeReal()}; });
  importacao = null; colSel = mesSel = null; capac = 0; folha.close(); aplicarTema(); desenhar(); feito(`${qtd(E.base.length,'procedimento','procedimentos')} na base.`,ok);
}
const limparAcomp = a => Object.fromEntries(Object.entries(a || {}).filter(([,v]) => v && typeof v === 'object').map(([k,v]) => [k,{...(ETAPAS[v.et] && v.et ? {et:v.et} : {}), ...(dia(v.alvo) !== null ? {alvo:v.alvo} : {}), ...(v.nota ? {nota:String(v.nota)} : {}), ...(v.fav ? {fav:1} : {}), ...(v.arq ? {arq:1} : {})}]));

/* ---------- relatórios e aparência ---------- */
const op = (a,i,t,d,v='') => `<button class="op" data-a="${a}" data-v="${v}">${ic(i)}<span><b>${t}</b><span>${d}</span></span></button>`;
function folhaExportar(){ abrir('Gerar relatórios', `<div class="ops">${op('pdf','pdf','Relatório executivo em PDF','Indicadores, linha do tempo, pendências e responsáveis.','')}${op('pdf','docs','Relatório completo em PDF','O executivo mais a relação de todos os documentos.','1')}${op('poster','imagem','Pôster gerencial em PNG','Imagem vertical para mural, e-mail ou WhatsApp.')}${op('xlsx','planilha','Planilha Excel','Base completa com situação, prazo e andamento.')}${op('icsPend','agenda','Vencimentos para o calendário','Próximos 12 meses, com lembrete 30 dias antes.')}</div>`); }
function folhaLista(){ const n = aplicarFiltro().length; abrir('Exportar lista', `<p class="nota">${qtd(n,'documento','documentos')} com a busca e os filtros atuais.</p><div class="ops">${op('lista','planilha','Excel','Com filtros e datas prontas para uso.','xlsx')}${op('lista','docs','CSV','Para importar em outro sistema.','csv')}${op('lista','pdf','PDF','Lista pronta para imprimir.','pdf')}${op('lista','agenda','Calendário','Um evento por vencimento.','ics')}</div>`); }
function folhaTemas(){ abrir('Aparência', `<div class="temas">${Object.entries(TEMAS).map(([k,t]) => `<button data-a="tema" data-v="${k}" aria-pressed="${E.prefs.tema===k}"><div class="am"><i style="background:${t[1]}"></i><i style="background:${t[2]}"></i><i style="background:${t[3]}"></i></div><span>${t[0]}</span></button>`).join('')}</div><p class="nota">O automático acompanha o modo claro ou escuro do aparelho.</p><div><h3 style="margin-bottom:8px">Espaçamento das listas</h3>${seg('dens',E.prefs.compacta?'1':'',[['','Confortável'],['1','Compacto']])}</div>`); }
async function poster(){
  const b = await gerarPoster(), u = URL.createObjectURL(b), nome = `poster-procedimentos-${carimbo()}.png`, arq = new File([b],nome,{type:'image/png'}); poster.b = b; poster.nome = nome; poster.arq = arq;
  abrir('Pôster gerencial', `<img src="${u}" alt="Pôster com os indicadores atuais" style="width:100%;border-radius:10px"><div class="acoes"><button class="bt p" data-a="baixarPoster">${ic('baixar')}Baixar imagem</button>${!window.claude?.use && navigator.canShare?.({files:[arq]}) ? '<button class="bt" data-a="enviarPoster">Compartilhar</button>' : ''}</div>`);
}

/* ---------- ações ---------- */
const idF = () => folha.dataset.id;
const lerCampos = () => ({alvo:$('#alvo')?.value, nota:$('#nota')?.value.trim()});
const A = {
  fechar: () => folha.close(), importar: () => $('#arquivo').click(), limpar: () => { filtro = FILTRO0(); folha.close(); telaDocs(); },
  kpi: v => filtrarE({st:v}), pendencias: () => filtrarE({st:'pend'}), coluna: verColuna, grupo: v => filtrarE({[eixoBarras]:v}), eixo: v => { eixoBarras = v; const y = scrollY; telaPainel(); scrollTo(0,y); },
  qualidade: () => { ir('dados'); setTimeout(() => { const q = $('#qualidade'); if (q) { q.scrollIntoView(); $('details',q)?.setAttribute('open',''); } },60); }, nivelar: () => { modoAgenda = 'nivel'; ir('agenda'); },
  chip: v => { filtro.st = v; limite = 60; listar(); }, fav: () => { filtro.fav = !filtro.fav; listar(); }, arq: () => { filtro.arq = !filtro.arq; filtro.st = ''; listar(); }, tira: v => { if (v === 'ids') { filtro.ids = null; filtro.rotulo = ''; } else filtro[v] = ''; listar(); },
  ordem: v => { filtro.desc = filtro.ordem === v && !filtro.desc; filtro.ordem = v; listar(); }, mais: () => { limite += 100; listar(); }, filtros: folhaFiltros, exportarLista: folhaLista, novo: () => formDoc(),
  doc: (_,b) => ficha(b.dataset.id), editar: () => formDoc(idF()), renovar: formRenovar, renovarDe: (_,b) => { folha.dataset.id = b.dataset.id; formRenovar(); },
  etapa: v => { const x = achar(idF()), c = lerCampos(), ok = alterar(`${x.cod}: ${ETAPAS[v].toLowerCase()}`, () => marcar(x.id,{et:v,...c})); desenhar(); ficha(x.id); feito(`Andamento: ${ETAPAS[v].toLowerCase()}.`,ok); },
  salvarAcomp: () => { const x = achar(idF()), c = lerCampos(), ok = alterar(`${x.cod}: andamento atualizado`, () => marcar(x.id,c)); desenhar(); ficha(x.id); feito('Andamento salvo.',ok); },
  favoritar: () => { const x = achar(idF()); marcar(x.id,{fav:x.a.fav ? 0 : 1}); derivar(); gravar(); desenhar(); const c = lerCampos(); ficha(x.id); $('#nota').value = c.nota; $('#alvo').value = c.alvo; },
  arquivar: (_,b) => { const x = achar(b.dataset.id), ok = alterar(`${x.r.Name}: ${x.a.arq ? 'restaurado' : 'arquivado'}`, () => marcar(x.id,{arq:x.a.arq ? 0 : 1})); folha.close(); desenhar(); feito(x.a.arq ? 'Documento restaurado.' : 'Documento arquivado.',ok); },
  arquivarSubst: () => { const l = qualidade().subst, ok = alterar(`${qtd(l.length,'versão antiga arquivada','versões antigas arquivadas')}`, () => l.forEach(x => marcar(x.id,{arq:1}))); desenhar(); feito(`${qtd(l.length,'versão arquivada','versões arquivadas')}.`,ok); },
  corrigir: () => { const n = qualidade().texto.length, ok = alterar(qtd(n,'título corrigido','títulos corrigidos'), () => E.base.forEach(r => r['Título'] = corrigirTexto(r['Título']))); desenhar(); feito(`${qtd(n,'título corrigido','títulos corrigidos')}.`,ok); },
  excluir: () => { const x = achar(idF()), ok = alterar(`${x.r.Name}: excluído`, () => { E.base = E.base.filter(r => r.id !== x.id); delete E.acomp[x.id]; }); folha.close(); desenhar(); feito('Documento excluído.',ok); },
  mover: (v,b) => { const x = achar(b.dataset.id), y = scrollY, ok = alterar(`${x.cod}: ${ETAPAS[v].toLowerCase()}`, () => marcar(x.id,{et:v})); desenhar(); scrollTo(0,y); feito(`Movido para ${ETAPAS[v].toLowerCase()}.`,ok); },
  agenda: v => { modoAgenda = v; telaAgenda(); }, mes: v => { mesSel = v; agMeses(); }, quadroMais: () => { agQuadro.n = 999; agQuadro(); }, nivelMais: () => { agNivel.n = 999; desenharNivel(); },
  icsMes: () => tentar(() => gerarICS(ativos().filter(x => x.mk === mesSel),`revisoes-${mesSel}.ics`)), pdfMes: () => tentar(() => { const l = ativos().filter(x => x.mk === mesSel); return gerarPDF(l.some(x => x.st === 'vigente'),l,`${mesNome(mesSel)}: ${qtd(l.length,'procedimento','procedimentos')}`); }),
  aplicarPlano: () => { const m = agNivel.plano.mov, ok = alterar(`Plano nivelado: ${qtd(m.length,'data-alvo definida','datas-alvo definidas')}`, () => m.forEach(i => marcar(i.x.id,{alvo:fimDoMes(mesDe(i.para))}))); desenhar(); feito(`${qtd(m.length,'data-alvo definida','datas-alvo definidas')}.`,ok); },
  baixarPlano: () => tentar(() => { const p = agNivel.plano; return gerarXLSX(ativos(),`plano-nivelado-${carimbo()}.xlsx`,{titulo:'Plano nivelado',cab:['Mês planejado','Mês original','Meses antes','Código','Título','Autor','Vencimento'],linhas:p.itens.slice().sort((a,b) => a.para-b.para || porPrazo(a.x,b.x)).map(i => [mesDe(i.para),i.x.r.Vencimento.slice(0,7),i.de-i.para,i.x.r.Name,i.x.r['Título'],i.x.r.Autor,i.x.r.Vencimento]),larg:[14,14,12,15,60,26,12]}); }),
  papel: v => { papel = v; telaPessoas(); }, pessoa: v => folhaPessoa(v), pessoaPapel: v => folhaPessoa(v,papel), trocaPapel: v => folhaPessoa(folha.dataset.pessoa,v), verPessoa: () => { const {pessoa:k,papel:pp} = folha.dataset; filtrarE({[pp]:k}); },
  souEu: () => { const k = folha.dataset.pessoa; E.prefs.eu = E.prefs.eu === k ? '' : k; gravar(); desenhar(); folhaPessoa(k,folha.dataset.papel); aviso(E.prefs.eu ? 'Sua carteira aparece no Painel.' : 'Carteira removida do Painel.'); },
  cobrar: () => { const {pessoa:k,papel:pp} = folha.dataset; folhaMensagem(k,pp,ativos().filter(x => x.r[pp] === k && (x.st === 'vencido' || x.st === 'avencer'))); }, cobrarDoc: () => { const x = achar(idF()); folhaMensagem(x.r.Autor,'Autor',[x]); },
  copiar: async () => { const m = $('#msg'); try { await navigator.clipboard.writeText(m.value); } catch { m.select(); document.execCommand('copy'); } aviso('Texto copiado.'); },
  icsDoc: () => tentar(() => { const x = achar(idF()); return gerarICS([x],`${x.cod}.ics`); }), icsPend: () => tentar(() => gerarICS(ativos().filter(x => x.st !== 'rejeitado' && x.n !== null && x.n >= 0 && x.n <= 365),`vencimentos-procedimentos-${carimbo()}.ics`)),
  exportar: folhaExportar, pdf: v => { aviso('Gerando o PDF...',null,null,2500); tentar(() => gerarPDF(!!v)); }, poster: () => tentar(poster), baixarPoster: () => tentar(() => salvar(poster.b,poster.nome)), enviarPoster: () => tentar(() => navigator.share({files:[poster.arq],title:'Procedimentos da Refinaria'})),
  xlsx: () => tentar(() => gerarXLSX(X,`procedimentos-${carimbo()}.xlsx`)), backup: () => tentar(gerarBackup),
  lista: v => tentar(() => { const l = aplicarFiltro(), n = `procedimentos-selecao-${carimbo()}.${v}`; return v === 'xlsx' ? gerarXLSX(l,n) : v === 'csv' ? gerarCSV(l,n) : v === 'ics' ? gerarICS(l,n) : gerarPDF(true,l,`Seleção: ${qtd(l.length,'procedimento','procedimentos')}`); }),
  restaurar: () => { const ok = alterar('Planilha original restaurada', () => { baseInicial(); E.acomp = {}; }); desenhar(); feito('Planilha original de volta. O andamento foi zerado.',ok); }, confirmar,
  temas: folhaTemas, tema: v => { E.prefs.tema = v; gravar(); aplicarTema(); desenhar(); $$('.temas button').forEach(b => b.setAttribute('aria-pressed',b.dataset.v===v)); }, dens: v => { E.prefs.compacta = !!v; gravar(); aplicarTema(); folhaTemas(); },
  hojeReal: () => { E.prefs.ref = ''; gravar(); derivar(); desenhar(); },
  instalar: async () => { if (convite) { convite.prompt(); await convite.userChoice; convite = null; moldura(); } else abrir('Instalar no iPhone ou iPad','<p>No Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p>'); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) A[b.dataset.a](b.dataset.v, b); });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'q') { filtro.q = t.value; limite = 60; listar(); } else if (t.id === 'qp') { buscaPessoa = t.value; listarPessoas(); } else if (t.id === 'cap') { capac = +t.value; desenharNivel(); } });
document.addEventListener('change', e => { const t = e.target;
  if (t.dataset.f) { filtro[t.dataset.f] = t.value; if (t.dataset.f === 'ordem') filtro.desc = false; limite = 60; listar(); $('#verN').textContent = `Ver ${qtd(aplicarFiltro().length,'documento','documentos')}`; }
  else if (t.dataset.p) { E.prefs[t.dataset.p] = t.dataset.p === 'janela' ? +t.value : t.value; gravar(); derivar(); colSel = mesSel = null; capac = 0; desenhar(); aviso('Preferência salva.'); }
  else if (t.id === 'op') { ordemPessoa = t.value; listarPessoas(); }
  else if (t.id === 'arquivo' && t.files[0]) { lerArquivo(t.files[0]); t.value = ''; } });
document.addEventListener('keydown', e => { if (e.key === '/' && !folha.open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); if (tela !== 'documentos') { tela = 'documentos'; history.pushState(null,'','#documentos'); desenhar(); } $('#q')?.focus(); } });
addEventListener('hashchange', rota);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; moldura(); });
addEventListener('appinstalled', () => { convite = null; moldura(); aviso('App instalado.'); });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', aplicarTema);
let diaAtual = hojeReal(); document.addEventListener('visibilitychange', () => { if (!document.hidden && diaAtual !== hojeReal()) { diaAtual = hojeReal(); derivar(); if (!folha.open) desenhar(); } }); // virou o dia com o app aberto
let larg = innerWidth; addEventListener('resize', () => { if ((larg < 700) !== (innerWidth < 700)) { larg = innerWidth; if (!folha.open && tela !== 'dados') desenhar(); } });
addEventListener('storage', e => { if (e.key === CHAVE && !folha.open) { carregar(); aplicarTema(); desenhar(); } }); // outra aba alterou os dados

carregar(); aplicarTema(); tela = TELAS[location.hash.slice(1)] ? location.hash.slice(1) : 'painel'; desenhar();

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.claude?.use) navigator.serviceWorker.register('sw.js').then(reg => {
  const oferecer = w => aviso('Há uma versão nova do app.','Atualizar',() => w.postMessage('ativar'),60000);
  if (reg.waiting && navigator.serviceWorker.controller) oferecer(reg.waiting);
  reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) oferecer(w); }); });
  let tinha = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha) location.reload(); tinha = true; });
}).catch(() => {});
