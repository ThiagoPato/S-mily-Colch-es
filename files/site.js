(function(){
"use strict";
/* Sâmilly — navegação multipágina e experiência visual */
const SITE_NAV={
 whatsapp:"5599984973676",
 endereco:"Lojas em Campestre do Maranhão - MA e Porto Franco - MA",
 horario:"Seg a Sex, 08:00 às 18:00 • Sáb, 08:00 às 12:00",
 instagram:"colchoes_samilly"
};
const SITE_PAGE=document.body.dataset.page||"loja";
const KEY="samilly_demo_v4";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const brl=v=>Number(v||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const siteFallbackImage=p=>{const c=(p.categoria||"").toLowerCase();if(c.includes("sof"))return "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=85";if(c.includes("cama")||c.includes("banho"))return "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=85";if(c.includes("tapete"))return "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85";return "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=85"};
const wa=t=>`https://wa.me/${SITE_NAV.whatsapp}?text=${encodeURIComponent(t)}`;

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

const seed={
 produtos:[
  {id:"1",nome:"Colchão Ortopédico Queen",categoria:"Colchões",descricao:"Molas ensacadas e conforto para o dia a dia.",preco:1290,preco_promo:990,foto:"",disponivel:true,destaque_bf:true},
  {id:"2",nome:"Sofá Retrátil 3 Lugares",categoria:"Sofás",descricao:"Tecido suede, assento retrátil e reclinável.",preco:2490,preco_promo:1990,foto:"",disponivel:true,destaque_bf:true},
  {id:"3",nome:"Cabeceira Estofada Casal",categoria:"Cabeceiras",descricao:"Acabamento sofisticado para o quarto.",preco:690,preco_promo:null,foto:"",disponivel:true,destaque_bf:false},
  {id:"4",nome:"Jogo de Cama Algodão",categoria:"Cama e banho",descricao:"Kit completo para deixar o quarto mais confortável.",preco:249,preco_promo:179,foto:"",disponivel:false,destaque_bf:false},
  {id:"5",nome:"Tapete Felpudo 2x1,5m",categoria:"Tapetes",descricao:"Maciez e acabamento para a sala.",preco:159,preco_promo:null,foto:"",disponivel:true,destaque_bf:false}
 ],
 cfg:{bf:true,banner:"Ofertas especiais Sâmilly"}
};
let state={...seed};
try{state=JSON.parse(localStorage.getItem(KEY)||"null")||seed}catch(e){}

const products=()=>Array.isArray(state.produtos)?state.produtos:seed.produtos;
const categories=()=>[...new Set(products().map(p=>p.categoria).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
const currentCategory=()=>new URLSearchParams(location.search).get("categoria")||"Todas";

function header(){
 const active=SITE_PAGE==="loja"?"inicio":SITE_PAGE;
 return `<header class="site-header"><div class="header-main wrap">
  <a class="brand" href="index.html" aria-label="Sâmilly Colchões"><b>SÂMILLY</b><small>COLCHÕES</small></a>
  <div class="header-search"><span>⌕</span><input id="siteSearch" type="search" placeholder="O que você está procurando?"></div>
  <a class="header-whatsapp" href="contato.html"><span>Atendimento</span><b>Fale conosco</b></a>
 </div>
 <nav class="category-nav"><div class="wrap">
  <a href="index.html" class="${active==="inicio"?"selected":""}">Início</a>
  <a href="catalogo.html" class="${active==="catalogo"?"selected":""}">Produtos</a>
  <a href="ofertas.html" class="${active==="ofertas"?"selected":""}">Ofertas</a>
  <a href="sobre.html" class="${active==="sobre"?"selected":""}">A Sâmilly</a>
  <a href="atendimento.html" class="${active==="atendimento"?"selected":""}">Nossas lojas</a>
  <a href="fabrica.html" class="${active==="fabrica"?"selected":""}">Fabricação</a>
  <a href="lojas.html" class="${active==="lojas"?"selected":""}">Localização</a>
  <a href="contato.html" class="${active==="contato"?"selected":""}">Fale conosco</a>
 </div></nav></header>`;
}
function footer(){
 return `<footer class="footer"><div class="wrap footer-grid">
  <div><a class="brand footer-brand" href="index.html"><b>SÂMILLY</b><small>COLCHÕES</small></a><p>Conforto, qualidade e atendimento próximo para transformar sua casa.</p></div>
  <div><h4>Atendimento</h4><p>${esc(SITE_NAV.endereco)}</p><p>${esc(SITE_NAV.horario)}</p></div>
  <div><h4>Fale conosco</h4><p><a href="contato.html">Contato</a></p><p><a href="https://instagram.com/${SITE_NAV.instagram}" target="_blank" rel="noopener">@${esc(SITE_NAV.instagram)}</a></p></div>
 </div><div class="wrap footer-bottom"><span>© ${new Date().getFullYear()} Sâmilly Colchões</span><a href="admin.html">Área do lojista</a></div></footer>`;
}
function showProductDetails(p){
 const promo=p.preco_promo&&p.preco_promo<p.preco,value=promo?p.preco_promo:p.preco;
 const media=p.video?("<div class=\"product-detail-video\"><video src=\""+esc(p.video)+"\" controls playsinline preload=\"metadata\"></video></div>"):"";
 const image=p.foto?("<img class=\"product-detail-image\" src=\""+esc(p.foto)+"\" alt=\""+esc(p.nome)+"\">"):"";
 $("productDetailOverlay")?.remove();
 document.body.insertAdjacentHTML("beforeend","<div class=\"modal-layer product-detail-overlay\" id=\"productDetailOverlay\"><section class=\"product-detail-modal\"><div class=\"product-detail-head\"><div><span>"+esc(p.categoria||"Produto")+"</span><h2>"+esc(p.nome)+"</h2></div><button class=\"close-btn\" type=\"button\" data-close-product-detail>×</button></div>"+media+image+"<p>"+esc(p.descricao||"")+"</p><strong>"+brl(value)+"</strong><p><a class=\"primary-btn\" href=\""+wa("Olá! Tenho interesse no produto "+p.nome+", no valor de "+brl(value)+".")+" \" target=\"_blank\">Consultar pelo WhatsApp →</a></p></section></div>");
}
function card(p,i=0){
 const promo=p.preco_promo&&p.preco_promo<p.preco;
 const value=promo?p.preco_promo:p.preco;
 const pct=promo?Math.round((1-p.preco_promo/p.preco)*100):0;
 const image=`<img class="${p.foto?"":"editorial-fallback"}" src="${esc(p.foto||siteFallbackImage(p))}" alt="${esc(p.nome)}" loading="lazy">`;
 return `<article class="product-card" style="--delay:${Math.min(i*45,220)}ms"><div class="product-image">${promo?`<span class="discount">-${pct}%</span>`:""}${image}</div><div class="product-body"><span class="product-category">${esc(p.categoria||"Produto")}</span><h3>${esc(p.nome)}</h3><p>${esc(p.descricao||"")}</p><div class="product-price">${promo?`<del>${brl(p.preco)}</del>`:""}<strong>${brl(value)}</strong></div><button class="product-details-btn" type="button" data-product-detail-id="${esc(p.id)}">Ver mais informações ↗</button>${p.disponivel?`<a class="product-cta" href="${wa(`Olá! Tenho interesse no produto ${p.nome}, no valor de ${brl(value)}.`)}" target="_blank" rel="noopener">Consultar pelo WhatsApp <span>→</span></a>`:'<span class="product-unavailable">Indisponível no momento</span>'}</div></article>`;
}
function catalogMarkup(list){
 return list.length?list.map(card).join(""):'<div class="empty-state">Não encontramos produtos para sua busca.</div>';
}
let pageContent={};
async function loadPageContent(){
 try{
  const local=JSON.parse(localStorage.getItem(KEY)||"null");
  pageContent=local?.cfg?.conteudo||{};
 }catch(e){}
 try{
  if(window.supabase){
   const client=window.supabase.createClient("https://kudqwapylbtwmyfkzcsp.supabase.co","sb_publishable_-UXAFeJrixAEBw33D9ejMA_k9ITR9Mu");
   const [{data,error},{data:productRows,error:productError}]=await Promise.all([client.from("config").select("conteudo").eq("id",1).maybeSingle(),client.from("produtos").select("*").order("created_at",{ascending:false})]);
   if(!error&&data?.conteudo)pageContent=data.conteudo;
   if(!productError&&Array.isArray(productRows))state.produtos=productRows;
  }
 }catch(e){console.warn("Não foi possível carregar conteúdo institucional",e)}
 state.produtos=nomesDemoProdutos(state.produtos||[]);
}
const storeData=()=>pageContent.lojas||{};
const factoryData=()=>pageContent.fabrica||{};
const storeAddress=(store,city)=>store.endereco||city;
const mapEmbed=(address)=>"https://www.google.com/maps?q="+encodeURIComponent(address)+"&output=embed";
function storeCard(store,city,icon){
 const address=storeAddress(store,city),map=/^https?:\/\//i.test(store.mapa||"")?store.mapa:("https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(address));
 return `<article class="location-card"><div class="location-card-icon"><i data-lucide="${icon}"></i></div><div><span class="eyebrow dark">Nossa unidade</span><h2>${esc(store.nome||("Sâmilly Colchões — "+city))}</h2><p class="location-address">${esc(address)}</p><p>${esc(store.horario||"Consulte o horário de atendimento pelo WhatsApp.")}</p><a class="primary-btn" href="${esc(map)}" target="_blank" rel="noopener">Ver no Google Maps <span>↗</span></a></div></article>`;
}
function renderAtendimento(){
 renderHeaderFooter();const l=storeData(),a=l.campestre||{},b=l.porto||{};
 $("conteudo").innerHTML=`<main><section class="page-hero"><div class="wrap"><span class="eyebrow dark">Atendimento próximo</span><h1>Estamos prontos para receber você.</h1><p>Conheça nossas unidades em Campestre do Maranhão e Porto Franco. Escolha a loja mais conveniente e fale diretamente com nossa equipe.</p></div></section><section class="section wrap"><div class="location-grid">${storeCard(a,"Campestre do Maranhão — MA","store")}${storeCard(b,"Porto Franco — MA","map-pin")}</div><div class="institutional-cta"><h2>Precisa de ajuda para escolher?</h2><p>Converse com a equipe da Sâmilly pelo WhatsApp.</p><a class="primary-btn" href="${wa("Olá! Gostaria de falar com a equipe da Sâmilly.")}" target="_blank" rel="noopener">Falar pelo WhatsApp <span>→</span></a></div></section></main>`;window.lucide?.createIcons?.();
}
function renderFabrica(){
 renderHeaderFooter();const f=factoryData(),imgs=Array.isArray(f.imagens)?f.imagens:[];
 $("conteudo").innerHTML=`<main><section class="page-hero"><div class="wrap"><span class="eyebrow dark">Fabricação própria</span><h1>${esc(f.titulo||"Conheça nossa fabricação")}</h1><p>${esc(f.descricao||"Nossa fabricação própria fica em Campestre do Maranhão. Conheça um pouco do processo e da estrutura da Sâmilly.")}</p></div></section><section class="section wrap"><div class="factory-gallery">${imgs.map((src,i)=>`<figure><img src="${esc(src)}" alt="Imagem da fábrica Sâmilly ${i+1}" loading="lazy"></figure>`).join("")||'<div class="factory-empty"><i data-lucide="images"></i><h2>Em breve, imagens da nossa fábrica</h2><p>As fotos serão adicionadas pela equipe da Sâmilly.</p></div>'}</div><div class="institutional-cta"><h2>Produção em Campestre do Maranhão</h2><p>Fabricação própria e atendimento nas lojas de Campestre do Maranhão e Porto Franco.</p><a class="primary-btn" href="atendimento.html">Conheça nossas lojas <span>→</span></a></div></section></main>`;window.lucide?.createIcons?.();
}
function renderLojas(){
 renderHeaderFooter();const l=storeData(),a=l.campestre||{},b=l.porto||{},addrA=storeAddress(a,"Campestre do Maranhão — MA"),addrB=storeAddress(b,"Porto Franco — MA");
 $("conteudo").innerHTML=`<main><section class="page-hero"><div class="wrap"><span class="eyebrow dark">Estamos por perto</span><h1>Encontre a Sâmilly.</h1><p>Veja onde estão nossas duas unidades e trace sua rota até a loja mais próxima.</p></div></section><section class="section wrap"><div class="location-grid">${storeCard(a,"Campestre do Maranhão — MA","map-pin")}${storeCard(b,"Porto Franco — MA","map-pin")}</div><div class="map-section"><div class="section-heading"><div><span class="eyebrow dark">Localização</span><h2>Nossas unidades no mapa</h2><p>Selecione o mapa da loja desejada para abrir a rota no Google Maps.</p></div></div><div class="map-frame map-overview"><h3>Campestre do Maranhão ↔ Porto Franco</h3><iframe title="Mapa com as duas regiões atendidas pela Sâmilly Colchões" src="https://www.google.com/maps?output=embed&amp;saddr=${encodeURIComponent(addrA)}&amp;daddr=${encodeURIComponent(addrB)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe><p class="map-caption">O mapa apresenta o trajeto entre as duas unidades. Para navegar até uma loja, use o botão “Ver no Google Maps” no cartão correspondente.</p></div></div></section></main>`;window.lucide?.createIcons?.();
}
function renderHeaderFooter(){ $("cabecalho").innerHTML=header(); $("rodape").innerHTML=footer(); }
function renderCatalogo(){
 renderHeaderFooter();
 const cat=currentCategory();
 $("conteudo").innerHTML=`<main><section class="page-hero"><div class="wrap"><span class="eyebrow dark">Catálogo</span><h1>Produtos para sua casa</h1><p>Explore a coleção da Sâmilly e encontre a opção certa para cada ambiente.</p></div></section><section class="section wrap"><div class="catalog-toolbar"><div><span class="eyebrow dark">Encontre o que procura</span><h2>Nosso catálogo</h2></div><div class="catalog-search"><span>⌕</span><input id="catalogSearch" type="search" placeholder="Buscar produto..."></div></div><div class="mobile-filter"><button class="mobile-filter-toggle" id="mobileFilterToggle" type="button" aria-expanded="false" aria-controls="catalogFilters"><span>Filtrar por categoria</span><span class="mobile-filter-icon">＋</span></button><div class="filter-row" id="catalogFilters"><a class="filter-chip ${cat==="Todas"?"active":""}" href="catalogo.html">Todos</a>${categories().map(c=>`<a class="filter-chip ${cat===c?"active":""}" href="catalogo.html?categoria=${encodeURIComponent(c)}">${esc(c)}</a>`).join("")}</div></div><div class="product-grid" id="catalogGrid"></div></section></main>`;
 const draw=()=>{const q=($("catalogSearch")?.value||"").toLowerCase().trim();const list=products().filter(p=>p.disponivel&&(cat==="Todas"||p.categoria===cat)&&(!q||`${p.nome} ${p.descricao||""} ${p.categoria||""}`.toLowerCase().includes(q)));$("catalogGrid").innerHTML=catalogMarkup(list)};
 $("catalogSearch").addEventListener("input",draw);draw();
}
function renderOfertas(){
 renderHeaderFooter();
 const list=state.cfg?.bf===false?[]:products().filter(p=>p.destaque_bf&&p.disponivel);
 $("conteudo").innerHTML=`<main><section class="page-hero"><div class="wrap"><span class="eyebrow dark">Seleção especial</span><h1>Ofertas da Sâmilly</h1><p>${esc(state.cfg?.banner||"Condições especiais em produtos selecionados.")}</p></div></section><section class="section wrap"><div class="product-grid" id="offersGrid">${catalogMarkup(list)}</div></section></main>`;
}
function renderSobre(){
 renderHeaderFooter();
 $("conteudo").innerHTML=`<main><section class="page-hero"><div class="wrap"><span class="eyebrow dark">A Sâmilly</span><h1>Conforto sem complicação.</h1><p>Com fabricação própria em Campestre do Maranhão e lojas em Campestre do Maranhão e Porto Franco, você encontra produtos para sua casa e atendimento próximo.</p></div></section><section class="about-section"><div class="wrap about-grid"><div><span class="eyebrow dark">Nossa proposta</span><h2>Escolha com calma. Compre com confiança.</h2><p>A Sâmilly Colchões conta com fabricação própria em Campestre do Maranhão e lojas em Campestre do Maranhão e Porto Franco, unindo produtos selecionados e atendimento próximo.</p><a class="primary-btn" href="contato.html">Fale conosco <span>→</span></a></div><div class="about-card"><b>Campestre do Maranhão e Porto Franco — MA</b><span>${esc(SITE_NAV.endereco)}<br><br>${esc(SITE_NAV.horario)}</span></div></div></section></main>`;
}
function renderContato(){
 renderHeaderFooter();
 $("conteudo").innerHTML=`<main><section class="page-hero"><div class="wrap"><span class="eyebrow dark">Atendimento</span><h1>Fale conosco</h1><p>Escolha o canal que preferir. Nossa equipe está pronta para ajudar.</p></div></section><section class="section wrap contact-page"><div class="contact-grid"><a class="contact-card contact-whatsapp" href="${wa("Olá! Gostaria de conhecer os produtos da Sâmilly Colchões.")}" target="_blank" rel="noopener"><span class="contact-icon">WA</span><div><small>WhatsApp</small><h2>Converse com a loja</h2><p>Tire dúvidas, consulte produtos e confirme disponibilidade diretamente com a equipe.</p><strong>Enviar mensagem →</strong></div></a><a class="contact-card" href="https://instagram.com/${SITE_NAV.instagram}" target="_blank" rel="noopener"><span class="contact-icon">@</span><div><small>Instagram</small><h2>@${esc(SITE_NAV.instagram)}</h2><p>Acompanhe novidades, produtos e ofertas da Sâmilly.</p><strong>Ver Instagram →</strong></div></a></div><div class="contact-info"><div><span>Endereço</span><strong>${esc(SITE_NAV.endereco)}</strong></div><div><span>Horário</span><strong>${esc(SITE_NAV.horario)}</strong></div></div></section></main>`;
}
function enhanceHome(){
 $("cabecalho").innerHTML=header();$("rodape").innerHTML=footer();
 document.querySelectorAll('a[href="#produtos"]').forEach(a=>{a.href="catalogo.html"});
 document.querySelectorAll('a[href="#ofertas"]').forEach(a=>{a.href="ofertas.html"});
 document.querySelectorAll('a[href="#sobre"]').forEach(a=>{a.href="sobre.html"});
 document.querySelectorAll('.text-btn').forEach(a=>{a.href="contato.html";a.removeAttribute("target")});
}
function loaderDone(){const x=$("pageLoader");if(!x)return;requestAnimationFrame(()=>setTimeout(()=>{x.classList.add("hidden");setTimeout(()=>x.remove(),260)},430));}
document.addEventListener("keydown",e=>{
 if(e.key==="Escape")document.querySelector("#productDetailOverlay")?.remove();
});
document.addEventListener("click",e=>{const filterToggle=e.target.closest("#mobileFilterToggle");if(filterToggle){const panel=$("catalogFilters"),expanded=filterToggle.getAttribute("aria-expanded")==="true";filterToggle.setAttribute("aria-expanded",String(!expanded));panel?.classList.toggle("is-open",!expanded);filterToggle.querySelector(".mobile-filter-icon").textContent=expanded?"＋":"−";return}const d=e.target.closest("[data-product-detail-id]");if(d){const p=products().find(x=>String(x.id)===String(d.dataset.productDetailId));if(p)showProductDetails(p);return}if(e.target.closest("[data-close-product-detail]")||e.target.id==="productDetailOverlay")$("productDetailOverlay")?.remove()});
function initSite(){
 if(SITE_PAGE==="catalogo")renderCatalogo();
 else if(SITE_PAGE==="ofertas")renderOfertas();
 else if(SITE_PAGE==="sobre")renderSobre();
 else if(SITE_PAGE==="contato")renderContato();
 else if(SITE_PAGE==="atendimento")renderAtendimento();
 else if(SITE_PAGE==="fabrica")renderFabrica();
 else if(SITE_PAGE==="lojas")renderLojas();
 else enhanceHome();
 loaderDone();
}
setTimeout(async()=>{try{await loadPageContent();initSite()}catch(error){console.error('Falha ao iniciar a navegação:',error);loaderDone()}},0);

})();
