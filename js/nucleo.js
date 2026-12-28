// Regras de negócio e armazenamento. Não toca na tela.
'use strict';
const CHAVE = 'procedimentos-refinaria-v3';
const CAMPOS = ['Name','Versão','Título','Processo','Natureza','Approval Status','Aprovação','Validade','Vencimento','Autor','Aprovador'];
const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const SIT = {
  vencido:   {nome:'Vencido',   plural:'Vencidos',   ordem:0},
  avencer:   {nome:'A vencer',  plural:'A vencer',   ordem:1},
  vigente:   {nome:'Vigente',   plural:'Vigentes',   ordem:2},
  rejeitado: {nome:'Rejeitado', plural:'Rejeitados', ordem:3},
  semdata:   {nome:'Sem data',  plural:'Sem data',   ordem:4}
};
const ETAPAS = {'':'A iniciar', revisao:'Em revisão', aprovacao:'Em aprovação'};

/* ---------- texto e datas ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const semAcento = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const maiuscula = s => s.charAt(0).toUpperCase() + s.slice(1);
const p2 = n => String(n).padStart(2,'0');
const dia = iso => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); if (!m) return null;
  const t = Date.UTC(+m[1], m[2]-1, +m[3]); return isoDe(t/864e5) === iso ? t/864e5 : null; };
const isoDe = n => new Date(n*864e5).toISOString().slice(0,10);
const hojeReal = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`; };
const hoje = () => (dia(E.prefs.ref) !== null ? E.prefs.ref : hojeReal());
const fmt = iso => dia(iso) === null ? 'sem data' : iso.split('-').reverse().join('/');
const fmtLongo = iso => { const [a,m,d] = iso.split('-'); return `${+d} de ${MESES[m-1]} de ${a}`; };
const mesNome = k => `${maiuscula(MESES[+k.slice(5)-1])} de ${k.slice(0,4)}`;
const mesCurto = k => `${MESES[+k.slice(5)-1].slice(0,3)}/${k.slice(2,4)}`;
const mesNum = k => +k.slice(0,4)*12 + +k.slice(5,7) - 1;
const mesDe = n => `${Math.floor(n/12)}-${p2(n%12+1)}`;
const fimDoMes = k => isoDe(Date.UTC(+k.slice(0,4), +k.slice(5), 0)/864e5);
const qtd = (n, um, varios) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;
function prazo(n){
  if (n === null) return 'sem vencimento informado';
  if (n < 0) return `vencido há ${qtd(-n,'dia','dias')}`;
  if (n === 0) return 'vence hoje';
  if (n < 90) return `vence em ${qtd(n,'dia','dias')}`;
  return `vence em ${Math.round(n/30.44)} meses`;
}
// "SOBRENOME, NOME MEIO" -> "Nome Meio Sobrenome"
function pessoa(s){
  s = String(s || '').trim(); if (!s) return 'Não informado';
  const [sobre, ...resto] = s.split(','); let nome = (resto.join(',').trim() + ' ' + sobre.trim()).trim();
  return nome.split(/\s+/).map(p => p.length > 3 && p === p.toUpperCase() && !p.includes('.') ? p[0] + p.slice(1).toLowerCase() : p).join(' ');
}
const processo = s => String(s || 'Não informado').replace(/^Geral\s*-\s*/,'');

/* ---------- estado ---------- */
const padrao = () => ({v:3, base:[], meta:{nome:'',data:''}, acomp:{}, hist:[], prefs:{tema:'auto', janela:90, ref:'', eu:'', compacta:false}});
let E = padrao(), X = [], gravou = true;
const desfazer = [];

function carregar(){
  try { const t = localStorage.getItem(CHAVE); if (t) { const s = JSON.parse(t); const d = padrao(); E = {...d, ...s, prefs:{...d.prefs, ...s.prefs}}; } } catch(e) {}
  if (!E.base.length) baseInicial();
  derivar();
}
function baseInicial(){
  const b = window.BASE_INICIAL;
  E.base = b ? identificar(b.registros.map(normalizar)) : [];
  E.meta = b ? {nome:b.nome, data:b.data} : {nome:'',data:''};
}
function gravar(){ try { localStorage.setItem(CHAVE, JSON.stringify(E)); gravou = true; } catch(e) { gravou = false; } return gravou; }
function identificar(lista){
  const vistos = {};
  return lista.map(r => { const b = r.Name || r['Título']; vistos[b] = (vistos[b]||0)+1; return {...r, id: vistos[b] > 1 ? `${b}#${vistos[b]}` : b}; });
}
// Toda alteração passa por aqui: guarda o ponto de retorno, registra no histórico e grava.
function alterar(texto, fn){
  desfazer.push({texto, copia:JSON.stringify({base:E.base, meta:E.meta, acomp:E.acomp, hist:E.hist})});
  if (desfazer.length > 12) desfazer.shift();
  fn();
  E.hist.unshift({q:new Date().toISOString(), t:texto}); E.hist.length = Math.min(E.hist.length, 150);
  derivar(); return gravar();
}
function voltar(){ const u = desfazer.pop(); if (!u) return null; Object.assign(E, JSON.parse(u.copia)); derivar(); gravar(); return u.texto; }
const acomp = id => E.acomp[id] || {};
function marcar(id, dados){ const a = {...acomp(id), ...dados}; Object.keys(a).forEach(k => { if (!a[k]) delete a[k]; }); if (Object.keys(a).length) E.acomp[id] = a; else delete E.acomp[id]; }

