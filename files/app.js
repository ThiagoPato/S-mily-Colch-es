/* Sâmilly Colchões — storefront + admin */
const CONFIG={
  whatsapp:"5599984973676",
  supabaseUrl:"",
  supabaseKey:"",
  adminSenha:"samilly123",
  endereco:"Av. Tocantins, em frente à Ótica Popular • Porto Franco - MA",
  horario:"Seg a Sex, 08:00 às 18:00 • Sáb, 08:00 às 12:00",
  instagram:"colchoes_samilly",
  bannerPadrao:"Ofertas especiais Sâmilly"
};

const PAGE=document.body.dataset.page||"loja";
const sb=CONFIG.supabaseUrl&&CONFIG.supabaseKey&&window.supabase?window.supabase.createClient(CONFIG.supabaseUrl,CONFIG.supabaseKey):null;
const DEMO_KEY="samilly_demo_v3";
let produtos=[];
let cfg={bf:true,banner:""};
let sessaoOk=false;
let busca="";
let categoria="Todas";
let adminAba="dashboard";

const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const brl=v=>Number(v||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const zapProduto=(p,valor,prefixo="Olá! Tenho interesse")=>`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(`${prefixo} no produto: ${p.nome} (${brl(valor)})`)}`;
const zapLoja=()=>`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent("Olá! Gostaria de mais informações sobre os produtos da Sâmilly Colchões.")}`;
const categorias=()=>[...new Set(produtos.map(p=>p.categoria).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"pt-BR"));

const SEED={
  produtos:[
    {id:"1",nome:"Colchão Ortopédico Queen",categoria:"Colchões",descricao:"Molas ensacadas e conforto para o dia a dia.",preco:1290,preco_promo:990,foto:"",disponivel:true,destaque_bf:true},
    {id:"2",nome:"Sofá Retrátil 3 Lugares",categoria:"Sofás",descricao:"Tecido suede, assento retrátil e reclinável.",preco:2490,preco_promo:1990,foto:"",disponivel:true,destaque_bf:true},
    {id:"3",nome:"Cabeceira Estofada Casal",categoria:"Cabeceiras",descricao:"Acabamento sofisticado para o quarto.",preco:690,preco_promo:null,foto:"",disponivel:true,destaque_bf:false},
    {id:"4",nome:"Jogo de Cama Algodão",categoria:"Cama e banho",descricao:"Kit completo com lençol e fronhas.",preco:249,preco_promo:179,foto:"",disponivel:false,destaque_bf:false},
    {id:"5",nome:"Tapete Felpudo 2x1,5m",categoria:"Tapetes",descricao:"Maciez e cor para a sala.",preco:159,preco_promo:null,foto:"",disponivel:true,destaque_bf:false}
  ],
  cfg:{bf:true,banner:""}
};

function normalizarProduto(p){
  return {...p,
    id:p.id??String(Date.now()),
    preco:Number(p.preco||0),
    preco_promo:p.preco_promo===""||p.preco_promo==null?null:Number(p.preco_promo),
    disponivel:p.disponivel!==false,
    destaque_bf:!!p.destaque_bf
  };
}

async function carregar(){
  try{
    if(sb){
      const [p,c]=await Promise.all([
        sb.from("produtos").select("*").order("created_at",{ascending:false}),
        sb.from("config").select("*").eq("id",1).maybeSingle()
      ]);
      if(p.error) throw new Error("Tabela produtos: "+p.error.message);
      produtos=(p.data||[]).map(normalizarProduto);
      if(c.error) throw new Error("Tabela config: "+c.error.message);
      if(c.data) cfg={bf:c.data.bf!==false,banner:c.data.banner||""};
    }else{
      const s=JSON.parse(localStorage.getItem(DEMO_KEY)||"null")||SEED;
      produtos=(s.produtos||[]).map(normalizarProduto);
      cfg={bf:s.cfg?.bf!==false,banner:s.cfg?.banner||""};
    }
  }catch(err){
    console.error(err);
    showToast("Não foi possível carregar os dados. "+(err.message||"Verifique a conexão."),"error");
    throw err;
  }
}

function gravarDemo(){if(!sb)localStorage.setItem(DEMO_KEY,JSON.stringify({produtos,cfg}));}

async function salvarProduto(p){
  const {id,created_at,updated_at,...resto}=p;
  if(sb){
    const res=id?await sb.from("produtos").update(resto).eq("id",id):await sb.from("produtos").insert(resto);
    if(res.error)throw res.error;
  }else{
    if(id)produtos=produtos.map(x=>x.id==id?{...x,...resto,id}:x);
    else produtos.unshift({...resto,id:String(Date.now())});
    gravarDemo();
  }
  await carregar();
}

async function excluirProduto(id){
  if(sb){const {error}=await sb.from("produtos").delete().eq("id",id);if(error)throw error}
  else{produtos=produtos.filter(x=>x.id!=id);gravarDemo()}
  await carregar();
}

async function salvarCfg(novo){
  cfg={...cfg,...novo};
  if(sb){
    const {error}=await sb.from("config").upsert({id:1,bf:cfg.bf,banner:cfg.banner||""});
    if(error)throw error;
  }else gravarDemo();
}

function redimensionar(file){
  return new Promise((res,rej)=>{
    const img=new Image(),url=URL.createObjectURL(file);
    img.onload=()=>{
      const r=Math.min(1,1200/Math.max(img.width,img.height)),c=document.createElement("canvas");
      c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
      c.toBlob(b=>b?res(b):rej(new Error("Falha ao processar a imagem")),"image/jpeg",.86);
    };
    img.onerror=()=>rej(new Error("Arquivo de imagem inválido"));
    img.src=url;
  });
}

async function enviarFoto(file){
  const blob=await redimensionar(file);
  if(sb){
    const nome=`${Date.now()}_${Math.random().toString(36).slice(2,9)}.jpg`;
    const {error}=await sb.storage.from("produtos").upload(nome,blob,{contentType:"image/jpeg",upsert:false});
    if(error)throw error;
    const {data}=sb.storage.from("produtos").getPublicUrl(nome);
    return data.publicUrl;
  }
  return new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(blob)});
}

