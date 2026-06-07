// Produtos e categorias — index.html
let searchTimer = null;
let categoriaAtiva = null;

async function loadCategorias() {
  try {
    const cats = await api('/produtos/categorias/listar');
    const grid = document.getElementById('categoriasGrid');
    grid.innerHTML = cats.map(c => `
      <div class="category-card" id="cat-${c.Id}" onclick="selecionarCategoria(${c.Id}, this)">
        <span style="font-size:2.2rem;display:block;margin-bottom:.6rem">${EMOJI[c.Nome]||'🍰'}</span>
        <div style="font-family:'Playfair Display',serif;font-size:.9rem;font-weight:600">${c.Nome}</div>
      </div>`).join('');
  } catch(e) {}
}

function selecionarCategoria(id, el) {
  // Toggle — se clicar na mesma categoria, deseleciona
  if (categoriaAtiva === id) {
    categoriaAtiva = null;
    document.querySelectorAll('.category-card').forEach(c => c.classList.remove('selected'));
    loadProdutos({});
  } else {
    categoriaAtiva = id;
    document.querySelectorAll('.category-card').forEach(c => c.classList.remove('selected'));
    el.classList.add('selected');
    loadProdutos({ categoriaId: id });
  }
  document.getElementById('produtosSection').scrollIntoView({ behavior: 'smooth' });
}

async function loadProdutos(params = {}) {
  const grid = document.getElementById('produtosGrid');
  grid.innerHTML = '<p style="text-align:center;grid-column:1/-1;padding:3rem;color:var(--text-mid)">Carregando...</p>';
  try {
    const qs = new URLSearchParams(params).toString();
    const data = await api(`/produtos${qs?'?'+qs:''}`);
    renderProdutos(data.produtos || [], params.categoriaId);
  } catch(e) {
    grid.innerHTML = '<p style="text-align:center;grid-column:1/-1;padding:3rem;color:var(--text-mid)">Erro ao carregar produtos.</p>';
  }
}

async function getFavoritos() {
  if (!isLoggedIn()) return [];
  try { const f = await api('/favoritos'); return f.map(x => x.ProdutoId); } catch { return []; }
}

async function renderProdutos(lista, categoriaFiltro) {
  const grid = document.getElementById('produtosGrid');
  if (!lista.length) { grid.innerHTML = '<p style="text-align:center;grid-column:1/-1;padding:3rem;color:var(--text-mid)">Nenhum produto encontrado.</p>'; return; }
  
  let favs = [];
  try { favs = await getFavoritos(); } catch(e) {}

  grid.innerHTML = lista.map(p => {
    const emoji = EMOJI[p.Categoria] || '🎂';
    const nota = Math.round(p.MediaNota || 0);
    const isFav = favs.includes(p.Id);
    const destaque = categoriaFiltro && p.CategoriaId == categoriaFiltro;
    const favIcon = isFav ? '❤️' : '🤍';
    return `
      <div class="product-card ${destaque ? 'produto-destaque' : ''}">
        <div class="product-img" style="position:relative">
           ${
    p.ImagemPrincipal
      ? `<img
          src="http://localhost:3000${p.ImagemPrincipal}"
          alt="${p.Nome}"
          style="width:100%;height:100%;object-fit:cover;display:block;"
        >`
      : `<div style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;font-size:4rem">
          ${emoji}
         </div>`
  }
          <button class="product-fav" onclick="toggleFav(${p.Id},this)" style="position:absolute;top:10px;right:10px;z-index:10;background:rgba(255,255,255,.9);border:none;cursor:pointer;width:34px;height:34px;border-radius:50%;font-size:1rem;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,.2)">
            ${favIcon}
          </button>
        </div>
        <div class="product-info">
          <div class="product-cat">${p.Categoria}</div>
          <div class="product-name">${p.Nome}</div>
          <div class="product-desc">${(p.Descricao||'').substring(0,65)}...</div>
          <div class="product-stars">${'★'.repeat(nota)}${'☆'.repeat(5-nota)}<span>(${p.TotalAvaliacoes})</span></div>
          <div class="product-footer">
            <div class="product-price">R$ ${parseFloat(p.Preco).toFixed(2).replace('.',',')}</div>
            <button class="btn-add" onclick="addToCart(${p.Id})">+</button>
          </div>
          <button class="link-detail" onclick="openDetalhe(${p.Id})">Ver detalhes →</button>
        </div>
      </div>`;
  }).join('');
}

async function toggleFav(id, btn) {
  if (!isLoggedIn()) { window.location.href='login.html'; return; }
  try {
    const favs = await getFavoritos();
    if (favs.includes(id)) {
      await api(`/favoritos/${id}`, { method:'DELETE' });
      btn.textContent = '🤍'; btn.classList.remove('active');
      showToast('💔','Removido dos favoritos');
    } else {
      await api(`/favoritos/${id}`, { method:'POST' });
      btn.textContent = '❤️'; btn.classList.add('active');
      showToast('❤️','Adicionado aos favoritos!');
    }
    updateBadges();
  } catch(err) { showToast('⚠️', err.message); }
}

async function addToCart(id) {
  if (!isLoggedIn()) { window.location.href='login.html'; return; }
  try {
    await api('/carrinho/itens', { method:'POST', body:JSON.stringify({produtoId:id,quantidade:1}) });
    showToast('🛒','Adicionado ao carrinho!');
    updateBadges();
  } catch(err) { showToast('⚠️', err.message); }
}

