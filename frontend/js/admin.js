// Painel Admin — admin.js
const STATUS_VALIDOS = ['pendente','preparando','saiu para entrega','entregue'];

// ── Tabs ──────────────────────────────────────────────────
function showAdminTab(tab) {
  document.querySelectorAll('.admin-tab-content').forEach(t => t.style.display='none');
  document.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('atab-'+tab).style.display = 'block';
  document.getElementById('abtn-'+tab).classList.add('active');
  if (tab==='produtos') loadAdminProdutos();
  if (tab==='pedidos')  loadAdminPedidos();
}

// ── Produtos ──────────────────────────────────────────────
async function loadAdminProdutos() {
  const container = document.getElementById('adminProdutos');
  container.innerHTML = '<p style="color:var(--text-mid)">Carregando...</p>';
  try {
    const [data, cats] = await Promise.all([
      api('/produtos?limite=50'),
      api('/produtos/categorias/listar')
    ]);
    const lista = data.produtos || [];
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.2rem">
        <span style="font-family:'Playfair Display',serif;color:var(--brown-deep);font-size:1rem">${lista.length} produtos</span>
        <button class="btn-primary" style="padding:8px 20px;font-size:.7rem" onclick="abrirModalNovoProduto()">+ Novo Produto</button>
      </div>
      <div id="listaProdutos"></div>
    `;
    renderListaProdutos(lista);
  } catch(e) {
    container.innerHTML = '<p style="color:var(--text-mid)">Erro ao carregar produtos.</p>';
  }
}

function renderListaProdutos(lista) {
  const el = document.getElementById('listaProdutos');
  if (!el) return;
  if (!lista.length) { el.innerHTML = '<p style="color:var(--text-mid)">Nenhum produto cadastrado.</p>'; return; }
  el.innerHTML = lista.map(p => `
    <div style="display:flex;align-items:center;gap:1rem;padding:.9rem 0;border-bottom:1px solid var(--cream-dark)">
      <span style="font-size:1.6rem">${EMOJI[p.Categoria] || '🎂'}</span>
      <div style="flex:1">
        <div style="font-weight:600;font-size:.88rem;color:var(--brown-deep)">${p.Nome}</div>
        <div style="font-size:.72rem;color:var(--text-mid);margin-top:2px">${p.Categoria} · R$ ${parseFloat(p.Preco).toFixed(2).replace('.',',')}</div>
        <div style="font-size:.7rem;color:var(--text-mid);margin-top:1px">${p.Descricao}</div>
      </div>
      <div style="display:flex;gap:.5rem;flex-shrink:0">
        <button onclick="abrirModalEditarProduto(${p.Id},'${escapar(p.Nome)}','${escapar(p.Descricao)}',${p.Preco},${p.CategoriaId})"
          style="background:none;border:1px solid var(--gold);color:var(--gold);border-radius:8px;padding:5px 14px;cursor:pointer;font-size:.72rem;font-family:'Raleway',sans-serif;transition:all .2s"
          onmouseover="this.style.background='var(--gold)';this.style.color='var(--brown-deep)'"
          onmouseout="this.style.background='none';this.style.color='var(--gold)'">
          ✏️ Editar
        </button>
        <button onclick="confirmarExcluir(${p.Id},'${escapar(p.Nome)}')"
          style="background:none;border:1px solid #e74c3c;color:#e74c3c;border-radius:8px;padding:5px 14px;cursor:pointer;font-size:.72rem;font-family:'Raleway',sans-serif;transition:all .2s"
          onmouseover="this.style.background='#e74c3c';this.style.color='white'"
          onmouseout="this.style.background='none';this.style.color='#e74c3c'">
          🗑️
        </button>
      </div>
    </div>
  `).join('');
}

function escapar(str) {
  return String(str).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;');
}

// ── Modal Editar ──────────────────────────────────────────
async function abrirModalEditarProduto(id, nome, descricao, preco, categoriaId) {
  const cats = await getCategorias();
  document.getElementById('modalProdutoTitulo').textContent = 'Editar Produto';
  document.getElementById('prodId').value    = id;
  document.getElementById('prodNome').value  = nome;
  document.getElementById('prodDesc').value  = descricao;
  document.getElementById('prodPreco').value = parseFloat(preco).toFixed(2);
  document.getElementById('prodCat').innerHTML = cats.map(c =>
    `<option value="${c.Id}" ${c.Id==categoriaId?'selected':''}>${c.Nome}</option>`
  ).join('');
  document.getElementById('modalProduto').classList.add('active');
}

// ── Modal Novo ────────────────────────────────────────────
async function abrirModalNovoProduto() {
  const cats = await getCategorias();
  document.getElementById('modalProdutoTitulo').textContent = 'Novo Produto';
  document.getElementById('prodId').value    = '';
  document.getElementById('prodNome').value  = '';
  document.getElementById('prodDesc').value  = '';
  document.getElementById('prodPreco').value = '';
  document.getElementById('prodCat').innerHTML = cats.map(c =>
    `<option value="${c.Id}">${c.Nome}</option>`
  ).join('');
  document.getElementById('modalProduto').classList.add('active');
}

function fecharModalProduto() {
  document.getElementById('modalProduto').classList.remove('active');
}

// ── Salvar (criar ou editar) ──────────────────────────────
async function salvarProduto() {
  const id          = document.getElementById('prodId').value;
  const nome        = document.getElementById('prodNome').value.trim();
  const descricao   = document.getElementById('prodDesc').value.trim();
  const preco       = document.getElementById('prodPreco').value;
  const categoriaId = document.getElementById('prodCat').value;
  const btn         = document.getElementById('btnSalvarProduto');

  if (!nome || !descricao || !preco || !categoriaId) {
    showToast('⚠️','Preencha todos os campos'); return;
  }
  btn.disabled = true; btn.textContent = 'Salvando...';
  try {
    if (id) {
      await api(`/produtos/${id}`, { method:'PUT', body:JSON.stringify({nome,descricao,preco:parseFloat(preco),categoriaId:parseInt(categoriaId)}) });
      showToast('✅','Produto atualizado!');
    } else {
      await api('/produtos', { method:'POST', body:JSON.stringify({nome,descricao,preco:parseFloat(preco),categoriaId:parseInt(categoriaId)}) });
      showToast('✅','Produto criado!');
    }
    fecharModalProduto();
    loadAdminProdutos();
  } catch(e) {
    showToast('⚠️', e.message);
  } finally {
    btn.disabled = false; btn.textContent = 'Salvar';
  }
}

// ── Excluir ───────────────────────────────────────────────
function confirmarExcluir(id, nome) {
  document.getElementById('excluirNome').textContent = nome;
  document.getElementById('btnConfirmarExcluir').onclick = () => excluirProduto(id);
  document.getElementById('modalExcluir').classList.add('active');
}

function fecharModalExcluir() {
  document.getElementById('modalExcluir').classList.remove('active');
}

async function excluirProduto(id) {
  try {
    await api(`/produtos/${id}`, { method:'DELETE' });
    showToast('🗑️','Produto removido!');
    fecharModalExcluir();
    loadAdminProdutos();
  } catch(e) { showToast('⚠️', e.message); }
}

// ── Categorias cache ──────────────────────────────────────
let _cats = null;
async function getCategorias() {
  if (_cats) return _cats;
  _cats = await api('/produtos/categorias/listar');
  return _cats;
}

// ── Pedidos ───────────────────────────────────────────────
async function loadAdminPedidos() {
  const container = document.getElementById('adminPedidos');
  container.innerHTML = '<p style="color:var(--text-mid)">Carregando...</p>';
  try {
    const pedidos = await api('/pedidos/admin/todos');
    if (!pedidos.length) { container.innerHTML = '<p style="color:var(--text-mid)">Nenhum pedido.</p>'; return; }
    container.innerHTML = pedidos.map(o => `
      <div style="padding:.9rem 0;border-bottom:1px solid var(--cream-dark)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap">
          <div>
            <div style="font-weight:600;font-size:.88rem;color:var(--brown-deep)">Pedido #${o.Id} — ${o.ClienteNome}</div>
            <div style="font-size:.72rem;color:var(--text-mid);margin-top:2px">
              ${new Date(o.Data_Pedido).toLocaleDateString('pt-BR')} · R$ ${parseFloat(o.Valor_Total).toFixed(2).replace('.',',')}
            </div>
          </div>
          <select onchange="updateStatus(${o.Id},this.value)"
            style="border:1px solid var(--cream-dark);border-radius:8px;padding:6px 10px;font-size:.72rem;background:var(--cream);cursor:pointer;font-family:'Raleway',sans-serif">
            ${STATUS_VALIDOS.map(s=>`<option value="${s}" ${s===o.Status_Pedido?'selected':''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
    `).join('');
  } catch(e) {
    container.innerHTML = '<p style="color:var(--text-mid)">Erro ao carregar pedidos.</p>';
  }
}

async function updateStatus(id, status) {
  try {
    await api(`/pedidos/${id}/status`, { method:'PATCH', body:JSON.stringify({status}) });
    showToast('📦','Status atualizado!');
  } catch(err) { showToast('⚠️', err.message); }
}

// ── Init ──────────────────────────────────────────────────
const usuario = getUsuario();
if (!isLoggedIn() || usuario?.tipo !== 'Admin') {
  window.location.href = 'index.html';
} else {
  renderHeader('admin');
  renderFooter();
  showAdminTab('produtos');
}