async function verificarSessao(){
  if(sb){const {data}=await sb.auth.getSession();sessaoOk=!!data.session}
}

async function entrar(email,senha){
  if(sb){
    const {error}=await sb.auth.signInWithPassword({email,password:senha});
    if(error)throw new Error("E-mail ou senha inválidos.");
  }else if(senha!==CONFIG.adminSenha)throw new Error("Senha incorreta.");
  sessaoOk=true;
}

async function sair(){if(sb)await sb.auth.signOut();sessaoOk=false}

function showToast(msg,type="ok"){
  let box=$("toast");
  if(!box){document.body.insertAdjacentHTML("beforeend",'<div id="toast"></div>');box=$("toast")}
  box.className="toast "+type;box.textContent=msg;box.classList.add("show");
  clearTimeout(window.__toast);window.__toast=setTimeout(()=>box.classList.remove("show"),3500);
}

function cardLoja(p,i=0){
  const foto=p.foto?`<img src="${esc(p.foto)}" alt="${esc(p.nome)}" loading="lazy">`:`<span class="sem-foto">${esc((p.nome||"?").charAt(0))}</span>`;
  const promo=p.preco_promo&&p.preco_promo<p.preco;
  const valor=promo?p.preco_promo:p.preco;
  const botao=p.disponivel?`<a class="btn-compra" href="${zapProduto(p,valor)}" target="_blank" rel="noopener">Falar no WhatsApp</a>`:`<span class="btn-indisp">Indisponível no momento</span>`;
  return `<article class="prod ${p.disponivel?"":"off"}" style="animation-delay:${Math.min(i*45,300)}ms">
    ${promo?'<span class="badge">OFERTA</span>':""}
    <div class="prod-foto">${foto}</div>
    <div class="prod-info"><h3>${esc(p.nome)}</h3><p class="desc">${esc(p.descricao||"")}</p>
    <div class="preco">${brl(valor)} ${promo?'<span class="preco-label">à vista</span>':""}</div>${promo?`<small class="de">de ${brl(p.preco)}</small>`:""}${botao}</div>
  </article>`;
}

