/* ===== CONFIGURAÇÃO ===== */
const CONFIG = {
  whatsapp: "5599984973676",                 // número da loja, com DDI e DDD
  supabaseUrl: "",                           // ex.: "https://xxxx.supabase.co" (vazio = modo demonstração)
  supabaseKey: "",                           // chave anon/public do Supabase
  adminSenha: "samilly123",                  // usada só no modo demonstração
  endereco: "Av. Tocantins, em frente à Ótica Popular • Porto Franco - MA",
  horario: "Seg a Sex, 08:00 às 18:00 • Sáb, 08:00 às 12:00",
  instagram: "colchoes_samilly",
  bannerPadrao: "Black Friday Sâmilly"
};

/* ===== ESTADO ===== */
const PAGE = document.body.dataset.page || "loja";
const sb = CONFIG.supabaseUrl && window.supabase ? window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey) : null;
const DEMO_KEY = "samilly_demo_v2";
let produtos = [];
let cfg = { bf: false, banner: "" };
let sessaoOk = false;
let busca = "";
let categoria = "Todas";

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const brl = v => Number(v).toLocaleString("pt-BR", {style: "currency", currency: "BRL"});
const zapProduto = (p, valor, prefixo) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(`${prefixo} no produto: ${p.nome} (${brl(valor)})`)}`;
const zapLoja = () => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent("Olá! Gostaria de mais informações.")}`;
const categorias = () => [...new Set(produtos.map(p => p.categoria).filter(Boolean))].sort();

const SEED = {
  produtos: [
    {id:"1", nome:"Colchão Ortopédico Queen", categoria:"Colchões", descricao:"Molas ensacadas, conforto para o dia a dia.", preco:1290, preco_promo:990, foto:"", disponivel:true, destaque_bf:true},
    {id:"2", nome:"Sofá Retrátil 3 Lugares", categoria:"Sofás", descricao:"Tecido suede, assento retrátil e reclinável.", preco:2490, preco_promo:1990, foto:"", disponivel:true, destaque_bf:true},
    {id:"3", nome:"Cabeceira Estofada Casal", categoria:"Cabeceiras", descricao:"Acabamento sofisticado para o quarto.", preco:690, preco_promo:null, foto:"", disponivel:true, destaque_bf:false},
    {id:"4", nome:"Jogo de Cama Algodão", categoria:"Cama e banho", descricao:"Kit completo com lençol e fronhas.", preco:249, preco_promo:179, foto:"", disponivel:false, destaque_bf:false},
    {id:"5", nome:"Tapete Felpudo 2x1,5m", categoria:"Tapetes", descricao:"Maciez e cor para a sala.", preco:159, preco_promo:null, foto:"", disponivel:true, destaque_bf:false}
  ],
  cfg: { bf: true, banner: "" }
};

/* ===== DADOS ===== */
async function carregar() {
  if (sb) {
    const [p, c] = await Promise.all([
      sb.from("produtos").select("*").order("created_at", {ascending: false}),
      sb.from("config").select("*").eq("id", 1).maybeSingle()
    ]);
    produtos = p.data || [];
    if (c.data) cfg = { bf: c.data.bf, banner: c.data.banner || "" };
  } else {
    const s = JSON.parse(localStorage.getItem(DEMO_KEY) || "null") || SEED;
    produtos = s.produtos;
    cfg = { bf: s.cfg.bf, banner: s.cfg.banner || "" };
  }
}

function gravarDemo() {
  if (!sb) localStorage.setItem(DEMO_KEY, JSON.stringify({produtos, cfg}));
}

async function salvarProduto(p) {
  const {id, created_at, ...resto} = p;
  if (sb) {
    const res = id
      ? await sb.from("produtos").update(resto).eq("id", id)
      : await sb.from("produtos").insert(resto);
    if (res.error) throw res.error;
  } else {
    if (id) produtos = produtos.map(x => x.id == id ? {...x, ...resto, id} : x);
    else produtos.unshift({...resto, id: String(Date.now())});
    gravarDemo();
  }
  await carregar();
}

async function excluirProduto(id) {
  if (sb) {
    const {error} = await sb.from("produtos").delete().eq("id", id);
    if (error) throw error;
  } else {
    produtos = produtos.filter(x => x.id != id);
    gravarDemo();
  }
  await carregar();
}

async function salvarCfg(novo) {
  cfg = {...cfg, ...novo};
  if (sb) {
    const {error} = await sb.from("config").upsert({id: 1, bf: cfg.bf, banner: cfg.banner});
    if (error) throw error;
  } else gravarDemo();
}

