const API = 'http://localhost:3000/api';

const EMOJI = { Bolo:'🎂', Pão:'🍞', Doce:'🍮', Torta:'🥧', Biscoito:'🍪' };

async function api(path, options = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(API + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.erro || 'Erro na requisição');
  return data;
}

function getUsuario() {
  try { return JSON.parse(localStorage.getItem('usuario')); } catch { return null; }
}

function isLoggedIn() { return !!localStorage.getItem('token'); }

function requireLogin() {
  if (!isLoggedIn()) { window.location.href = 'login.html'; return false; }
  return true;
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('usuario');
  window.location.href = 'index.html';
}

function showToast(icon, message, duration = 3000) {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity='0'; setTimeout(() => toast.remove(), 300); }, duration);
}

function renderHeader(activePage = '') {
  const usuario = getUsuario();
  const loggedIn = isLoggedIn();
  const isAdmin = usuario?.tipo === 'Admin';

  document.getElementById('headerMount').innerHTML = `
    ${isAdmin ? `<div style="background:var(--brown-dark);padding:5px;text-align:center;border-bottom:1px solid var(--gold)"><span style="color:var(--gold-light);font-size:.7rem;letter-spacing:2px">🔑 PAINEL ADMIN — <a href="admin.html" style="color:var(--gold-pale)">Gerenciar →</a></span></div>` : ''}
    <header>
      <a href="index.html" class="logo">
        <div class="logo-icon">🎂</div>
        <div class="logo-text">Confeitaria <span>Gomes</span></div>
      </a>
      <nav>
        <a href="index.html" ${activePage==='index'?'style="color:var(--gold-light)"':''}>Produtos</a>
        <a href="cardapio.html">Cardápio</a>
        <a href="sobre.html" ${activePage==='sobre'?'style="color:var(--gold-light)"':''}>A Confeiteira</a>
        <a href="index.html#contato">Localização</a>
      </nav>
      <div class="header-actions">
        <button class="icon-btn" onclick="toggleSearch()" title="Buscar">🔍</button>
        <a href="perfil.html#favoritos" class="icon-btn" title="Favoritos">🤍 <span class="badge" id="favBadge" style="display:none">0</span></a>
        <a href="carrinho.html" class="icon-btn" title="Carrinho">🛒 <span class="badge" id="cartBadge">0</span></a>
        <div class="profile-wrap">
          ${loggedIn
            ? `<button class="btn-login" onclick="document.getElementById('profileDropdown').classList.toggle('active')">${usuario.nome.split(' ')[0]} ▾</button>
               <div class="profile-dropdown" id="profileDropdown">
                 <div class="profile-menu-header"><div class="name">${usuario.nome}</div><div class="email">${usuario.email}</div></div>
                 <a href="perfil.html" class="profile-menu-item">👤 Meu Perfil</a>
                 <a href="perfil.html#pedidos" class="profile-menu-item">📦 Meus Pedidos</a>
                 <a href="perfil.html#favoritos" class="profile-menu-item">🤍 Favoritos</a>
                 ${isAdmin ? '<a href="admin.html" class="profile-menu-item">🔑 Admin</a>' : ''}
                 <div class="profile-menu-divider"></div>
                 <a onclick="logout()" class="profile-menu-item danger">🚪 Sair</a>
               </div>`
            : `<a href="login.html" class="btn-login">Entrar</a>`
          }
        </div>
      </div>
    </header>
    <div class="search-bar" id="searchBar" style="display:none;position:fixed;top:62px;left:0;right:0;z-index:900;background:var(--white);border-bottom:1px solid var(--cream-dark);padding:.8rem 2rem;align-items:center;gap:1rem">
      <input type="text" id="searchInput" placeholder="Buscar produtos..." style="flex:1;max-width:600px;margin:0 auto;padding:10px 20px;border-radius:24px;border:1.5px solid var(--cream-dark);background:var(--cream);font-family:'Raleway',sans-serif;font-size:.9rem;outline:none" oninput="handleSearch(this.value)">
      <button onclick="toggleSearch()" style="background:none;border:none;cursor:pointer;font-size:1rem">✕</button>
    </div>`;

  // Fecha dropdown ao clicar fora
  document.addEventListener('click', e => {
    const dd = document.getElementById('profileDropdown');
    if (dd && !e.target.closest('.profile-wrap')) dd.classList.remove('active');
  });

  // Carrega badges
  updateBadges();
}

async function updateBadges() {
  if (!isLoggedIn()) return;
  try {
    const cart = await api('/carrinho');
    const qtd = (cart.itens||[]).reduce((s,i) => s+i.Quantidade, 0);
    const cb = document.getElementById('cartBadge');
    if (cb) cb.textContent = qtd;
    const favs = await api('/favoritos');
    const fb = document.getElementById('favBadge');
    if (fb) { fb.textContent = favs.length; fb.style.display = favs.length ? 'flex' : 'none'; }
  } catch(e) {}
}

function toggleSearch() {
  const bar = document.getElementById('searchBar');
  if (!bar) return;
  const visible = bar.style.display === 'flex';
  bar.style.display = visible ? 'none' : 'flex';
  if (!visible) document.getElementById('searchInput').focus();
}

function renderFooter() {
  document.getElementById('footerMount').innerHTML = `
    <footer id="contato">
      <div class="footer-grid">
        <div>
          <div class="footer-logo">Confeitaria <span>Gomes</span></div>
          <p class="footer-desc">Feito com amor, entregue com carinho. Tradição artesanal desde 2012.</p>
        </div>
        <div><div class="footer-heading">Produtos</div><ul class="footer-links"><li><a href="#">Bolos</a></li><li><a href="#">Pães</a></li><li><a href="#">Doces</a></li><li><a href="#">Tortas</a></li></ul></div>
        <div><div class="footer-heading">Links</div><ul class="footer-links"><li><a href="perfil.html">Minha Conta</a></li><li><a href="perfil.html#pedidos">Pedidos</a></li><li><a href="carrinho.html">Carrinho</a></li></ul></div>
        <div><div class="footer-heading">Contato</div><ul class="footer-links"><li><a href="#">Rua das Flores, 42</a></li><li><a href="#">(11) 99999-0000</a></li><li><a href="#" style="color:var(--gold-light)">Seg–Sáb · 8h–20h</a></li></ul></div>
      </div>
      <div class="footer-bottom">© 2024 Confeitaria Gomes. Todos os direitos reservados.</div>
    </footer>`;
}