function cardBF(p,i=0){
  const promo=p.preco_promo&&p.preco_promo<p.preco,valor=promo?p.preco_promo:p.preco;
  const pct=promo?Math.round((1-p.preco_promo/p.preco)*100):0;
  const foto=p.foto?`<img src="${esc(p.foto)}" alt="${esc(p.nome)}" loading="lazy">`:`<span class="sem-foto">${esc((p.nome||"?").charAt(0))}</span>`;
  const botao=p.disponivel?`<a class="btn-compra" href="${zapProduto(p,valor,"Black Friday! Quero garantir")}" target="_blank" rel="noopener">Garantir oferta</a>`:`<span class="btn-indisp">Esgotado</span>`;
  return `<article class="prod bf ${p.disponivel?"":"off"}" style="animation-delay:${Math.min(i*45,300)}ms">${pct?`<span class="badge">-${pct}%</span>`:""}
    <div class="prod-foto">${foto}</div><div class="prod-info"><h3>${esc(p.nome)}</h3><p class="desc">${esc(p.descricao||"")}</p>
    <div>${promo?`<span class="de">${brl(p.preco)}</span>`:""}<span class="por">${brl(valor)}</span></div>${botao}</div></article>`;
}

function cabecalhoHTML(){
  if(PAGE==="bf")return `<header class="topo bf-top"><div class="wrap topo-linha"><a class="logo" href="index.html"><span class="logo-nome">SÂMILLY</span><span class="logo-sub">COLCHÕES</span></a><a class="voltar" href="index.html">← Voltar para a loja</a></div></header>`;
  const cats=categorias().map(c=>`<button data-cat="${esc(c)}" class="${categoria===c?"ativo":""}">${esc(c)}</button>`).join("");
  return `<header class="topo"><div class="wrap topo-linha">
    <a class="logo" href="index.html"><span class="logo-nome">SÂMILLY</span><span class="logo-sub">COLCHÕES</span></a>
    <input class="busca" id="busca" type="search" aria-label="Buscar produtos" placeholder="Buscar colchões, sofás, tapetes..." value="${esc(busca)}">
    <a class="btn-zap" href="${zapLoja()}" target="_blank" rel="noopener">Fale conosco</a>
  </div><nav class="menu"><div class="wrap"><button data-cat="Todas" class="${categoria==="Todas"?"ativo":""}">Todos</button>${cats}${cfg.bf?'<a class="link-bf" href="blackfriday.html">Ofertas</a>':""}</div></nav></header>`;
}

