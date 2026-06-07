// Login e Cadastro — login.html
function switchTab(tab) {
  document.getElementById('loginForm').style.display  = tab==='login'  ? 'block' : 'none';
  document.getElementById('registerForm').style.display = tab==='register' ? 'block' : 'none';
  document.getElementById('tabLogin').className    = 'tab-btn' + (tab==='login'   ? ' active' : '');
  document.getElementById('tabRegister').className = 'tab-btn' + (tab==='register'? ' active' : '');
}

async function doLogin() {
  const email = document.getElementById('loginEmail').value;
  const senha = document.getElementById('loginSenha').value;
  if (!email || !senha) { showToast('⚠️','Preencha todos os campos'); return; }
  try {
    const data = await api('/auth/login', { method:'POST', body:JSON.stringify({email,senha}) });
    localStorage.setItem('token', data.token);
    localStorage.setItem('usuario', JSON.stringify(data.usuario));
    showToast('👋', `Bem-vinda, ${data.usuario.nome.split(' ')[0]}!`);
    setTimeout(() => window.location.href = 'index.html', 800);
  } catch(err) { showToast('⚠️', err.message); }
}

async function doRegister() {
  const nome     = document.getElementById('regNome').value;
  const email    = document.getElementById('regEmail').value;
  const telefone = document.getElementById('regTelefone').value;
  const senha    = document.getElementById('regSenha').value;
  const confirma = document.getElementById('regConfirma').value;
  if (!nome || !email || !senha) { showToast('⚠️','Preencha todos os campos'); return; }
  if (senha !== confirma) { showToast('⚠️','As senhas não coincidem'); return; }
  try {
    const data = await api('/auth/cadastro', { method:'POST', body:JSON.stringify({nome,email,senha,telefone}) });
    localStorage.setItem('token', data.token);
    localStorage.setItem('usuario', JSON.stringify(data.usuario));
    showToast('🎉', `Conta criada com sucesso!`);
    setTimeout(() => window.location.href = 'index.html', 800);
  } catch(err) { showToast('⚠️', err.message); }
}

// Redireciona se já logado
if (isLoggedIn()) window.location.href = 'index.html';
