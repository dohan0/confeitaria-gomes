// Carrinho e Checkout — carrinho.html
let checkoutStep = 1;
let formasPagamento = [];
let formaPagamentoId = null;

async function loadCarrinho() {
  const container = document.getElementById('cartItems');
  const totalEl   = document.getElementById('cartTotal');
  container.innerHTML = '<p style="text-align:center;padding:2rem;color:var(--text-mid)">Carregando...</p>';
  try {
    const data = await api('/carrinho');
    const itens = data.itens || [];
    if (!itens.length) {
      container.innerHTML = '<div style="text-align:center;padding:3rem"><div style="font-size:3.5rem;margin-bottom:1rem">🛒</div><p style="color:var(--text-mid)">Seu carrinho está vazio.</p><a href="index.html" class="btn-primary" style="display:inline-block;margin-top:1.5rem;text-decoration:none">Ver Produtos</a></div>';
      totalEl.textContent = 'R$ 0,00';
      document.getElementById('btnCheckout').style.display = 'none';
      return;
    }
    container.innerHTML = itens.map(item => `
      <div class="cart-item">
        <div class="cart-item-img">🎂</div>
        <div style="flex:1">
          <div class="cart-item-name">${item.Nome}</div>
          <div class="cart-item-price">R$ ${parseFloat(item.Subtotal).toFixed(2).replace('.',',')}</div>
          <div class="cart-qty">
            <button class="qty-btn" onclick="changeQty(${item.Id},-1)">−</button>
            <span style="font-weight:600;font-size:.85rem;min-width:20px;text-align:center">${item.Quantidade}</span>
            <button class="qty-btn" onclick="changeQty(${item.Id},1)">+</button>
          </div>
        </div>
        <button class="cart-remove" onclick="removeItem(${item.Id})">🗑</button>
      </div>`).join('');
    totalEl.textContent = `R$ ${parseFloat(data.total).toFixed(2).replace('.',',')}`;
    document.getElementById('btnCheckout').style.display = 'block';
  } catch(e) { container.innerHTML = '<p style="text-align:center;padding:2rem;color:var(--text-mid)">Erro ao carregar carrinho.</p>'; }
}

async function changeQty(itemId, delta) {
  try {
    const data = await api('/carrinho');
    const item = data.itens.find(i => i.Id === itemId);
    if (!item) return;
    const novaQtd = item.Quantidade + delta;
    if (novaQtd < 1) { await removeItem(itemId); return; }
    await api(`/carrinho/itens/${itemId}`, { method:'PUT', body:JSON.stringify({quantidade:novaQtd}) });
    loadCarrinho(); updateBadges();
  } catch(err) { showToast('⚠️', err.message); }
}

async function removeItem(itemId) {
  try {
    await api(`/carrinho/itens/${itemId}`, { method:'DELETE' });
    loadCarrinho(); updateBadges();
  } catch(err) { showToast('⚠️', err.message); }
}

async function openCheckout() {
  try { formasPagamento = await api('/pedidos/formas/pagamento'); } catch { formasPagamento = []; }
  checkoutStep = 1; formaPagamentoId = null;
  renderCheckout();
  document.getElementById('checkoutModal').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeCheckout() {
  document.getElementById('checkoutModal').classList.remove('active');
  document.body.style.overflow = '';
}

async function renderCheckout() {
  ['step1','step2','step3'].forEach((s,i) => {
    document.getElementById(s).className = 'step' + (i+1<checkoutStep?' done':i+1===checkoutStep?' active':'');
  });
  const container = document.getElementById('checkoutContent');
  const usuario = getUsuario();

  if (checkoutStep === 1) {
    const data = await api('/carrinho');
    const total = parseFloat(data.total||0);
    container.innerHTML = `
      <p style="font-size:.78rem;color:var(--text-mid);margin-bottom:1rem;letter-spacing:1px;text-transform:uppercase">Endereço de entrega</p>
      <div class="address-option selected">
        <div class="address-radio checked"></div>
        <div class="address-text"><strong>${usuario?.nome||'Meu endereço'}</strong><br>${usuario?.Rua||''} ${usuario?.Numero||''} — ${usuario?.Bairro||''}</div>
      </div>
      <div class="order-summary" style="margin-top:1rem">
        <div class="order-line"><span>Subtotal</span><span>R$ ${total.toFixed(2).replace('.',',')}</span></div>
        <div class="order-line"><span>Entrega</span><span>R$ 8,00</span></div>
        <div class="order-line total"><span>Total</span><span>R$ ${(total+8).toFixed(2).replace('.',',')}</span></div>
      </div>
      <button class="btn-full" onclick="checkoutStep=2;renderCheckout()">Continuar →</button>`;
  } else if (checkoutStep === 2) {
    container.innerHTML = `
      <p style="font-size:.78rem;color:var(--text-mid);margin-bottom:1rem;letter-spacing:1px;text-transform:uppercase">Forma de Pagamento</p>
      ${formasPagamento.map(f=>`
        <div class="address-option ${formaPagamentoId===f.Id?'selected':''}" onclick="formaPagamentoId=${f.Id};renderCheckout()">
          <div class="address-radio ${formaPagamentoId===f.Id?'checked':''}"></div>
          <div class="address-text"><strong>${f.Nome}</strong></div>
        </div>`).join('')}
      <button class="btn-full" style="margin-top:.8rem" onclick="finalizarPedido()">Confirmar Pedido →</button>`;
  } else {
    container.innerHTML = `
      <div style="text-align:center;padding:1rem">
        <div style="font-size:3.5rem;margin-bottom:1rem">✅</div>
        <h3 style="font-family:'Playfair Display',serif;color:var(--brown-deep);margin-bottom:.5rem">Pedido Confirmado!</h3>
        <p style="color:var(--text-mid);margin-bottom:1.5rem">Seu pedido foi recebido com sucesso.</p>
        <div class="status-track">
          ${['✓','🍳','🚚','🏠'].map((ic,i)=>`<div class="status-step"><div class="status-dot ${i===0?'active':''}">${ic}</div></div>`).join('')}
        </div>
        <button class="btn-full" style="margin-top:1.2rem" onclick="closeCheckout();window.location.href='perfil.html#pedidos'">Ver Pedidos</button>
      </div>`;
  }
}

async function finalizarPedido() {
  if (!formaPagamentoId) { showToast('⚠️','Selecione uma forma de pagamento'); return; }
  try {
    await api('/pedidos', { method:'POST', body:JSON.stringify({formaPagamentoId}) });
    checkoutStep = 3; renderCheckout();
    showToast('✅','Pedido realizado com sucesso!');
    updateBadges();
  } catch(err) { showToast('⚠️', err.message); }
}

// Init
if (!requireLogin()) {}
else {
  renderHeader('carrinho');
  renderFooter();
  loadCarrinho();
}