/* ===== FOTOS ===== */
function redimensionar(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const r = Math.min(1, 900 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * r);
      c.height = Math.round(img.height * r);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? res(b) : rej(new Error("Falha ao processar a foto")), "image/jpeg", 0.85);
    };
    img.onerror = () => rej(new Error("Arquivo de imagem inválido"));
    img.src = url;
  });
}

async function enviarFoto(file) {
  const blob = await redimensionar(file);
  if (sb) {
    const nome = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
    const {error} = await sb.storage.from("produtos").upload(nome, blob, {contentType: "image/jpeg"});
    if (error) throw error;
    return sb.storage.from("produtos").getPublicUrl(nome).data.publicUrl;
  }
  return new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
}

/* ===== AUTENTICAÇÃO ===== */
async function verificarSessao() {
  if (sb) { const {data} = await sb.auth.getSession(); sessaoOk = !!data.session; }
}

async function entrar(email, senha) {
  if (sb) {
    const {error} = await sb.auth.signInWithPassword({email, password: senha});
    if (error) throw new Error("E-mail ou senha inválidos");
  } else if (senha !== CONFIG.adminSenha) {
    throw new Error("Senha incorreta");
  }
  sessaoOk = true;
}

async function sair() {
  if (sb) await sb.auth.signOut();
  sessaoOk = false;
}

/* ===== CARDS ===== */
function cardLoja(p) {
  const botao = p.disponivel
    ? `<a class="btn-compra" href="${zapProduto(p, p.preco, "Olá! Tenho interesse")}" target="_blank" rel="noopener">Chamar no WhatsApp</a>`
    : `<span class="btn-indisp">Indisponível no momento</span>`;
  const foto = p.foto ? `<img src="${esc(p.foto)}" alt="${esc(p.nome)}" loading="lazy">` : `<span class="sem-foto">${esc(p.nome.charAt(0))}</span>`;
  return `<article class="prod ${p.disponivel ? "" : "off"}">
    <div class="prod-foto">${foto}</div>
    <div class="prod-info">
      <h3>${esc(p.nome)}</h3>
      <p class="desc">${esc(p.descricao || "")}</p>
      <div class="preco">${brl(p.preco)}</div>
      ${botao}
    </div>
  </article>`;
}

function cardBF(p) {
  const temPromo = p.preco_promo && p.preco_promo < p.preco;
  const valor = temPromo ? p.preco_promo : p.preco;
  const pct = temPromo ? Math.round((1 - p.preco_promo / p.preco) * 100) : 0;
  const foto = p.foto ? `<img src="${esc(p.foto)}" alt="${esc(p.nome)}" loading="lazy">` : `<span class="sem-foto">${esc(p.nome.charAt(0))}</span>`;
  const botao = p.disponivel
    ? `<a class="btn-compra" href="${zapProduto(p, valor, "Black Friday! Quero garantir")}" target="_blank" rel="noopener">Garantir pelo WhatsApp</a>`
    : `<span class="btn-indisp">Esgotado</span>`;
  return `<article class="prod bf ${p.disponivel ? "" : "off"}">
    ${pct ? `<span class="badge">-${pct}%</span>` : ""}
    <div class="prod-foto">${foto}</div>
    <div class="prod-info">
      <h3>${esc(p.nome)}</h3>
      <p class="desc">${esc(p.descricao || "")}</p>
      <div>${temPromo ? `<span class="de">${brl(p.preco)}</span>` : ""}<span class="por">${brl(valor)}</span></div>
      ${botao}
    </div>
  </article>`;
}

/* ===== CABEÇALHO, CONTEÚDO E RODAPÉ ===== */
function cabecalhoHTML() {
  if (PAGE === "bf") {
    return `<header class="topo topo-bf"><div class="wrap topo-linha">
      <a class="logo" href="index.html"><span class="logo-nome">SÂMILLY</span><span class="logo-sub">COLCHÕES</span></a>
      <a class="voltar" href="index.html">← Voltar para a loja</a>
    </div></header>`;
  }
  const cats = categorias().map(c =>
    `<button data-cat="${esc(c)}" class="${categoria === c ? "ativo" : ""}">${esc(c)}</button>`).join("");
  return `<header class="topo">
    <div class="wrap topo-linha">
      <a class="logo" href="index.html"><span class="logo-nome">SÂMILLY</span><span class="logo-sub">COLCHÕES</span></a>
      <input class="busca" id="busca" type="search" placeholder="Buscar colchões, sofás, tapetes..." value="${esc(busca)}">
      <a class="btn-zap" href="${zapLoja()}" target="_blank" rel="noopener">Fale conosco</a>
    </div>
    <nav class="menu"><div class="wrap">
      <button data-cat="Todas" class="${categoria === "Todas" ? "ativo" : ""}">Todas</button>
      ${cats}
      ${cfg.bf ? '<a class="link-bf" href="blackfriday.html">Black Friday</a>' : ""}
    </div></nav>
  </header>`;
}

