// Perfil, Pedidos e Favoritos — perfil.html
function showTab(tab) {
  document.querySelectorAll('.tab-content').forEach(t => t.style.display='none');
  document.querySelectorAll('.tab-nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-'+tab).style.display = 'block';
  document.getElementById('nav-'+tab).classList.add('active');
  if (tab==='pedidos') loadPedidos();
  if (tab==='favoritos') loadFavoritos();
}

async function loadPerfil() {
  try {
    const u = await api('/auth/perfil');
    document.getElementById('pNome').value     = u.Nome||'';
    document.getElementById('pEmail').value    = u.Email||'';
    document.getElementById('pTelefone').value = u.Telefone||'';
    document.getElementById('pGenero').value   = u.Genero||'';
    document.getElementById('pRua').value      = u.Rua||'';
    document.getElementById('pNumero').value   = u.Numero||'';
    document.getElementById('pBairro').value   = u.Bairro||'';
  } catch(e) {}
}

async function salvarPerfil() {
  const body = {
    nome:     document.getElementById('pNome').value,
    telefone: document.getElementById('pTelefone').value,
    genero:   document.getElementById('pGenero').value,
    rua:      document.getElementById('pRua').value,
    numero:   document.getElementById('pNumero').value,
    bairro:   document.getElementById('pBairro').value,
    senhaAtual: document.getElementById('pSenhaAtual').value,
    novaSenha:  document.getElementById('pNovaSenha').value,
  };
  try {
    await api('/auth/perfil', { method:'PUT', body:JSON.stringify(body) });
    showToast('✅','Perfil atualizado!');
    // Atualiza localStorage
    const u = getUsuario();
    if (u) { u.nome = body.nome; localStorage.setItem('usuario', JSON.stringify(u)); }
  } catch(err) { showToast('⚠️', err.message); }
}

async function loadPedidos() {
  const container = document.getElementById('pedidosLista');
  container.innerHTML = '<p style="color:var(--text-mid);padding:1rem">Carregando...</p>';
  try {
    const pedidos = await api('/pedidos');
    if (!pedidos.length) { container.innerHTML = '<p style="color:var(--text-mid);padding:1rem">Nenhum pedido ainda.</p>'; return; }
    const statusMap = { 'pendente':0,'preparando':1,'saiu para entrega':2,'entregue':3 };
    const statusColors = ['var(--gold)','var(--brown-warm)','var(--brown-mid)','#27ae60'];
    container.innerHTML = pedidos.map(o => {
      const idx = statusMap[o.Status_Pedido]??0;
      return `
        <div style="border:1px solid var(--cream-dark);border-radius:14px;padding:1.2rem;margin-bottom:1rem">
          <div style="display:flex;justify-content:space-between;align-items:flex-start">
            <div>
              <div style="font-family:'Playfair Display',serif;font-weight:600;color:var(--brown-deep)">Pedido #${o.Id}</div>
              <div style="font-size:.72rem;color:var(--text-mid)">${new Date(o.Data_Pedido).toLocaleDateString('pt-BR')} · R$ ${parseFloat(o.Valor_Total).toFixed(2).replace('.',',')} · ${o.FormaPagamento}</div>
            </div>
            <span style="background:${statusColors[idx]};color:white;padding:3px 12px;border-radius:20px;font-size:.65rem;text-transform:uppercase">${o.Status_Pedido}</span>
          </div>
          <div class="status-track" style="margin:1rem 0 0">
            ${['✓','🍳','🚚','🏠'].map((ic,i)=>`<div class="status-step"><div class="status-dot ${i<idx?'done':''} ${i===idx?'active':''}">${ic}</div></div>`).join('')}
          </div>
        </div>`; }).join('');
  } catch(e) { container.innerHTML = '<p style="color:var(--text-mid);padding:1rem">Erro ao carregar pedidos.</p>'; }
}

async function loadFavoritos() {
  const grid = document.getElementById('favoritosGrid');
  grid.innerHTML = '<p style="color:var(--text-mid);padding:1rem">Carregando...</p>';
  try {
    const favs = await api('/favoritos');
    if (!favs.length) { grid.innerHTML = '<p style="color:var(--text-mid);padding:1rem">Nenhum favorito ainda.</p>'; return; }
    grid.innerHTML = favs.map(p => `
      <div style="background:var(--cream);border-radius:14px;overflow:hidden;border:1px solid var(--cream-dark)">
        <div style="height:90px;background:linear-gradient(135deg,var(--brown-deep),var(--brown-mid));display:flex;align-items:center;justify-content:center;font-size:2.2rem">${EMOJI[p.Categoria]||'🎂'}</div>
        <div style="padding:.8rem">
          <div style="font-family:'Playfair Display',serif;font-size:.85rem;color:var(--brown-deep);font-weight:600">${p.Nome}</div>
          <div style="color:var(--gold);font-size:.82rem;font-weight:600;margin-top:2px">R$ ${parseFloat(p.Preco).toFixed(2).replace('.',',')}</div>
          <div style="display:flex;gap:.5rem;margin-top:.6rem">
            <button onclick="addToCartFromFav(${p.ProdutoId})" style="flex:1;padding:5px;background:var(--gold);border:none;border-radius:8px;cursor:pointer;font-size:.7rem;font-family:'Raleway',sans-serif;color:var(--brown-deep);font-weight:600">+ Carrinho</button>
            <button onclick="removeFav(${p.ProdutoId},this.closest('div').parentElement.parentElement)" style="padding:5px 8px;background:none;border:1px solid var(--cream-dark);border-radius:8px;cursor:pointer;font-size:.75rem">🗑</button>
          </div>
        </div>
      </div>`).join('');
  } catch(e) { grid.innerHTML = '<p style="color:var(--text-mid);padding:1rem">Erro ao carregar favoritos.</p>'; }
}

async function addToCartFromFav(id) {
  try {
    await api('/carrinho/itens', { method:'POST', body:JSON.stringify({produtoId:id,quantidade:1}) });
    showToast('🛒','Adicionado ao carrinho!'); updateBadges();
  } catch(err) { showToast('⚠️', err.message); }
}

async function removeFav(id, el) {
  try {
    await api(`/favoritos/${id}`, { method:'DELETE' });
    el.remove(); showToast('💔','Removido dos favoritos'); updateBadges();
  } catch(err) { showToast('⚠️', err.message); }
}

// Init
if (!requireLogin()) {}
else {
  renderHeader('perfil');
  renderFooter();
  loadPerfil();
  // Abre aba pelo hash da URL
  const hash = window.location.hash.replace('#','') || 'perfil';
  showTab(hash);
}