async function openDetalhe(id) {
  try {
    const p = await api(`/produtos/${id}`);
    const emoji = EMOJI[p.Categoria]||'🎂';
    const nota = Math.round(p.MediaNota||0);
    const favs = await getFavoritos();
    const isFav = favs.includes(p.Id);
    document.getElementById('detalheContent').innerHTML = `
      <div style="height:220px;background:linear-gradient(160deg,var(--brown-deep),var(--brown-mid));border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:6rem;margin-bottom:1.2rem">
        ${p.imagens?.length ? `<img src="http://localhost:3000${p.imagens[0].Url_Imagem}" style="width:100%;height:100%;object-fit:cover;border-radius:16px">` : emoji}
      </div>
      <div style="font-size:.65rem;letter-spacing:2px;text-transform:uppercase;color:var(--gold);margin-bottom:.3rem">${p.Categoria}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:.6rem">
        <div style="font-family:'Playfair Display',serif;font-size:1.3rem;color:var(--brown-deep);font-weight:600">${p.Nome}</div>
        <button id="favDetalheBtn" onclick="toggleFavDetalhe(${p.Id})" style="background:none;border:1.5px solid var(--cream-dark);border-radius:50%;width:36px;height:36px;cursor:pointer;font-size:1rem;display:flex;align-items:center;justify-content:center;transition:all .3s">
          ${isFav?'❤️':'🤍'}
        </button>
      </div>
      <div style="font-family:'Cormorant Garamond',serif;font-size:1.05rem;color:var(--text-mid);line-height:1.7;margin-bottom:1rem">${p.Descricao}</div>
      <div style="color:var(--gold);margin-bottom:1rem">${'★'.repeat(nota)}${'☆'.repeat(5-nota)} <span style="color:var(--text-mid);font-size:.8rem">(${p.TotalAvaliacoes} avaliações)</span></div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.2rem">
        <div style="font-family:'Playfair Display',serif;font-size:1.5rem;color:var(--brown-deep);font-weight:700">R$ ${parseFloat(p.Preco).toFixed(2).replace('.',',')}</div>
        <div style="display:flex;align-items:center;gap:.8rem">
          <button onclick="alterarQtdDetalhe(-1)" style="width:30px;height:30px;border-radius:8px;border:1px solid var(--cream-dark);background:var(--cream);cursor:pointer;font-size:1rem">−</button>
          <span id="detalheQty" style="font-weight:700;min-width:20px;text-align:center">1</span>
          <button onclick="alterarQtdDetalhe(1)" style="width:30px;height:30px;border-radius:8px;border:1px solid var(--cream-dark);background:var(--cream);cursor:pointer;font-size:1rem">+</button>
        </div>
      </div>
      <button class="btn-full" onclick="addToCartQtd(${p.Id})">Adicionar ao Carrinho</button>
      ${p.comentarios?.length ? `
        <div style="margin-top:1.5rem">
          <div style="font-family:'Playfair Display',serif;color:var(--brown-deep);margin-bottom:.8rem">Avaliações</div>
          ${p.comentarios.map(c=>`
            <div style="padding:.8rem 0;border-bottom:1px solid var(--cream-dark)">
              <div style="display:flex;justify-content:space-between">
                <span style="font-weight:600;font-size:.82rem">${c.AutorNome}</span>
                <span style="color:var(--gold);font-size:.75rem">${'★'.repeat(c.Nota)}</span>
              </div>
              <div style="font-family:'Cormorant Garamond',serif;font-size:.95rem;color:var(--text-mid)">${c.Comentario}</div>
            </div>`).join('')}
        </div>` : ''}`;
    document.getElementById('detalheModal').classList.add('active');
    document.body.style.overflow = 'hidden';
  } catch(e) { showToast('⚠️','Erro ao carregar produto'); }
}

function alterarQtdDetalhe(delta) {
  const el = document.getElementById('detalheQty');
  if (el) el.textContent = Math.max(1, parseInt(el.textContent) + delta);
}

async function addToCartQtd(id) {
  if (!isLoggedIn()) { window.location.href='login.html'; return; }
  const qty = parseInt(document.getElementById('detalheQty')?.textContent || 1);
  try {
    await api('/carrinho/itens', { method:'POST', body:JSON.stringify({produtoId:id,quantidade:qty}) });
    showToast('🛒',`${qty}x adicionado ao carrinho!`);
    updateBadges();
    closeModal('detalheModal');
  } catch(err) { showToast('⚠️', err.message); }
}

async function toggleFavDetalhe(id) {
  if (!isLoggedIn()) { window.location.href='login.html'; return; }
  const btn = document.getElementById('favDetalheBtn');
  try {
    const favs = await getFavoritos();
    if (favs.includes(id)) {
      await api(`/favoritos/${id}`, { method:'DELETE' });
      btn.textContent = '🤍';
      showToast('💔','Removido dos favoritos');
    } else {
      await api(`/favoritos/${id}`, { method:'POST' });
      btn.textContent = '❤️';
      showToast('❤️','Adicionado aos favoritos!');
    }
    updateBadges();
  } catch(err) { showToast('⚠️', err.message); }
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
  document.body.style.overflow = '';
}

function handleSearch(q) {
  clearTimeout(searchTimer);
  categoriaAtiva = null;
  document.querySelectorAll('.category-card').forEach(c => c.classList.remove('selected'));
  searchTimer = setTimeout(() => loadProdutos(q ? {busca:q} : {}), 400);
}

// Init
renderHeader('index');
renderFooter();
loadCategorias();
loadProdutos();