function conteudoLoja() {
  return `
    <section class="hero"><div class="wrap">
      <p class="hero-kicker">Fabricação própria • Porto Franco - MA</p>
      <h2>Colchões e sofás com conforto de verdade</h2>
      <p>Confira os modelos e fale direto com a loja pelo WhatsApp para consultar disponibilidade e condições.</p>
      <a class="btn-hero" href="#grade">Ver produtos</a>
    </div></section>
    <div class="faixa"><div class="wrap">
      <span><b>Fábrica própria</b> em Porto Franco</span>
      <span><b>Atendimento</b> pelo WhatsApp</span>
      <span><b>Horário</b> ${esc(CONFIG.horario)}</span>
    </div></div>
    <div class="wrap">
      <h2 class="secao-titulo">${categoria === "Todas" ? "Todos os produtos" : esc(categoria)}</h2>
      <div class="grid" id="grade"></div>
    </div>`;
}

function conteudoBF() {
  const titulo = cfg.banner || CONFIG.bannerPadrao;
  const cabeca = `
    <section class="bf-hero">
      <h1>${esc(titulo)}</h1>
      <p>Ofertas de fábrica por tempo limitado, enquanto durarem os estoques.</p>
      <div class="fita"></div>
    </section>`;
  if (!cfg.bf) {
    return cabeca + `<div class="bf-aviso"><p>As ofertas estão encerradas no momento.</p><p><a href="index.html">Voltar para a loja</a></p></div>`;
  }
  return cabeca + `<div class="bf-corpo"><div class="wrap"><div class="grid" id="grade"></div></div></div>`;
}

function rodapeHTML() {
  return `<footer class="rodape">
    <div class="rodape-grid">
      <div><strong>Sâmilly Colchões</strong><p>A essência do conforto</p></div>
      <div><p>${esc(CONFIG.endereco)}</p><p>${esc(CONFIG.horario)}</p></div>
      <div><p><a href="https://instagram.com/${CONFIG.instagram}" target="_blank" rel="noopener">@${CONFIG.instagram}</a></p>
        <p><a href="${zapLoja()}" target="_blank" rel="noopener">WhatsApp</a></p></div>
    </div>
    <div class="rodape-base">
      <span>© ${new Date().getFullYear()} Sâmilly Colchões</span>
      <button id="btnAdmin">Área do lojista</button>
    </div>
  </footer>`;
}

function renderGrade() {
  const grade = $("grade");
  if (!grade) return;
  if (PAGE === "bf") {
    const lista = produtos.filter(p => p.destaque_bf);
    grade.innerHTML = lista.map(cardBF).join("") || `<p class="vazio">Nenhuma oferta selecionada ainda.</p>`;
    return;
  }
  const termo = busca.trim().toLowerCase();
  const lista = produtos.filter(p =>
    (categoria === "Todas" || p.categoria === categoria) &&
    (!termo || `${p.nome} ${p.descricao || ""} ${p.categoria || ""}`.toLowerCase().includes(termo)));
  grade.innerHTML = lista.map(cardLoja).join("") || `<p class="vazio">Nenhum produto encontrado.</p>`;
}

function render() {
  document.body.classList.toggle("pagina-bf", PAGE === "bf");
  $("cabecalho").innerHTML = cabecalhoHTML();
  $("conteudo").innerHTML = PAGE === "bf" ? conteudoBF() : conteudoLoja();
  $("rodape").innerHTML = rodapeHTML();
  renderGrade();
  document.title = PAGE === "bf"
    ? `${cfg.banner || CONFIG.bannerPadrao} | Sâmilly Colchões`
    : "Sâmilly Colchões | Colchões e sofás em Porto Franco";
}