/* ---------- situação ---------- */
function situacao(r, n){
  if (/^(reject|rejeit|reprov)/i.test(r['Approval Status'] || '')) return 'rejeitado';
  if (n === null) return 'semdata';
  return n < 0 ? 'vencido' : n <= E.prefs.janela ? 'avencer' : 'vigente';
}
const codigo = r => String(r.Name || '').replace(/\.\w+$/,'');
const numVersao = r => +(/\d+/.exec(r['Versão'] || '') || [-1])[0];
function derivar(){
  const h = dia(hoje()), maior = {};
  E.base.forEach(r => { const c = codigo(r); if (c && (!maior[c] || numVersao(r) > numVersao(maior[c]))) maior[c] = r; });
  X = E.base.map(r => {
    const v = dia(r.Vencimento), n = v === null ? null : v-h, st = situacao(r,n), a = acomp(r.id), mk = v === null ? '' : r.Vencimento.slice(0,7), novo = maior[codigo(r)];
    return {r, id:r.id, n, st, mk, a, cod:codigo(r), subst: novo && novo !== r && numVersao(novo) > numVersao(r) ? novo : null,
      busca: semAcento([r.Name,r['Título'],r['Versão'],r.Processo,r.Natureza,r.Autor,r.Aprovador,pessoa(r.Autor),SIT[st].nome,fmt(r.Vencimento),mk && mesNome(mk),ETAPAS[a.et||''],a.nota].join(' '))};
  });
}
const ativos = () => X.filter(x => !x.a.arq);
const contar = l => { const c = {vencido:0,avencer:0,vigente:0,rejeitado:0,semdata:0,total:l.length}; l.forEach(x => c[x.st]++); return c; };
const porPrazo = (a,b) => (a.n ?? 1e9) - (b.n ?? 1e9) || a.id.localeCompare(b.id);
const agrupar = (l, f) => { const g = new Map(); l.forEach(x => { const k = f(x); if (!g.has(k)) g.set(k,[]); g.get(k).push(x); }); return g; };
const achar = id => X.find(x => x.id === id);

// Linha do tempo: colunas de meses; extremos muito distantes são somados à primeira/última coluna.
function horizonte(l){
  const c = l.filter(x => x.mk); if (!c.length) return [];
  const ag = mesNum(hoje()), ns = c.map(x => mesNum(x.mk));
  const ini = Math.max(Math.min(...ns, ag), ag-11), fim = Math.min(Math.max(...ns, ag+11), ag+47), g = agrupar(c, x => Math.min(fim, Math.max(ini, mesNum(x.mk))));
  return Array.from({length:fim-ini+1}, (_,i) => { const n = ini+i; return {k:mesDe(n), itens:(g.get(n)||[]).sort(porPrazo), antes:n===ini && Math.min(...ns)<ini, depois:n===fim && Math.max(...ns)>fim, atual:n===ag}; });
}

/* ---------- nivelamento ---------- */
// Preenche do último mês para o primeiro; o que passa da capacidade é antecipado. Vencidos entram no mês atual.
function cargaMensal(l){
  const ag = mesNum(hoje()), it = l.filter(x => x.n !== null && x.st !== 'rejeitado').map(x => ({x, orig:Math.max(ag, mesNum(x.r.Vencimento))}));
  const fim = Math.max(ag, ...it.map(i => i.orig)), m = Array.from({length:fim-ag+1}, () => []);
  it.forEach(i => m[i.orig-ag].push(i)); return {ag, m};
}
function capacidadeMinima(l){ let s = 0, c = 1; cargaMensal(l).m.forEach((v,i) => { s += v.length; c = Math.max(c, Math.ceil(s/(i+1))); }); return c; }
function nivelar(l, cap){
  const {ag, m} = cargaMensal(l), plano = m.map(() => []); let sobra = [];
  for (let i = m.length-1; i >= 0; i--){
    const fila = [...sobra, ...m[i].slice().sort((a,b) => porPrazo(b.x,a.x))];
    plano[i] = i === 0 ? fila : fila.slice(0,cap); sobra = i === 0 ? [] : fila.slice(cap);
  }
  const itens = plano.flatMap((v,i) => v.map(t => ({x:t.x, de:t.orig, para:ag+i}))), mov = itens.filter(i => i.para < i.de);
  return {ag, antes:m.map(v => v.length), depois:plano.map(v => v.length), itens, mov, media: mov.length ? mov.reduce((s,i) => s+i.de-i.para,0)/mov.length : 0, excesso:Math.max(0, plano[0].length-cap)};
}