function conteudoLoja(){
  return `<section class="hero"><div class="wrap"><p class="hero-kicker">Fabricação própria • Porto Franco - MA</p>
  <h1>Conforto que transforma sua casa.</h1><p>Colchões, sofás, cabeceiras e muito mais. Escolha seu produto e fale direto com a Sâmilly pelo WhatsApp.</p>
  <div class="hero-actions"><a class="btn-hero" href="#grade">Explorar produtos</a><a class="btn-outline" href="${zapLoja()}" target="_blank" rel="noopener">Tirar uma dúvida</a></div></div></section>
  <div class="faixa"><div class="wrap"><div class="faixa-item"><strong>✓</strong><div><strong>Fabricação própria</strong><span>Qualidade e cuidado em Porto Franco</span></div></div>
  <div class="faixa-item"><strong>✓</strong><div><strong>Atendimento direto</strong><span>Converse com a nossa equipe</span></div></div>
  <div class="faixa-item"><strong>✓</strong><div><strong>Compra fácil</strong><span>Escolha e finalize pelo WhatsApp</span></div></div></div></div>
  <div class="wrap"><section class="secao"><div class="secao-head"><div><h2 class="secao-titulo">${categoria==="Todas"?"Nossos produtos":esc(categoria)}</h2><p class="secao-sub">Encontre o conforto ideal para você.</p></div></div>
  <div class="filtro-pills"><button class="pill ${categoria==="Todas"?"ativo":""}" data-cat="Todas">Todos</button>${categorias().map(c=>`<button class="pill ${categoria===c?"ativo":""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
  <div class="grid" id="grade"></div></section>
  ${cfg.bf?'<section class="promo"><div><strong>Ofertas especiais da Sâmilly</strong><p>Confira os produtos selecionados e fale com a loja antes que acabem.</p></div><a href="blackfriday.html">Ver ofertas</a></section>':""}</div>`;
}

function conteudoBF(){
  const titulo=cfg.banner||CONFIG.bannerPadrao;
  if(!cfg.bf)return `<section class="bf-hero"><div class="wrap"><span class="bf-kicker">Sâmilly Colchões</span><h1>Campanha encerrada</h1><p>As ofertas especiais não estão ativas no momento.</p></div></section><div class="bf-aviso"><p>Volte para a loja para conhecer todos os produtos.</p><p><a href="index.html">← Voltar para a loja</a></p></div>`;
  return `<section class="bf-hero"><div class="wrap"><span class="bf-kicker">Ofertas por tempo limitado</span><h1>${esc(titulo)}</h1><p>Condições especiais em produtos selecionados, enquanto durarem os estoques.</p></div></section><div class="fita"></div>
  <div class="bf-corpo"><div class="wrap"><div class="bf-campanha"><div><strong>Ofertas selecionadas</strong><br><span>Fale com a loja pelo WhatsApp para confirmar disponibilidade.</span></div><a class="btn-hero" href="${zapLoja()}" target="_blank" rel="noopener">Falar com a loja</a></div><div class="grid" id="grade"></div></div></div>`;
}

function rodapeHTML(){
  return `<footer class="rodape"><div class="wrap rodape-grid"><div><h3>Sâmilly Colchões</h3><p>A essência do conforto.</p><p>Fabricação própria em Porto Franco - MA.</p></div>
  <div><h3>Atendimento</h3><p>${esc(CONFIG.endereco)}</p><p>${esc(CONFIG.horario)}</p></div>
  <div><h3>Fale conosco</h3><p><a href="https://instagram.com/${CONFIG.instagram}" target="_blank" rel="noopener">@${CONFIG.instagram}</a></p><p><a href="${zapLoja()}" target="_blank" rel="noopener">WhatsApp</a></p></div></div>
  <div class="wrap rodape-base"><span>© ${new Date().getFullYear()} Sâmilly Colchões</span><a class="admin-link" href="admin.html">Área do lojista</a></div></footer>`;
}

function renderGrade(){
  const grade=$("grade");if(!grade)return;
  if(PAGE==="bf"){const lista=produtos.filter(p=>p.destaque_bf);grade.innerHTML=lista.map(cardBF).join("")||'<p class="vazio">Nenhuma oferta selecionada ainda.</p>';return}
  const termo=busca.trim().toLowerCase();
  const lista=produtos.filter(p=>(categoria==="Todas"||p.categoria===categoria)&&(!termo||`${p.nome} ${p.descricao||""} ${p.categoria||""}`.toLowerCase().includes(termo)));
  grade.innerHTML=lista.map(cardLoja).join("")||'<p class="vazio">Nenhum produto encontrado. Tente outra busca ou categoria.</p>';
}

function renderStore(){
  document.body.classList.toggle("pagina-bf",PAGE==="bf");
  $("cabecalho").innerHTML=cabecalhoHTML();
  $("conteudo").innerHTML=PAGE==="bf"?conteudoBF():conteudoLoja();
  $("rodape").innerHTML=rodapeHTML();
  renderGrade();
  document.title=PAGE==="bf"?`${cfg.banner||CONFIG.bannerPadrao} | Sâmilly Colchões`:"Sâmilly Colchões | Conforto para sua casa";
}

/* Dedicated admin */
function adminLogin(){
  document.body.className="admin-body";
  $("conteudo").innerHTML=`<main class="admin-login"><form class="login-card" id="adminLogin"><div class="admin-brand"><b>SÂMILLY</b><span>COLCHÕES • PAINEL</span></div><h1>Área do lojista</h1><p>Acesse para gerenciar produtos, ofertas e configurações da loja.</p>${!sb?'<div class="aviso">Modo demonstração ativo. As alterações ficam somente neste navegador até o Supabase ser configurado.</div>':""}${sb?'<label>E-mail<input id="aEmail" type="email" autocomplete="username" required></label>':""}<label>Senha<input id="aSenha" type="password" autocomplete="current-password" required></label><div class="erro" id="aErro"></div><button class="btn" style="width:100%;margin-top:8px">Entrar no painel</button><p style="margin-top:15px"><a href="index.html">← Voltar para a loja</a></p></form></main>`;
}

function adminShell(){
  document.body.className="admin-body";
  $("conteudo").innerHTML=`<div class="admin-shell"><aside class="admin-side"><div class="admin-brand"><b>SÂMILLY</b><span>COLCHÕES • PAINEL</span></div>
  <nav class="admin-nav"><button data-admin-tab="dashboard" class="active">Visão geral</button><button data-admin-tab="produtos">Produtos</button><button data-admin-tab="ofertas">Ofertas</button><button data-admin-tab="config">Configurações</button></nav>
  <div style="margin-top:25px;padding:10px"><a href="index.html" style="font-size:.78rem;color:rgba(255,255,255,.65);text-decoration:none">← Ver loja</a></div></aside>
  <main class="admin-main"><header class="admin-top"><div><h1 id="adminTitle">Visão geral</h1><span id="adminStatus"></span></div><button class="btn sec" id="adminSair">Sair</button></header><div class="admin-content" id="adminContent"></div></main></div>`;
  renderAdminAba();
}

function adminStatus(){return `<span class="conn-dot ${sb?"":"off"}"></span>${sb?"Conectado ao Supabase":"Modo demonstração / local"}`}

function renderAdminAba(){
  const title={dashboard:"Visão geral",produtos:"Produtos",ofertas:"Ofertas",config:"Configurações"}[adminAba]||"Painel";
  $("adminTitle").textContent=title;$("adminStatus").innerHTML=adminStatus();
  document.querySelectorAll("[data-admin-tab]").forEach(b=>b.classList.toggle("active",b.dataset.adminTab===adminAba));
  if(adminAba==="dashboard")renderDashboard();if(adminAba==="produtos")renderProdutosAdmin();if(adminAba==="ofertas")renderOfertasAdmin();if(adminAba==="config")renderConfigAdmin();
}

function renderDashboard(){
  const ativos=produtos.filter(p=>p.disponivel).length,ofertas=produtos.filter(p=>p.destaque_bf).length;
  const estoque=produtos.filter(p=>p.preco_promo&&p.preco_promo<p.preco).length;
  $("adminContent").innerHTML=`<div class="admin-grid"><div class="metric"><span>Total de produtos</span><strong>${produtos.length}</strong></div><div class="metric"><span>Disponíveis</span><strong>${ativos}</strong></div><div class="metric"><span>Em oferta</span><strong>${estoque}</strong></div><div class="metric"><span>Selecionados para ofertas</span><strong>${ofertas}</strong></div></div>
  <div class="admin-panel"><div class="admin-panel-head"><h2>Ações rápidas</h2></div><div class="linha"><button class="btn" data-admin-action="novo">+ Novo produto</button><button class="btn sec" data-admin-tab="ofertas">Gerenciar ofertas</button><a class="btn sec" href="index.html" style="text-decoration:none">Abrir loja</a></div></div>
  <div class="admin-panel"><div class="admin-panel-head"><h2>Resumo do catálogo</h2></div><table class="admin-table"><thead><tr><th>Produto</th><th>Categoria</th><th>Preço</th><th>Status</th></tr></thead><tbody>${produtos.slice(0,8).map(p=>`<tr><td>${esc(p.nome)}</td><td>${esc(p.categoria||"—")}</td><td>${brl(p.preco)}</td><td><span class="status ${p.disponivel?"ok":"off"}">${p.disponivel?"Disponível":"Indisponível"}</span></td></tr>`).join("")||'<tr><td colspan="4">Nenhum produto cadastrado.</td></tr>'}</tbody></table></div>`;
}

function renderProdutosAdmin(){
  $("adminContent").innerHTML=`<div class="admin-panel"><div class="admin-panel-head"><div><h2>Catálogo</h2><span style="font-size:.78rem;color:var(--muted)">Edite preços, fotos, categorias e disponibilidade.</span></div><button class="btn" data-admin-action="novo">+ Novo produto</button></div>
  <div id="adminLista">${produtos.map((p,i)=>adminItem(p,i)).join("")||'<p style="color:var(--muted)">Nenhum produto cadastrado.</p>'}</div></div>`;
}

function adminItem(p,i){
  return `<div class="item"><div style="width:60px;height:60px;flex-shrink:0;border-radius:10px;overflow:hidden;background:#f3f3f7;display:grid;place-items:center">${p.foto?`<img src="${esc(p.foto)}" alt="" style="width:100%;height:100%;object-fit:contain">`:`<b style="color:#b8bbcb;font-size:1.5rem">${esc((p.nome||"?").charAt(0))}</b>`}</div>
  <div class="item-txt"><strong>${esc(p.nome)}</strong><small>${esc(p.categoria||"Sem categoria")} • ${brl(p.preco)}${p.preco_promo?" → "+brl(p.preco_promo):""}</small><div class="chips"><label><input type="checkbox" data-quick="disp" data-id="${p.id}" ${p.disponivel?"checked":""}> Disponível</label><label><input type="checkbox" data-quick="bf" data-id="${p.id}" ${p.destaque_bf?"checked":""}> Oferta</label></div></div>
  <div class="item-btns"><button data-edit="${p.id}">Editar</button><button class="perigo" data-delete="${p.id}">Excluir</button></div></div>`;
}

function productForm(p=null){
  $("adminContent").insertAdjacentHTML("beforeend",`<div class="overlay on" id="productOverlay"><form class="modal" id="productForm"><div class="modal-topo"><h2>${p?"Editar produto":"Novo produto"}</h2><button type="button" class="btn sec" data-close-product>Fechar</button></div>
  <input type="hidden" id="fId" value="${esc(p?.id||"")}"><input type="hidden" id="fFotoAtual" value="${esc(p?.foto||"")}" />
  <label>Nome<input id="fNome" maxlength="80" required value="${esc(p?.nome||"")}"></label>
  <label>Categoria<input id="fCat" list="listaCats" maxlength="40" value="${esc(p?.categoria||"")}"></label><datalist id="listaCats">${categorias().map(c=>`<option value="${esc(c)}">`).join("")}</datalist>
  <label>Descrição<textarea id="fDesc" rows="3" maxlength="220">${esc(p?.descricao||"")}</textarea></label>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label>Preço<input id="fPreco" type="number" min="0" step=".01" required value="${p?.preco??""}"></label><label>Preço promocional<input id="fPromo" type="number" min="0" step=".01" value="${p?.preco_promo??""}"></label></div>
  <label>Imagem do produto<input id="fotoArq" type="file" accept="image/*" capture="environment"></label><img id="prevFoto" src="${esc(p?.foto||"")}" alt="" style="${p?.foto?"display:block":""}">
  <label class="chk"><input id="fDisp" type="checkbox" ${p?.disponivel!==false?"checked":""}> Disponível para venda</label><label class="chk"><input id="fBf" type="checkbox" ${p?.destaque_bf?"checked":""}> Mostrar na página de ofertas</label>
  <div class="erro" id="formErro"></div><div class="linha"><button class="btn" id="saveProduct">Salvar produto</button><button type="button" class="btn sec" data-close-product>Cancelar</button></div></form></div>`);
}

function renderOfertasAdmin(){
  const selected=produtos.filter(p=>p.destaque_bf);
  $("adminContent").innerHTML=`<div class="admin-panel"><div class="admin-panel-head"><div><h2>Campanha de ofertas</h2><span style="font-size:.78rem;color:var(--muted)">A mesma identidade visual da loja agora é usada na página de campanha.</span></div><span class="status ${cfg.bf?"ok":"off"}">${cfg.bf?"Ativa":"Inativa"}</span></div>
  <label class="chk"><input type="checkbox" id="admBfToggle" ${cfg.bf?"checked":""}> Publicar página de ofertas</label>
  <label>Título da campanha<input id="admBanner" maxlength="80" value="${esc(cfg.banner||"")}"></label>
  <button class="btn" id="saveCampaign">Salvar campanha</button></div>
  <div class="admin-panel"><div class="admin-panel-head"><h2>Produtos em destaque (${selected.length})</h2></div>${produtos.map(p=>`<label class="chk" style="padding:8px 0;border-bottom:1px solid var(--line)"><input type="checkbox" data-offer-id="${p.id}" ${p.destaque_bf?"checked":""}> <span style="flex:1">${esc(p.nome)}</span><strong>${p.preco_promo&&p.preco_promo<p.preco?brl(p.preco_promo):brl(p.preco)}</strong></label>`).join("")||"<p>Nenhum produto.</p>"}</div>`;
}

function renderConfigAdmin(){
  $("adminContent").innerHTML=`<div class="admin-panel"><div class="admin-panel-head"><h2>Informações da loja</h2></div><p style="font-size:.82rem;color:var(--muted)">Estas informações estão no código atual e podem ser alteradas em CONFIG no arquivo app.js.</p>
  <div class="aviso"><strong>Conexão:</strong> ${sb?"Supabase configurado e conectado.":"Supabase ainda não configurado; o painel está em modo demonstração."}<br>Para produção, configure URL, chave anon, Auth, tabela <code>produtos</code>, tabela <code>config</code> e Storage <code>produtos</code>.</div>
  <div class="linha"><button class="btn sec" id="testConnection">Testar conexão agora</button><a class="btn sec" href="index.html" style="text-decoration:none">Ver site</a></div><div id="connectionResult" style="margin-top:10px"></div></div>
  <div class="admin-panel"><div class="admin-panel-head"><h2>Boas práticas</h2></div><ul style="color:var(--muted);font-size:.82rem;line-height:1.8"><li>Use imagens leves e preferencialmente em JPG/WebP.</li><li>Não coloque chave de serviço do Supabase no navegador; somente a chave anon/public.</li><li>Ative RLS no Supabase e permita escrita apenas para usuários autenticados.</li></ul></div>`;
}

async function testarConexao(){
  const box=$("connectionResult");if(!sb){box.innerHTML='<div class="aviso">Modo demonstração: CONFIG.supabaseUrl e CONFIG.supabaseKey estão vazios.</div>';return}
  box.innerHTML='<div class="aviso">Testando Supabase...</div>';
  try{const {error}=await sb.from("produtos").select("id").limit(1);if(error)throw error;box.innerHTML='<div class="success">Conexão com o Supabase e leitura da tabela produtos funcionando.</div>'}
  catch(e){box.innerHTML=`<div class="erro">Falha: ${esc(e.message||e)}. Confira URL/chave, tabela, RLS e conexão do projeto.</div>`}
}

function closeProduct(){const x=$("productOverlay");if(x)x.remove()}

document.addEventListener("click",async e=>{
  const t=e.target;
  const cat=t.closest("[data-cat]");if(cat&&PAGE!=="admin"){categoria=cat.dataset.cat;renderStore();return}
  if(t.dataset.adminTab){adminAba=t.dataset.adminTab;renderAdminAba();return}
  if(t.dataset.adminAction==="novo"){productForm();return}
  if(t.dataset.edit){productForm(produtos.find(p=>p.id==t.dataset.edit));return}
  if(t.dataset.delete){
    if(!confirm("Excluir este produto? Essa ação não pode ser desfeita."))return;
    try{await excluirProduto(t.dataset.delete);renderAdminAba();showToast("Produto excluído.")}catch(err){showToast("Erro ao excluir: "+err.message,"error")}return
  }
  if(t.dataset.closeProduct!==undefined){closeProduct();return}
  if(t.id==="adminSair"){await sair();adminLogin();return}
  if(t.id==="saveCampaign"){
    try{
      await salvarCfg({bf:$("admBfToggle").checked,banner:$("admBanner").value.trim()});
      const checks=[...document.querySelectorAll("[data-offer-id]")];
      for(const c of checks){const p=produtos.find(x=>x.id==c.dataset.offerId);if(p&&p.destaque_bf!==c.checked)await salvarProduto({...p,destaque_bf:c.checked})}
      renderAdminAba();showToast("Campanha atualizada.");
    }catch(err){showToast("Erro ao salvar campanha: "+err.message,"error")}return
  }
  if(t.id==="testConnection"){testarConexao();return}
});

document.addEventListener("input",e=>{if(e.target.id==="busca"){busca=e.target.value;renderGrade()}});
document.addEventListener("change",async e=>{
  const t=e.target;
  if(t.id==="fotoArq"){const f=t.files[0];if(f){$("prevFoto").src=URL.createObjectURL(f);$("prevFoto").style.display="block"}return}
  if(t.dataset.quick){
    const p=produtos.find(x=>x.id==t.dataset.id);if(!p)return;
    try{await salvarProduto({...p,[t.dataset.quick==="disp"?"disponibile":"destaque_bf"]:t.checked})}catch(err){showToast("Erro: "+err.message,"error");return}
    if(t.dataset.quick==="disp")await salvarProduto({...p,disponivel:t.checked});
    renderAdminAba();
  }
});

document.addEventListener("submit",async e=>{
  e.preventDefault();const form=e.target;
  if(form.id==="adminLogin"){
    const err=$("aErro");err.textContent="";
    try{await entrar(sb?$("aEmail").value.trim():"",$("aSenha").value);await carregar();adminShell()}catch(ex){err.textContent=ex.message||"Não foi possível entrar."}return
  }
  if(form.id==="productForm"){
    const btn=$("saveProduct"),err=$("formErro");btn.disabled=true;btn.textContent="Salvando...";err.textContent="";
    try{
      let foto=$("fFotoAtual").value;const arq=$("fotoArq").files[0];if(arq)foto=await enviarFoto(arq);
      const promo=$("fPromo").value.trim();
      await salvarProduto({id:$("fId").value||undefined,nome:$("fNome").value.trim(),categoria:$("fCat").value.trim()||null,descricao:$("fDesc").value.trim(),preco:Number($("fPreco").value),preco_promo:promo?Number(promo):null,foto,disponivel:$("fDisp").checked,destaque_bf:$("fBf").checked});
      closeProduct();renderAdminAba();showToast("Produto salvo com sucesso.");
    }catch(ex){err.textContent="Erro ao salvar: "+(ex.message||ex)}finally{btn.disabled=false;btn.textContent="Salvar produto"}
  }
});

async function init(){
  if(PAGE==="admin"){
    await verificarSessao();
    if(sessaoOk){try{await carregar();adminShell()}catch{adminLogin()}}else adminLogin();
    return
  }
  try{await carregar();renderStore()}catch{renderStore()}
}

init();