/* ===== PAINEL DO LOJISTA ===== */
const MODAIS = `
<div class="overlay" id="loginModal">
  <form class="modal" id="formLogin">
    <div class="modal-topo"><h2>Entrar no painel</h2></div>
    <div id="emailField"><label>E-mail<input type="email" id="lEmail" autocomplete="username"></label></div>
    <label>Senha<input type="password" id="lSenha" autocomplete="current-password" required></label>
    <div class="erro" id="loginErro"></div>
    <div class="linha">
      <button class="btn" type="submit">Entrar</button>
      <button class="btn sec" type="button" data-fechar="loginModal">Cancelar</button>
    </div>
  </form>
</div>

<div class="overlay" id="adminModal">
  <div class="modal">
    <div class="modal-topo"><h2>Painel da loja</h2><button class="btn sec" type="button" data-fechar="adminModal">Fechar</button></div>
    <div class="aviso" id="avisoDemo" style="display:none">Modo demonstração: as alterações ficam só neste navegador. Configure o Supabase para publicar de verdade.</div>

    <h3 class="sub">Black Friday</h3>
    <label class="chk"><input type="checkbox" id="bfToggle"> Mostrar página Black Friday e link no menu</label>
    <label>Título da página Black Friday<input type="text" id="bannerInput" maxlength="80"></label>

    <div class="linha" style="margin:12px 0">
      <button class="btn" id="btnNovo" type="button">+ Novo produto</button>
      <button class="btn sec" id="btnSair" type="button">Sair</button>
    </div>

    <div id="formBox">
      <h3 class="sub" id="tituloForm">Novo produto</h3>
      <form id="form">
        <input type="hidden" id="fId">
        <input type="hidden" id="fotoAtual">
        <label>Nome<input type="text" id="fNome" required maxlength="80"></label>
        <label>Categoria (ex.: Colchões, Sofás)<input type="text" id="fCat" list="listaCats" maxlength="40"></label>
        <datalist id="listaCats"></datalist>
        <label>Descrição<textarea id="fDesc" rows="2" maxlength="200"></textarea></label>
        <label>Preço (R$)<input type="number" id="fPreco" step="0.01" min="0" required></label>
        <label>Preço da oferta Black Friday (R$, opcional)<input type="number" id="fPromo" step="0.01" min="0"></label>
        <label>Foto (câmera ou galeria)<input type="file" id="fotoArq" accept="image/*" capture="environment"></label>
        <img id="prevFoto" alt="">
        <label class="chk"><input type="checkbox" id="fDisp" checked> Disponível para venda</label>
        <label class="chk"><input type="checkbox" id="fBf"> Exibir na página Black Friday</label>
        <div class="erro" id="formErro"></div>
        <div class="linha">
          <button class="btn" type="submit" id="btnSalvar">Salvar produto</button>
          <button class="btn sec" type="button" id="btnCancelarForm">Cancelar</button>
        </div>
      </form>
    </div>

    <h3 class="sub">Produtos</h3>
    <div id="lista"></div>
  </div>
</div>`;

function abrirModal(id) { $(id).classList.add("on"); }
function fecharModal(id) { $(id).classList.remove("on"); }

function renderAdmin() {
  $("avisoDemo").style.display = sb ? "none" : "block";
  $("emailField").style.display = sb ? "block" : "none";
  $("bfToggle").checked = !!cfg.bf;
  $("bannerInput").value = cfg.banner || "";
  $("listaCats").innerHTML = categorias().map(c => `<option value="${esc(c)}">`).join("");
  $("lista").innerHTML = produtos.map(p => `
    <div class="item">
      ${p.foto ? `<img src="${esc(p.foto)}" alt="">` : ""}
      <div class="item-txt">
        <strong>${esc(p.nome)}</strong>
        <small>${esc(p.categoria || "Sem categoria")} • ${brl(p.preco)}${p.preco_promo ? " → " + brl(p.preco_promo) : ""}</small>
        <div class="chips">
          <label><input type="checkbox" data-acao="disp" data-id="${p.id}" ${p.disponivel ? "checked" : ""}> Disponível</label>
          <label><input type="checkbox" data-acao="bf" data-id="${p.id}" ${p.destaque_bf ? "checked" : ""}> Oferta BF</label>
        </div>
      </div>
      <div class="item-btns">
        <button data-acao="editar" data-id="${p.id}">Editar</button>
        <button data-acao="excluir" data-id="${p.id}" class="perigo">Excluir</button>
      </div>
    </div>`).join("") || `<p>Nenhum produto cadastrado.</p>`;
}