/* ---------- qualidade da base ---------- */
const corrigirTexto = s => String(s).replace(/ ¿ /g,' – ').replace(/(\S)¿(\S)/g,"$1'$2").replace(/¿/g,'–').replace(/\s{2,}/g,' ').trim();
function qualidade(){
  const l = ativos(), tit = agrupar(l.filter(x => x.r['Título']), x => semAcento(x.r['Título']).replace(/\s+/g,' ').trim());
  return {
    subst: l.filter(x => x.subst),
    texto: l.filter(x => corrigirTexto(x.r['Título']) !== x.r['Título']),
    titulos: [...tit.values()].filter(g => new Set(g.map(x => x.cod)).size > 1),
    incompletos: l.filter(x => !x.r.Autor || !x.r.Aprovador || x.n === null),
    mesmo: l.filter(x => x.r.Autor && x.r.Autor === x.r.Aprovador)
  };
}

/* ---------- importação ---------- */
const APELIDOS = {'Name':['name','codigo','documento','nome'],'Versão':['versao','version','revisao'],'Título':['titulo','title','procedimento'],'Processo':['processo','process'],'Natureza':['natureza','nature'],
  'Approval Status':['approval status','status de aprovacao','status','situacao'],'Aprovação':['aprovacao','approval','data de aprovacao'],'Validade':['validade','validity'],'Vencimento':['vencimento','due date','data de vencimento'],'Autor':['autor','author','autor(es)'],'Aprovador':['aprovador','approver']};
function lerData(v){
  if (v === '' || v == null) return '';
  if (typeof v === 'number' || /^\d{5}(\.\d+)?$/.test(v)) return +v > 20000 ? isoDe(Math.floor(+v)-25569) : '';
  const s = String(v).trim(); let m, s0 = '';
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) s0 = `${m[1]}-${p2(m[2])}-${p2(m[3])}`;
  else if ((m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/.exec(s))) s0 = `${m[3].length === 2 ? '20'+m[3] : m[3]}-${p2(m[2])}-${p2(m[1])}`;
  else return '';
  return dia(s0) === null ? '' : s0;
}
function lerCSV(t){
  t = t.replace(/^\ufeff/,''); const l1 = t.split(/\r?\n/,1)[0], sep = [';','\t',','].sort((a,b) => l1.split(b).length - l1.split(a).length)[0];
  const linhas = []; let lin = [], cel = '', asp = false;
  for (let i = 0; i < t.length; i++){ const c = t[i];
    if (asp) { if (c === '"') { if (t[i+1] === '"') { cel += '"'; i++; } else asp = false; } else cel += c; }
    else if (c === '"') asp = true;
    else if (c === sep) { lin.push(cel); cel = ''; }
    else if (c === '\n') { lin.push(cel); linhas.push(lin); lin = []; cel = ''; }
    else if (c !== '\r') cel += c; }
  if (cel || lin.length) { lin.push(cel); linhas.push(lin); }
  return linhas;
}
// Acha a linha de cabeçalho sozinho, mesmo com título ou linhas em branco acima dela.
function montar(matriz){
  let melhor = null;
  matriz.slice(0,20).forEach((lin,i) => { const mapa = {}; lin.forEach((h,c) => { const k = semAcento(h).trim(); for (const campo of CAMPOS) if (!(campo in mapa) && APELIDOS[campo].includes(k)) { mapa[campo] = c; break; } });
    const n = Object.keys(mapa).length; if (!melhor || n > melhor.n) melhor = {i, mapa, n}; });
  if (!melhor || melhor.n < 3 || !('Título' in melhor.mapa || 'Name' in melhor.mapa)) return null;
  const regs = matriz.slice(melhor.i+1).map(lin => normalizar(Object.fromEntries(CAMPOS.map(c => [c, melhor.mapa[c] === undefined ? '' : lin[melhor.mapa[c]] ?? ''])))).filter(r => r.Name || r['Título']);
  return {regs, faltam:CAMPOS.filter(c => !(c in melhor.mapa)), n:melhor.n};
}
function normalizar(r){
  const o = {}; CAMPOS.forEach(c => o[c] = String(r[c] ?? '').trim());
  o['Aprovação'] = lerData(r['Aprovação']); o.Vencimento = lerData(r.Vencimento);
  if (!o.Vencimento && o['Aprovação'] && +o.Validade > 0) o.Vencimento = isoDe(dia(o['Aprovação']) + +o.Validade);
  return o;
}
function comparar(novos){
  const at = new Map(E.base.map(r => [r.id,r])), nv = new Map(novos.map(r => [r.id,r]));
  return {novos:novos.filter(r => !at.has(r.id)), ausentes:E.base.filter(r => !nv.has(r.id)),
    mudados:novos.filter(r => at.has(r.id)).map(r => ({r, campos:CAMPOS.filter(c => String(r[c]) !== String(at.get(r.id)[c] ?? ''))})).filter(m => m.campos.length)};
}
