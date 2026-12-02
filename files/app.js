/* Sâmilly Colchões — experiência da loja e painel administrativo */
const CONFIG={
  whatsapp:"5599984973676",
  supabaseUrl:"https://kudqwapylbtwmyfkzcsp.supabase.co",
  supabaseKey:"sb_publishable_-UXAFeJrixAEBw33D9ejMA_k9ITR9Mu",
  endereco:"Lojas em Campestre do Maranhão - MA e Porto Franco - MA",
  horario:"Seg a Sex, 08:00 às 18:00 • Sáb, 08:00 às 12:00",
  instagram:"colchoes_samilly"
};
const PAGE=document.body.dataset.page||"loja";
const sb=CONFIG.supabaseUrl&&CONFIG.supabaseKey&&window.supabase?window.supabase.createClient(CONFIG.supabaseUrl,CONFIG.supabaseKey):null;
const DEMO_KEY="samilly_demo_v4";
let produtos=[],categorias=[],cfg={bf:true,banner:"Ofertas especiais Sâmilly",conteudo:{}},sessaoOk=false;
let busca="",categoria="Todas",adminAba="dashboard";

const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const brl=v=>Number(v||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const cats=()=>[...new Set([...categorias,...produtos.map(p=>p.categoria).filter(Boolean)])].sort((a,b)=>a.localeCompare(b,"pt-BR"));
const wa=(text)=>`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
const productFallbackImage=p=>{const c=(p.categoria||"").toLowerCase();if(c.includes("sof"))return "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=85";if(c.includes("cama")||c.includes("banho"))return "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=85";if(c.includes("tapete"))return "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85";return "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=85"};
const refreshAdminIcons=()=>{if(window.lucide?.createIcons)window.lucide.createIcons({attrs:{"stroke-width":1.8}})};
const zapProduto=(p,valor)=>wa(`Olá! Tenho interesse no produto ${p.nome}, no valor de ${brl(valor)}.`);
const zapLoja=()=>wa("Olá! Gostaria de conhecer os produtos da Sâmilly Colchões.");
const seed={produtos:[
{id:"1",nome:"Colchão Ortopédico Queen",categoria:"Colchões",descricao:"Molas ensacadas e conforto para o dia a dia.",preco:1290,preco_promo:990,foto:"",disponivel:true,destaque_bf:true},
{id:"2",nome:"Sofá Retrátil 3 Lugares",categoria:"Sofás",descricao:"Tecido suede, assento retrátil e reclinável.",preco:2490,preco_promo:1990,foto:"",disponivel:true,destaque_bf:true},
{id:"3",nome:"Cabeceira Estofada Casal",categoria:"Cabeceiras",descricao:"Acabamento sofisticado para o quarto.",preco:690,preco_promo:null,foto:"",disponivel:true,destaque_bf:false},
{id:"4",nome:"Jogo de Cama Algodão",categoria:"Cama e banho",descricao:"Kit completo para deixar o quarto mais confortável.",preco:249,preco_promo:179,foto:"",disponivel:false,destaque_bf:false},
{id:"5",nome:"Tapete Felpudo 2x1,5m",categoria:"Tapetes",descricao:"Maciez e acabamento para a sala.",preco:159,preco_promo:null,foto:"",disponivel:true,destaque_bf:false}
],cfg:{bf:true,banner:"Ofertas especiais Sâmilly"}};


function nomesDemoProdutos(lista){
 const contadores={};
 return lista.map(p=>{
  const categoria=String(p.categoria||"").toLocaleLowerCase("pt-BR");
  let base="Produto";
  if(categoria.includes("colch"))base="Colchão Modelo";
  else if(categoria.includes("sof"))base="Sofá Modelo";
  else if(categoria.includes("cabece"))base="Cabeceira Modelo";
  else if(categoria.includes("cama")||categoria.includes("banho"))base="Jogo de Cama Modelo";
  else if(categoria.includes("tapete"))base="Tapete Decorativo Modelo";
  const numero=(contadores[base]||0)+1;contadores[base]=numero;
  return {...p,nome:base+" "+String(numero).padStart(2,"0")};
 });
}

const normalizar=p=>({...p,id:p.id??String(Date.now()),preco:Number(p.preco||0),preco_promo:p.preco_promo===""||p.preco_promo==null?null:Number(p.preco_promo),disponivel:p.disponivel!==false,destaque_bf:!!p.destaque_bf});

async function carregar(){
 if(sb){
  const [p,c]=await Promise.all([sb.from("produtos").select("*").order("created_at",{ascending:false}),sb.from("config").select("*").eq("id",1).maybeSingle()]);
  if(p.error)throw p.error;if(c.error)throw c.error;
  produtos=nomesDemoProdutos((p.data||[]).map(normalizar));if(c.data){cfg={bf:c.data.bf!==false,banner:c.data.banner||"Ofertas especiais Sâmilly",conteudo:c.data.conteudo||{}};categorias=Array.isArray(c.data.categorias)?c.data.categorias:[]}else categorias=[];categorias=[...new Set([...categorias,...produtos.map(x=>x.categoria).filter(Boolean)])];
 }else{
  const s=JSON.parse(localStorage.getItem(DEMO_KEY)||"null")||seed;
  produtos=nomesDemoProdutos((s.produtos||[]).map(normalizar));cfg={...seed.cfg,...(s.cfg||{}),conteudo:(s.cfg||{}).conteudo||{}};categorias=[...new Set([...(s.categorias||[]),...produtos.map(x=>x.categoria).filter(Boolean)])];
 }
}
function gravar(){if(!sb)localStorage.setItem(DEMO_KEY,JSON.stringify({produtos,categorias,cfg}))}
async function salvarProduto(p){
 const {id,created_at,updated_at,...data}=p;
 if(sb){const r=id?await sb.from("produtos").update(data).eq("id",id):await sb.from("produtos").insert(data);if(r.error)throw r.error}
 else{if(id)produtos=produtos.map(x=>x.id==id?{...x,...data,id}:x);else produtos.unshift({...data,id:String(Date.now())});gravar()}
 await carregar();
}
async function excluirProduto(id){
 if(sb){const r=await sb.from("produtos").delete().eq("id",id);if(r.error)throw r.error}else{produtos=produtos.filter(p=>p.id!=id);gravar()}
 await carregar();
}
async function salvarCfg(n){cfg={...cfg,...n};if(sb){const r=await sb.from("config").upsert({id:1,bf:cfg.bf,banner:cfg.banner,categorias,conteudo:cfg.conteudo||{}});if(r.error)throw r.error}else gravar()}
async function enviarVideo(file){
 if(!file)return "";
 if(!/^video\/(mp4|webm|ogg)$/.test(file.type))throw new Error("Formato inválido. Use MP4, WebM ou OGG.");
 if(file.size>50*1024*1024)throw new Error("O vídeo deve ter no máximo 50 MB.");
 if(sb){const ext=(file.name.split(".").pop()||"mp4").toLowerCase().replace(/[^a-z0-9]/g,"");const name="videos/"+Date.now()+"_"+Math.random().toString(36).slice(2,8)+"."+ext;const u=await sb.storage.from("produtos").upload(name,file,{contentType:file.type});if(u.error)throw u.error;return sb.storage.from("produtos").getPublicUrl(name).data.publicUrl}
 return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error("Falha ao ler vídeo"));reader.readAsDataURL(file)});
}
async function enviarFoto(file){
 const blob=await new Promise((res,rej)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const r=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=img.width*r;c.height=img.height*r;c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);c.toBlob(b=>b?res(b):rej(new Error("Falha ao processar imagem")),"image/jpeg",.86)};img.onerror=()=>rej(new Error("Imagem inválida"));img.src=url});
 if(sb){const name=`${Date.now()}_${Math.random().toString(36).slice(2,8)}.jpg`;const u=await sb.storage.from("produtos").upload(name,blob,{contentType:"image/jpeg"});if(u.error)throw u.error;return sb.storage.from("produtos").getPublicUrl(name).data.publicUrl}
 return await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(blob)});
}
async function verificarSessao(){sessaoOk=false;if(!sb)return;const r=await sb.auth.getSession();if(r.error)throw r.error;sessaoOk=!!r.data.session}
async function entrar(email,senha){if(!sb)throw new Error("Serviço de autenticação indisponível.");const r=await sb.auth.signInWithPassword({email,password:senha});if(r.error)throw new Error("E-mail ou senha inválidos.");sessaoOk=true}
async function sair(){if(sb)await sb.auth.signOut();sessaoOk=false}
function toast(msg,type="ok"){let x=$("toast");if(!x){document.body.insertAdjacentHTML("beforeend",'<div id="toast"></div>');x=$("toast")}x.textContent=msg;x.className="toast "+type+" show";clearTimeout(window.__toast);window.__toast=setTimeout(()=>x.classList.remove("show"),3200)}

function productDetails(p){
 const value=p.preco_promo&&p.preco_promo<p.preco?p.preco_promo:p.preco;
 const gallery=[];
 if(p.foto)gallery.push({type:"image",src:p.foto,label:"Foto do produto"});
 if(p.video)gallery.push({type:"video",src:p.video,label:"Vídeo do produto"});
 const renderStage=item=>item.type==="video"
  ?"<video src=\""+esc(item.src)+"\" controls playsinline preload=\"metadata\"></video>"
  :"<img src=\""+esc(item.src)+"\" alt=\""+esc(p.nome)+"\">";
 const stage=gallery.length
  ?"<div class=\"product-gallery-stage\" id=\"productGalleryStage\">"+renderStage(gallery[0])+"</div>"
  :"<div class=\"product-gallery-empty\">Imagem do produto não disponível</div>";
 const thumbs=gallery.length>1
  ?"<div class=\"product-gallery-thumbs\" aria-label=\"Selecionar mídia do produto\">"+gallery.map((item,i)=>"<button type=\"button\" class=\"product-gallery-thumb "+(i===0?"active":"")+"\" data-gallery-src=\""+esc(item.src)+"\" data-gallery-type=\""+item.type+"\" aria-label=\""+item.label+"\">"+(item.type==="video"?"<span class=\"gallery-video-thumb\"><video src=\""+esc(item.src)+"#t=0.1\" muted playsinline preload=\"metadata\"></video><i>▶</i></span>":"<img src=\""+esc(item.src)+"\" alt=\"\">")+"</button>").join("")+"</div>"
  :"";
 $("productDetailOverlay")?.remove();
 document.body.insertAdjacentHTML("beforeend","<div class=\"modal-layer product-detail-overlay\" id=\"productDetailOverlay\"><section class=\"product-detail-modal\"><div class=\"product-detail-head\"><div><span>"+esc(p.categoria||"Produto")+"</span><h2>"+esc(p.nome)+"</h2></div><button class=\"close-btn\" type=\"button\" data-close-product-detail>×</button></div><div class=\"product-gallery\">"+stage+thumbs+"</div><p>"+esc(p.descricao||"")+"</p><strong>"+brl(value)+"</strong><p><a class=\"primary-btn\" href=\""+zapProduto(p,value)+"\" target=\"_blank\">Consultar pelo WhatsApp →</a></p></section></div>");
}
function productCard(p,offer=false,i=0){
 const promo=p.preco_promo&&p.preco_promo<p.preco,valor=promo?p.preco_promo:p.preco,pct=promo?Math.round((1-p.preco_promo/p.preco)*100):0;
 const img=`<img class="${p.foto?"":"editorial-fallback"}" src="${esc(p.foto||productFallbackImage(p))}" alt="${esc(p.nome)}" loading="lazy">`;
 return `<article class="product-card" style="--delay:${Math.min(i*45,250)}ms">
   <div class="product-image">${promo?'<span class="discount">-'+pct+'%</span>':""}${img}</div>
   <div class="product-body"><span class="product-category">${esc(p.categoria||"Produto")}</span><h3>${esc(p.nome)}</h3><p>${esc(p.descricao||"")}</p>
   <div class="product-price">${promo?'<del>'+brl(p.preco)+'</del>':""}<strong>${brl(valor)}</strong></div>
   <button class="product-details-btn" type="button" data-product-details="${esc(p.id)}">Ver mais informações ↗</button>
   ${p.disponivel?`<a class="product-cta" href="${zapProduto(p,valor)}" target="_blank" rel="noopener">Consultar pelo WhatsApp <span>→</span></a>`:'<span class="product-unavailable">Indisponível no momento</span>'}
   </div></article>`;
}
function header(){
 const nav=cats().map(c=>`<button data-cat="${esc(c)}" class="${categoria===c?"selected":""}">${esc(c)}</button>`).join("");
 return `<header class="site-header"><div class="header-main wrap">
  <a class="brand" href="index.html" aria-label="Sâmilly Colchões"><b>SÂMILLY</b><small>COLCHÕES</small></a>
  <div class="header-search"><span>⌕</span><input id="busca" type="search" placeholder="O que você está procurando?" value="${esc(busca)}"></div>
  <a class="header-whatsapp" href="${zapLoja()}" target="_blank" rel="noopener"><span>WhatsApp</span><b>Fale conosco</b></a>
 </div>
 <nav class="category-nav"><div class="wrap"><button data-cat="Todas" class="${categoria==="Todas"?"selected":""}">Todos</button>${nav}<button data-scroll="ofertas">Ofertas</button><button data-scroll="sobre">A Sâmilly</button></div></nav>
 </header>`;
}
function footer(){return `<footer class="footer"><div class="wrap footer-grid"><div><a class="brand footer-brand" href="index.html"><b>SÂMILLY</b><small>COLCHÕES</small></a><p>Conforto, qualidade e atendimento próximo para transformar sua casa.</p></div><div><h4>Atendimento</h4><p>${esc(CONFIG.endereco)}</p><p>${esc(CONFIG.horario)}</p></div><div><h4>Fale conosco</h4><p><a href="${zapLoja()}" target="_blank">WhatsApp</a></p><p><a href="https://instagram.com/${CONFIG.instagram}" target="_blank">@${esc(CONFIG.instagram)}</a></p></div></div><div class="wrap footer-bottom"><span>© ${new Date().getFullYear()} Sâmilly Colchões</span><a href="admin.html">Área do lojista</a></div></footer>`}

function renderHome(){
 const ofertas=produtos.filter(p=>p.destaque_bf&&p.disponivel);
 $("cabecalho").innerHTML=header();
 $("conteudo").innerHTML=`
 <main>
 <section class="hero"><div class="wrap hero-grid"><div><span class="eyebrow">Sâmilly Colchões • Porto Franco</span><h1>Seu descanso merece o melhor.</h1><p>Colchões, sofás, cabeceiras e produtos para deixar sua casa mais confortável.</p><div class="hero-actions"><a class="primary-btn" href="#produtos">Ver produtos <span>→</span></a><a class="text-btn" href="${zapLoja()}" target="_blank">Falar com a loja</a></div></div><div class="hero-visual"><img src="https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=90" alt="Quarto aconchegante com cama e decoração contemporânea"><div class="hero-visual-caption"><span>CONFORTO PARA SUA CASA</span><strong>Escolha com calma.</strong></div></div></div></section>
 <section class="trust-section"><div class="wrap trust-grid"><a class="trust-card" href="atendimento.html"><span class="trust-icon"><i data-lucide="messages-square"></i></span><div><strong>Atendimento próximo</strong><small>Conheça nossas lojas e canais de atendimento.</small></div><span class="trust-arrow">↗</span></a><a class="trust-card" href="fabrica.html"><span class="trust-icon"><i data-lucide="factory"></i></span><div><strong>Fabricação própria</strong><small>Veja de perto onde tudo começa.</small></div><span class="trust-arrow">↗</span></a><a class="trust-card" href="lojas.html"><span class="trust-icon"><i data-lucide="map-pinned"></i></span><div><strong>Estamos por perto</strong><small>Encontre nossas unidades no mapa.</small></div><span class="trust-arrow">↗</span></a></div></section>
 <section class="section wrap" id="produtos"><div class="section-heading"><div><span class="eyebrow dark">Conheça a coleção</span><h2>Nossos produtos</h2><p>Encontre o que precisa para sua casa.</p></div></div>
 <div class="filter-row"><button class="filter-chip ${categoria==="Todas"?"active":""}" data-cat="Todas">Todos</button>${cats().map(c=>`<button class="filter-chip ${categoria===c?"active":""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div><div class="product-grid" id="grade"></div></section>
 ${ofertas.length?'<section class="offer-section" id="ofertas"><div class="wrap"><div class="offer-heading"><div><span class="eyebrow dark">Seleção especial</span><h2>Ofertas da semana</h2><p>Alguns produtos com condições especiais.</p></div><a href="#ofertas" class="outline-btn">Ver ofertas</a></div><div class="product-grid" id="gradeOfertas"></div></div></section>':""}
 <section class="about-section" id="sobre"><div class="wrap about-grid"><div><span class="eyebrow dark">A Sâmilly</span><h2>Conforto sem complicação.</h2><p>Com fabricação própria em Campestre do Maranhão e lojas em Campestre do Maranhão e Porto Franco, a Sâmilly une produção, variedade e atendimento próximo para ajudar você a escolher.</p><a class="primary-btn" href="${zapLoja()}" target="_blank">Fale com a gente <span>→</span></a></div><div class="about-card"><b>Campestre do Maranhão e Porto Franco — MA</b><span>Fabricação própria em Campestre do Maranhão, com atendimento nas duas lojas.</span></div></div></section>
 </main>`;
 renderGrade();document.getElementById("rodape").innerHTML=footer();refreshAdminIcons();
}
function renderGrade(){
 const termo=busca.trim().toLowerCase(),lista=produtos.filter(p=>(categoria==="Todas"||p.categoria===categoria)&&(!termo||`${p.nome} ${p.descricao||""} ${p.categoria||""}`.toLowerCase().includes(termo)));
 $("grade").innerHTML=lista.length?lista.map((p,i)=>productCard(p,false,i)).join(""):'<div class="empty-state">Não encontramos produtos para sua busca.</div>';
 const go=$("gradeOfertas");if(go){const o=produtos.filter(p=>p.destaque_bf&&p.disponivel);go.innerHTML=o.map((p,i)=>productCard(p,true,i)).join("")}
}
function scrollToSection(id){const x=$(id);if(x)x.scrollIntoView({behavior:"smooth",block:"start"})}

function adminLogin(){
 document.body.className="admin-body";
 if(!sb){
  $("conteudo").innerHTML=`<main class="admin-login"><section class="login-card"><a class="admin-login-brand" href="index.html"><b>SÂMILLY</b><span>COLCHÕES</span></a><h1>Painel indisponível</h1><p>Não foi possível conectar ao serviço de autenticação. O acesso administrativo foi bloqueado por segurança. Tente novamente mais tarde.</p><div class="admin-warning">Nenhum modo de acesso local está habilitado.</div><a class="back-link" href="index.html">← Voltar para a loja</a></section></main>`;
  return;
 }
 $("conteudo").innerHTML=`<main class="admin-login"><form class="login-card" id="adminLogin"><a class="admin-login-brand" href="index.html"><b>SÂMILLY</b><span>COLCHÕES</span></a><h1>Entrar no painel</h1><p>Gerencie o catálogo e as ofertas da loja.</p><label>E-mail<input id="aEmail" type="email" required autocomplete="username"></label><label>Senha<div class="password-input-wrap"><input id="aSenha" type="password" required autocomplete="current-password"><button class="password-toggle" id="togglePassword" type="button" aria-label="Mostrar senha" aria-pressed="false"><i data-lucide="eye"></i></button></div></label><div class="form-error" id="aErro"></div><button class="primary-btn full">Entrar <span>→</span></button><a class="back-link" href="index.html">← Voltar para a loja</a></form></main>`;
 refreshAdminIcons();
}
function adminShell(){
 if(!sb||!sessaoOk){adminLogin();return}
 document.body.className="admin-body";$("conteudo").innerHTML=`<div class="admin-shell"><aside class="admin-sidebar"><a class="admin-logo" href="index.html"><b>SÂMILLY</b><span>COLCHÕES</span></a><div class="sidebar-label">MENU PRINCIPAL</div><nav><button data-admin-tab="dashboard" class="active"><i data-lucide="layout-dashboard"></i><span>Visão geral</span></button><button data-admin-tab="produtos"><i data-lucide="package"></i><span>Produtos</span></button><button data-admin-tab="ofertas"><i data-lucide="tags"></i><span>Ofertas</span></button><button data-admin-tab="categorias"><i data-lucide="layers"></i><span>Categorias</span></button><button data-admin-tab="conteudo"><i data-lucide="panels-top-left"></i><span>Páginas do site</span></button><button data-admin-tab="config"><i data-lucide="sliders-horizontal"></i><span>Configurações</span></button></nav><div class="sidebar-bottom"><a href="index.html"><i data-lucide="store"></i><span>Ver loja</span></a><button id="adminSair"><i data-lucide="log-out"></i><span>Sair</span></button></div></aside><main class="admin-main"><header class="admin-header"><div><span class="admin-overline">PAINEL DA LOJA</span><h1 id="adminTitle">Visão geral</h1></div><div id="adminStatus"></div></header><div class="admin-content" id="adminContent"></div></main></div>`;
 renderAdminAba();refreshAdminIcons();
}
function adminStatus() {return `<span class="connection"><i class="${sb?"online":"offline"}"></i>${sb?"Conectado":"Modo local"}</span>`}
function renderAdminAba(){
 const title={dashboard:"Visão geral",produtos:"Produtos",ofertas:"Ofertas",categorias:"Categorias",conteudo:"Páginas do site",config:"Configurações"}[adminAba];
 $("adminTitle").textContent=title;$("adminStatus").innerHTML=adminStatus();
 document.querySelectorAll("[data-admin-tab]").forEach(x=>x.classList.toggle("active",x.dataset.adminTab===adminAba));
 const c=$("adminContent");c.classList.remove("admin-enter");void c.offsetWidth;c.classList.add("admin-enter");
 if(adminAba==="dashboard")dashboard();else if(adminAba==="produtos")produtosAdmin();else if(adminAba==="ofertas")ofertasAdmin();else if(adminAba==="categorias")categoriasAdmin();else if(adminAba==="conteudo")conteudoAdmin();else configAdmin();
 refreshAdminIcons();
}
function dashboard(){
 const promo=produtos.filter(p=>p.preco_promo&&p.preco_promo<p.preco).length;
 $("adminContent").innerHTML=`<div class="welcome-row"><div><h2>Olá, vamos cuidar da loja.</h2><p>Gerencie seu catálogo de forma simples e rápida.</p></div><button class="primary-btn" data-admin-action="novo">+ Novo produto</button></div>
 <div class="stats"><div><span>Produtos</span><strong>${produtos.length}</strong><small>no catálogo</small></div><div><span>Disponíveis</span><strong>${produtos.filter(p=>p.disponivel).length}</strong><small>ativos na loja</small></div><div><span>Em promoção</span><strong>${promo}</strong><small>com preço especial</small></div></div>
 <section class="admin-card"><div class="card-heading"><div><h2>Produtos recentes</h2><p>Os últimos itens do catálogo.</p></div><button class="link-btn" data-admin-tab="produtos">Ver todos →</button></div><div class="admin-list">${produtos.slice(0,6).map(adminItem).join("")||'<p class="muted">Nenhum produto cadastrado.</p>'}</div></section>`;
}
function adminItem(p){
 return `<div class="admin-product"><div class="admin-thumb">${p.foto?`<img src="${esc(p.foto)}" alt="">`:"SC"}</div><div class="admin-product-info"><strong>${esc(p.nome)}</strong><span>${esc(p.categoria||"Sem categoria")} · ${brl(p.preco_promo&&p.preco_promo<p.preco?p.preco_promo:p.preco)}</span></div><span class="status ${p.disponivel?"ok":"off"}">${p.disponivel?"Ativo":"Pausado"}</span><div class="admin-product-actions"><button class="icon-btn" data-edit="${esc(p.id)}" aria-label="Editar produto">Editar</button><button class="icon-btn admin-delete-product" data-delete="${esc(p.id)}" aria-label="Excluir produto" title="Excluir produto"><i data-lucide="trash-2"></i><span>Excluir</span></button></div></div>`;
}
function produtosAdmin(){
 $("adminContent").innerHTML=`<div class="page-actions"><div><h2>Produtos</h2><p>Cadastre e organize tudo que aparece na loja.</p></div><button class="primary-btn" data-admin-action="novo">+ Adicionar produto</button></div><section class="admin-card"><div class="admin-toolbar"><span>${produtos.length} produto(s)</span><input id="adminBusca" type="search" placeholder="Buscar produto..."></div><div class="admin-list" id="adminLista">${produtos.map(adminItem).join("")||'<p class="muted">Nenhum produto cadastrado.</p>'}</div></section>`;
}
function ofertasAdmin(){
 $("adminContent").innerHTML=`<div class="page-actions"><div><h2>Ofertas</h2><p>Escolha quais produtos recebem destaque na home.</p></div><span class="campaign-status ${cfg.bf?"active":""}"><i></i>${cfg.bf?"Publicadas":"Ocultas"}</span></div><section class="admin-card"><div class="card-heading"><div><h2>Seleção da home</h2><p>As ofertas aparecem em uma seção normal da página inicial.</p></div></div><label class="switch-row"><input id="admBfToggle" type="checkbox" ${cfg.bf?"checked":""}><span>Mostrar seção de ofertas</span></label><label class="field">Título da seção<input id="admBanner" maxlength="70" value="${esc(cfg.banner||"")}"></label><div class="offer-list">${produtos.map(p=>`<label class="offer-item"><input type="checkbox" data-offer-id="${p.id}" ${p.destaque_bf?"checked":""}><span><b>${esc(p.nome)}</b><small>${esc(p.categoria||"")}</small></span><strong>${brl(p.preco_promo&&p.preco_promo<p.preco?p.preco_promo:p.preco)}</strong></label>`).join("")||'<p class="muted">Cadastre produtos primeiro.</p>'}</div><button class="primary-btn" id="saveCampaign">Salvar alterações</button></section>`;
}
function categoriasAdmin(){
 const lista=cats();
 $("adminContent").innerHTML=`<div class="page-actions"><div><h2>Organize suas categorias</h2><p>Crie, renomeie e remova categorias usadas no catálogo.</p></div><button class="primary-btn" data-category-new>+ Nova categoria</button></div>
 <section class="admin-card category-admin-card"><div class="card-heading"><div><h2>Categorias cadastradas</h2><p>As categorias aparecem nos filtros da loja e no cadastro dos produtos.</p></div><span class="category-count">${lista.length} ${lista.length===1?"categoria":"categorias"}</span></div>
 <div class="category-admin-list">${lista.map(nome=>{const total=produtos.filter(p=>p.categoria===nome).length;return `<article class="category-admin-item"><div class="category-admin-icon"><i data-lucide="folder"></i></div><div class="category-admin-info"><strong>${esc(nome)}</strong><small>${total} ${total===1?"produto vinculado":"produtos vinculados"}</small></div><div class="category-admin-actions"><button class="secondary-btn" data-category-edit="${esc(nome)}"><i data-lucide="pencil"></i><span>Editar</span></button><button class="category-delete-btn" data-category-delete="${esc(nome)}" aria-label="Excluir ${esc(nome)}"><i data-lucide="trash-2"></i></button></div></article>`}).join("")||'<div class="category-empty"><i data-lucide="folder-plus"></i><strong>Nenhuma categoria cadastrada</strong><span>Adicione sua primeira categoria para organizar os produtos.</span></div>'}</div></section>
 <div class="category-tip"><i data-lucide="info"></i><span>Ao excluir uma categoria, os produtos vinculados continuam cadastrados, mas ficam sem categoria.</span></div>`;
}
function categoryForm(nome=""){
 const editando=!!nome;
 document.body.insertAdjacentHTML("beforeend",`<div class="modal-layer" id="categoryOverlay"><form class="category-modal" id="categoryForm">
 <div class="modal-head"><div><span>ORGANIZAÇÃO DO CATÁLOGO</span><h2>${editando?"Editar categoria":"Nova categoria"}</h2><p>${editando?"Altere o nome e mantenha os produtos vinculados.":"Crie uma categoria para organizar os produtos da loja."}</p></div><button type="button" class="close-btn" data-close-category aria-label="Fechar">×</button></div>
 <input type="hidden" id="categoryOldName" value="${esc(nome)}">
 <div class="product-field"><label for="categoryName">Nome da categoria <em>*</em></label><input id="categoryName" type="text" maxlength="40" placeholder="Ex.: Colchões, Sofás, Cabeceiras..." required value="${esc(nome)}" autocomplete="off"></div>
 <div class="form-error" id="categoryError" role="alert"></div>
 <div class="modal-actions"><button type="button" class="secondary-btn" data-close-category>Cancelar</button><button type="submit" class="primary-btn" id="saveCategory">${editando?"Salvar alterações":"Criar categoria"} <span>→</span></button></div>
 </form></div>`);
 const input=$("categoryName");input?.focus();if(input)input.setSelectionRange(input.value.length,input.value.length);
}
async function salvarCategoria(nome,antigo=""){
 const novo=nome.trim();
 if(!novo)throw new Error("Digite um nome para a categoria.");
 const duplicada=cats().some(x=>x.toLocaleLowerCase("pt-BR")===novo.toLocaleLowerCase("pt-BR")&&x!==antigo);
 if(duplicada)throw new Error("Já existe uma categoria com esse nome.");
 if(antigo&&antigo!==novo){
  if(sb){const r=await sb.from("produtos").update({categoria:novo}).eq("categoria",antigo);if(r.error)throw r.error}
  else produtos=produtos.map(p=>p.categoria===antigo?{...p,categoria:novo}:p);
  categorias=categorias.map(x=>x===antigo?novo:x);
 }else if(!antigo&&!categorias.includes(novo))categorias.push(novo);
 categorias=[...new Set(categorias)].sort((a,b)=>a.localeCompare(b,"pt-BR"));
 if(!sb)gravar();
 await salvarCfg({});
 await carregar();
}
async function removerCategoria(nome){
 const vinculados=produtos.filter(p=>p.categoria===nome).length;
 if(!confirm(vinculados?`Excluir "${nome}"? ${vinculados} produto(s) ficarão sem categoria, mas não serão excluídos.`:`Excluir a categoria "${nome}"?`))return;
 if(sb&&vinculados){const r=await sb.from("produtos").update({categoria:null}).eq("categoria",nome);if(r.error)throw r.error}
 else if(vinculados)produtos=produtos.map(p=>p.categoria===nome?{...p,categoria:null}:p);
 categorias=categorias.filter(x=>x!==nome);
 if(!sb)gravar();
 await salvarCfg({});
 await carregar();
 renderAdminAba();
 toast("Categoria excluída.");
}
function conteudoAdmin(){
 const c=cfg.conteudo||{}, lojas=c.lojas||{}, fabrica=c.fabrica||{};
 const camp=lojas.campestre||{},porto=lojas.porto||{};
 $("adminContent").innerHTML=`<div class="page-actions"><div><h2>Conteúdo institucional</h2><p>Edite as informações das lojas, da fábrica e as imagens exibidas nas páginas públicas.</p></div></div>
 <form id="conteudoForm" class="admin-card content-editor">
 <div class="card-heading"><div><h2>Atendimento próximo · Lojas</h2><p>Essas informações aparecem na página de atendimento e no mapa.</p></div></div>
 <div class="content-editor-grid">
 <div class="content-editor-section"><h3>Loja de Campestre do Maranhão</h3>
 <label class="field">Nome exibido<input name="campNome" maxlength="70" value="${esc(camp.nome||"Sâmilly Colchões — Campestre do Maranhão")}"></label>
 <label class="field">Endereço completo<input name="campEndereco" maxlength="180" placeholder="Preencha o endereço da loja" value="${esc(camp.endereco||"")}"></label>
 <label class="field">Horário de atendimento<input name="campHorario" maxlength="100" value="${esc(camp.horario||"Seg a Sex, 08h às 18h · Sáb, 08h às 12h")}"></label>
 <label class="field">Link do Google Maps (opcional)<input name="campMapa" type="url" placeholder="https://maps.google.com/..." value="${esc(camp.mapa||"")}"></label></div>
 <div class="content-editor-section"><h3>Loja de Porto Franco</h3>
 <label class="field">Nome exibido<input name="portoNome" maxlength="70" value="${esc(porto.nome||"Sâmilly Colchões — Porto Franco")}"></label>
 <label class="field">Endereço completo<input name="portoEndereco" maxlength="180" placeholder="Preencha o endereço da loja" value="${esc(porto.endereco||"")}"></label>
 <label class="field">Horário de atendimento<input name="portoHorario" maxlength="100" value="${esc(porto.horario||"Seg a Sex, 08h às 18h · Sáb, 08h às 12h")}"></label>
 <label class="field">Link do Google Maps (opcional)<input name="portoMapa" type="url" placeholder="https://maps.google.com/..." value="${esc(porto.mapa||"")}"></label></div></div>
 <div class="divider"></div><div class="card-heading"><div><h2>Fabricação própria</h2><p>Personalize o texto e adicione fotos da fábrica. Cole uma URL de imagem por linha.</p></div></div>
 <label class="field">Título<input name="fabTitulo" maxlength="90" value="${esc(fabrica.titulo||"Conheça nossa fabricação")}"></label>
 <label class="field">Descrição<textarea name="fabDescricao" rows="3" maxlength="500">${esc(fabrica.descricao||"Nossa fabricação própria fica em Campestre do Maranhão. Conheça um pouco do nosso processo e da estrutura da Sâmilly.")}</textarea></label>
 <label class="field">Adicionar fotos da fábrica<input name="fabArquivos" type="file" accept="image/*" capture="environment" multiple><small>Selecione várias fotos para enviar à galeria.</small></label><label class="field">Imagens já cadastradas — uma URL por linha<textarea name="fabImagens" rows="5" placeholder="https://...">${esc((fabrica.imagens||[]).join("\n"))}</textarea></label>
 <p class="content-editor-note">Dica: envie as fotos para um serviço de hospedagem de imagens e cole aqui os links públicos. Use imagens reais da fábrica.</p>
 <div class="modal-actions"><button class="primary-btn" id="saveContent" type="submit">Salvar conteúdo <span>→</span></button></div>
 </form>
 <div class="category-tip"><i data-lucide="info"></i><span>As páginas públicas usam esses dados. Endereços e links do mapa só serão exibidos quando forem preenchidos pelo lojista; assim evitamos mostrar localizações incorretas.</span></div>`;
}
async function salvarConteudo(form){
 const v=n=>form.elements[n].value.trim();
 const imagens=v("fabImagens").split("\n").map(x=>x.trim()).filter(x=>/^https?:\/\//i.test(x));
 for(const arquivo of [...(form.elements.fabArquivos.files||[])])imagens.push(await enviarFoto(arquivo));
 await salvarCfg({conteudo:{lojas:{
  campestre:{nome:v("campNome"),endereco:v("campEndereco"),horario:v("campHorario"),mapa:v("campMapa")},
  porto:{nome:v("portoNome"),endereco:v("portoEndereco"),horario:v("portoHorario"),mapa:v("portoMapa")}
 },fabrica:{titulo:v("fabTitulo"),descricao:v("fabDescricao"),imagens}}});
 await carregar();
}
function configAdmin(){
 $("adminContent").innerHTML=`<div class="page-actions"><div><h2>Configurações</h2><p>Informações técnicas e conexão do painel.</p></div></div><section class="admin-card"><div class="card-heading"><div><h2>Conexão</h2><p>O painel precisa do Supabase para salvar alterações para todos os dispositivos.</p></div></div><div class="connection-box ${sb?"good":""}"><i></i><div><b>${sb?"Supabase conectado":"Supabase não configurado"}</b><span>${sb?"A loja está usando o banco de dados.":"O site está usando dados locais de demonstração."}</span></div></div><button class="secondary-btn" id="testConnection">Testar conexão</button><div id="connectionResult"></div></section><section class="admin-card"><div class="card-heading"><div><h2>Informações da loja</h2><p>Os dados de contato ficam no arquivo CONFIG do projeto.</p></div></div><div class="info-grid"><div><span>WhatsApp</span><b>${esc(CONFIG.whatsapp)}</b></div><div><span>Instagram</span><b>@${esc(CONFIG.instagram)}</b></div><div><span>Endereço</span><b>${esc(CONFIG.endereco)}</b></div><div><span>Horário</span><b>${esc(CONFIG.horario)}</b></div></div></section>`;
}
function productForm(p=null){
 const fotoAtual=p?.foto||"",videoAtual=p?.video||"";
 document.body.insertAdjacentHTML("beforeend",`<div class="modal-layer" id="productOverlay">
  <form class="product-modal product-modal-clean" id="productForm">
   <div class="modal-head">
    <div><span>CATÁLOGO DE PRODUTOS</span><h2>${p?"Editar produto":"Adicionar produto"}</h2><p>Preencha as informações que serão exibidas na loja.</p></div>
    <button type="button" class="close-btn" data-close-product aria-label="Fechar">×</button>
   </div>
   <input type="hidden" id="fId" value="${esc(p?.id||"")}">
   <input type="hidden" id="fFotoAtual" value="${esc(fotoAtual)}">
   <input type="hidden" id="fVideoAtual" value="${esc(videoAtual)}">
   
   <div class="form-grid product-fields">
    <div class="product-field span-2"><label for="fNome">Nome do produto <em>*</em></label><input id="fNome" type="text" maxlength="80" placeholder="Ex.: Colchão Ortopédico Queen" autocomplete="off" required value="${esc(p?.nome||"")}"><small>Use um nome claro para facilitar a identificação.</small></div>
    <div class="product-field span-2"><label for="fCat">Categoria</label><select id="fCat"><option value="">Sem categoria</option>${cats().map(c=>`<option value="${esc(c)}" ${p?.categoria===c?"selected":""}>${esc(c)}</option>`).join("")}</select><small>Para criar ou editar categorias, use a aba Categorias do painel.</small></div>
    <div class="product-field span-2"><label for="fDesc">Descrição</label><textarea id="fDesc" rows="3" maxlength="220" placeholder="Descreva os detalhes e diferenciais do produto...">${esc(p?.descricao||"")}</textarea><small>Uma descrição curta ajuda o cliente a entender o produto.</small></div>
    <div class="product-field"><label for="fPreco">Preço normal (R$) <em>*</em></label><div class="price-input-wrap"><span>R$</span><input id="fPreco" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0,00" required value="${p?.preco??""}"></div></div>
    <div class="product-field"><label for="fPromo">Preço promocional (R$)</label><div class="price-input-wrap"><span>R$</span><input id="fPromo" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Opcional" value="${p?.preco_promo??""}"></div><small>Deixe vazio se não estiver em promoção.</small></div>
   </div>
   <section class="product-image-upload">
    <div><strong>Foto do produto</strong><p>Escolha uma imagem nítida. JPG, PNG ou WebP.</p></div>
    <div class="upload-options"><label class="upload-button" for="fotoCameraArq"><i data-lucide="camera"></i><span>Tirar foto agora</span><input id="fotoCameraArq" type="file" accept="image/*" capture="environment"></label><label class="upload-button" for="fotoArq"><i data-lucide="images"></i><span>Escolher da galeria</span><input id="fotoArq" type="file" accept="image/*"></label></div>
    <div class="product-preview-wrap"><img id="prevFoto" class="preview-img" src="${esc(fotoAtual)}" alt="Prévia da imagem do produto" style="${fotoAtual?"display:block":"display:none"}"><span id="previewHint" ${fotoAtual?'style="display:none"':""}>A prévia da imagem aparecerá aqui.</span></div>
   </section>
   <section class="product-image-upload product-video-upload"><div><strong>Vídeo do produto (opcional)</strong><p>MP4, WebM ou OGG, até 50 MB.</p></div><div class="upload-options"><label class="upload-button" for="videoCameraArq"><i data-lucide="video"></i><span>Gravar agora</span><input id="videoCameraArq" type="file" accept="video/*" capture="environment"></label><label class="upload-button" for="videoArq"><i data-lucide="folder-open"></i><span>Escolher da galeria</span><input id="videoArq" type="file" accept="video/mp4,video/webm,video/ogg"></label></div><div class="product-preview-wrap video-preview-wrap"><video id="prevVideo" class="preview-video" src="${esc(videoAtual)}" controls playsinline preload="metadata" ${videoAtual?"":"style=\"display:none\""}></video><span id="videoPreviewHint" ${videoAtual?'style="display:none"':""}>Nenhum vídeo selecionado.</span><button type="button" class="secondary-btn" id="removeVideo" ${videoAtual?"":"hidden"}>Remover vídeo</button></div></section>
   <div class="product-options">
    <label class="product-check"><input id="fDisp" type="checkbox" ${p?.disponivel!==false?"checked":""}><span><b>Produto disponível</b><small>Exibir como disponível na loja.</small></span></label>
    <label class="product-check"><input id="fBf" type="checkbox" ${p?.destaque_bf?"checked":""}><span><b>Destacar nas ofertas</b><small>Incluir na seleção de ofertas da página inicial.</small></span></label>
   </div>
   <div class="form-error" id="formErro" role="alert"></div>
   <div class="modal-actions"><button type="button" class="secondary-btn" data-close-product>Cancelar</button><button class="primary-btn" id="saveProduct" type="submit">Salvar produto <span>→</span></button></div>
  </form>
 </div>`);
 refreshAdminIcons();
 const nome=$("fNome");if(nome){nome.focus();nome.setSelectionRange(nome.value.length,nome.value.length)}
}
async function salvarCampanha(){
 await salvarCfg({bf:$("admBfToggle").checked,banner:$("admBanner").value.trim()||"Ofertas especiais Sâmilly"});
 for(const c of document.querySelectorAll("[data-offer-id]")){const p=produtos.find(x=>x.id==c.dataset.offerId);if(p&&p.destaque_bf!==c.checked)await salvarProduto({...p,destaque_bf:c.checked})}
}
async function testConnection(){
 const x=$("connectionResult");if(!sb){x.innerHTML='<div class="admin-warning">Preencha CONFIG.supabaseUrl e CONFIG.supabaseKey no app.js.</div>';return}
 x.innerHTML='<p class="muted">Testando...</p>';try{const r=await sb.from("produtos").select("id").limit(1);if(r.error)throw r.error;x.innerHTML='<div class="connection-success">Conexão funcionando.</div>'}catch(e){x.innerHTML=`<div class="form-error">${esc(e.message)}</div>`}
}

document.addEventListener("click",async e=>{
 const t=e.target.closest("button,a");if(!t)return;
 if(t.id==="togglePassword"){const input=$("aSenha");if(input){const show=input.type==="password";input.type=show?"text":"password";t.setAttribute("aria-pressed",String(show));t.setAttribute("aria-label",show?"Ocultar senha":"Mostrar senha");t.innerHTML=`<i data-lucide="${show?"eye-off":"eye"}"></i>`;refreshAdminIcons()}return}
 if(t.dataset.cat&&PAGE==="loja"){categoria=t.dataset.cat;renderHome();document.querySelector("#produtos")?.scrollIntoView({behavior:"smooth"});return}
 if(t.dataset.scroll){scrollToSection(t.dataset.scroll);return}
 if(t.dataset.adminTab){adminAba=t.dataset.adminTab;renderAdminAba();return}
 if(t.dataset.categoryNew!==undefined){categoryForm();return}
 if(t.dataset.categoryEdit){categoryForm(t.dataset.categoryEdit);return}
 if(t.dataset.categoryDelete){try{await removerCategoria(t.dataset.categoryDelete)}catch(err){toast("Não foi possível excluir: "+err.message,"error")}return}
 if(t.dataset.closeCategory!==undefined){$("categoryOverlay")?.remove();return}
 if(t.dataset.adminAction==="novo"){productForm();return}
 if(t.dataset.edit){productForm(produtos.find(p=>p.id==t.dataset.edit));return}
 if(t.dataset.closeProduct!==undefined){$("productOverlay")?.remove();return}
 if(t.dataset.productDetails){const p=produtos.find(x=>String(x.id)===String(t.dataset.productDetails));if(p)productDetails(p);return}
 if(t.dataset.gallerySrc){const stage=$("productGalleryStage");if(!stage)return;stage.innerHTML=t.dataset.galleryType==="video"?"<video src=\""+esc(t.dataset.gallerySrc)+"\" controls autoplay playsinline preload=\"metadata\"></video>":"<img src=\""+esc(t.dataset.gallerySrc)+"\" alt=\"Mídia do produto\">";document.querySelectorAll(".product-gallery-thumb").forEach(x=>x.classList.toggle("active",x===t));return}
 if(t.dataset.closeProductDetail!==undefined||t.id==="productDetailOverlay"){$("productDetailOverlay")?.remove();return}
 if(t.id==="removeVideo"){$("fVideoAtual").value="";$("videoArq").value="";$("videoCameraArq").value="";$("prevVideo").removeAttribute("src");$("prevVideo").style.display="none";$("videoPreviewHint").style.display="";t.hidden=true;return}
 if(t.dataset.delete){if(confirm("Excluir este produto?"))try{await excluirProduto(t.dataset.delete);renderAdminAba();toast("Produto excluído.")}catch(err){toast("Não foi possível excluir: "+err.message,"error")}return}
 if(t.id==="adminSair"){await sair();adminLogin();return}
 if(t.id==="saveCampaign")try{await salvarCampanha();renderAdminAba();toast("Ofertas atualizadas.")}catch(err){toast("Erro ao salvar: "+err.message,"error")}
 if(t.id==="testConnection")testConnection();
});
document.addEventListener("keydown",e=>{
 if(e.key!=="Escape")return;
 const overlay=document.querySelector("#productOverlay, #categoryOverlay, #productDetailOverlay");
 if(overlay)overlay.remove();
});
document.addEventListener("click",e=>{
 if(!e.target.classList?.contains("modal-layer"))return;
 if(["productOverlay","categoryOverlay","productDetailOverlay"].includes(e.target.id))e.target.remove();
});
document.addEventListener("input",e=>{
 if(e.target.id==="busca"){busca=e.target.value;renderGrade()}
 if(e.target.id==="adminBusca"){const q=e.target.value.toLowerCase();document.querySelectorAll("#adminLista .admin-product").forEach(x=>x.style.display=x.textContent.toLowerCase().includes(q)?"":"none")}
});
document.addEventListener("change",e=>{
 if(["fotoArq","fotoCameraArq"].includes(e.target.id)&&e.target.files[0]){const other=$(e.target.id==="fotoArq"?"fotoCameraArq":"fotoArq");if(other)other.value="";const img=$("prevFoto"),hint=$("previewHint");if(img.dataset.objectUrl)URL.revokeObjectURL(img.dataset.objectUrl);img.dataset.objectUrl=URL.createObjectURL(e.target.files[0]);img.src=img.dataset.objectUrl;img.style.display="block";if(hint)hint.style.display="none"}
 if(["videoArq","videoCameraArq"].includes(e.target.id)&&e.target.files[0]){const other=$(e.target.id==="videoArq"?"videoCameraArq":"videoArq");if(other)other.value="";const v=$("prevVideo");v.src=URL.createObjectURL(e.target.files[0]);v.style.display="block";$("videoPreviewHint").style.display="none";$("removeVideo").hidden=false}
});
document.addEventListener("submit",async e=>{
 e.preventDefault();const f=e.target;
 if(f.id==="adminLogin"){try{await entrar(sb?$("aEmail").value.trim():"",$("aSenha").value);await carregar();adminShell()}catch(err){$("aErro").textContent=err.message}return}
 if(f.id==="categoryForm"){
  const b=$("saveCategory"),err=$("categoryError");b.disabled=true;b.textContent="Salvando...";
  try{await salvarCategoria($("categoryName").value,$("categoryOldName").value);$("categoryOverlay")?.remove();renderAdminAba();toast("Categoria salva com sucesso.")}catch(ex){err.textContent=ex.message||String(ex)}finally{b.disabled=false;b.textContent=$("categoryOldName").value?"Salvar alterações":"Criar categoria"}
  return;
 }
 if(f.id==="conteudoForm"){const b=$("saveContent");b.disabled=true;b.textContent="Salvando...";try{await salvarConteudo(f);renderAdminAba();toast("Conteúdo atualizado.")}catch(ex){toast("Erro ao salvar: "+(ex.message||ex),"error")}finally{b.disabled=false;b.innerHTML='Salvar conteúdo <span>→</span>'}return;}
 if(f.id==="productForm"){
  const b=$("saveProduct"),err=$("formErro");b.disabled=true;b.textContent="Salvando...";
  try{let foto=$("fFotoAtual").value,video=$("fVideoAtual").value;const file=$("fotoArq").files[0]||$("fotoCameraArq").files[0],vf=$("videoArq").files[0]||$("videoCameraArq").files[0];if(file)foto=await enviarFoto(file);if(vf)video=await enviarVideo(vf);await salvarProduto({id:$("fId").value||undefined,nome:$("fNome").value.trim(),categoria:$("fCat").value.trim()||null,descricao:$("fDesc").value.trim(),preco:Number($("fPreco").value),preco_promo:$("fPromo").value.trim()?Number($("fPromo").value):null,foto,video:video||null,disponivel:$("fDisp").checked,destaque_bf:$("fBf").checked});$("productOverlay").remove();renderAdminAba();toast("Produto salvo com sucesso.")}catch(ex){err.textContent=ex.message||String(ex)}finally{b.disabled=false;b.textContent="Salvar produto"}
 }
});
async function init(){
 if(PAGE==="admin"){await verificarSessao();if(sessaoOk){try{await carregar();adminShell()}catch(e){adminLogin()}}else adminLogin();return}
 if(PAGE!=="loja")return;
 try{await carregar()}catch(e){console.error(e)}renderHome();
}
init();