function abrirForm(p) {
  $("fId").value = p?.id || "";
  $("fNome").value = p?.nome || "";
  $("fCat").value = p?.categoria || "";
  $("fDesc").value = p?.descricao || "";
  $("fPreco").value = p?.preco ?? "";
  $("fPromo").value = p?.preco_promo ?? "";
  $("fDisp").checked = p ? !!p.disponivel : true;
  $("fBf").checked = p ? !!p.destaque_bf : false;
  $("fotoAtual").value = p?.foto || "";
  $("fotoArq").value = "";
  $("formErro").textContent = "";
  $("prevFoto").src = p?.foto || "";
  $("prevFoto").style.display = p?.foto ? "block" : "none";
  $("tituloForm").textContent = p ? "Editar produto" : "Novo produto";
  $("formBox").style.display = "block";
  $("formBox").scrollIntoView({behavior: "smooth", block: "start"});
}

function fecharForm() { $("formBox").style.display = "none"; }

/* ===== EVENTOS ===== */
document.addEventListener("click", async e => {
  const t = e.target;
  if (t.dataset.fechar) return fecharModal(t.dataset.fechar);

  const cat = t.closest("[data-cat]");
  if (cat) { categoria = cat.dataset.cat; render(); return; }

  if (t.closest("#btnAdmin")) {
    if (sessaoOk) { abrirModal("adminModal"); renderAdmin(); }
    else abrirModal("loginModal");
    return;
  }
  if (t.id === "btnNovo") return abrirForm(null);
  if (t.id === "btnCancelarForm") return fecharForm();
  if (t.id === "btnSair") {
    await sair();
    fecharModal("adminModal");
    return;
  }

  const acao = t.closest("button[data-acao]");
  if (acao) {
    if (acao.dataset.acao === "editar") return abrirForm(produtos.find(x => x.id == acao.dataset.id));
    if (acao.dataset.acao === "excluir") {
      if (!confirm("Excluir este produto?")) return;
      await excluirProduto(acao.dataset.id);
      render();
      renderAdmin();
    }
  }
});

document.addEventListener("input", e => {
  if (e.target.id === "busca") {
    busca = e.target.value;
    renderGrade();
  }
});

document.addEventListener("change", async e => {
  const t = e.target;
  if (t.id === "bfToggle") {
    await salvarCfg({bf: t.checked});
    render();
    renderAdmin();
  } else if (t.id === "bannerInput") {
    await salvarCfg({banner: t.value.trim()});
    render();
  } else if (t.id === "fotoArq") {
    const f = t.files[0];
    if (f) { $("prevFoto").src = URL.createObjectURL(f); $("prevFoto").style.display = "block"; }
  } else if (t.dataset.acao === "disp" || t.dataset.acao === "bf") {
    const p = produtos.find(x => x.id == t.dataset.id);
    const campo = t.dataset.acao === "disp" ? "disponivel" : "destaque_bf";
    await salvarProduto({...p, [campo]: t.checked});
    render();
    renderAdmin();
  }
});

document.addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target;

  if (form.id === "formLogin") {
    $("loginErro").textContent = "";
    try {
      await entrar($("lEmail").value.trim(), $("lSenha").value);
      $("lSenha").value = "";
      fecharModal("loginModal");
      await carregar();
      render();
      abrirModal("adminModal");
      renderAdmin();
    } catch (err) {
      $("loginErro").textContent = err.message;
    }
  }

  if (form.id === "form") {
    const btn = $("btnSalvar");
    btn.disabled = true;
    btn.textContent = "Salvando...";
    $("formErro").textContent = "";
    try {
      let foto = $("fotoAtual").value;
      const arq = $("fotoArq").files[0];
      if (arq) foto = await enviarFoto(arq);
      const promo = $("fPromo").value;
      await salvarProduto({
        id: $("fId").value || undefined,
        nome: $("fNome").value.trim(),
        categoria: $("fCat").value.trim() || null,
        descricao: $("fDesc").value.trim(),
        preco: Number($("fPreco").value),
        preco_promo: promo ? Number(promo) : null,
        foto,
        disponivel: $("fDisp").checked,
        destaque_bf: $("fBf").checked
      });
      fecharForm();
      render();
      renderAdmin();
    } catch (err) {
      $("formErro").textContent = "Erro ao salvar: " + (err.message || err);
    } finally {
      btn.disabled = false;
      btn.textContent = "Salvar produto";
    }
  }
});

/* ===== INÍCIO ===== */
(async function init() {
  document.body.insertAdjacentHTML("beforeend", MODAIS);
  await verificarSessao();
  await carregar();
  render();
})();
