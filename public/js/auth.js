(async () => {
  await SaiSwarna.ready;
  const { api, toast, getUser } = SaiSwarna;

  const currentUser = getUser();
  if (currentUser) {
    window.location.href = currentUser.role === 'admin' ? '/admin' : '/account';
    return;
  }

  const tabLogin = document.getElementById('tab-login');
  const tabReg = document.getElementById('tab-register');
  const loginForm = document.getElementById('login-form');
  const regForm = document.getElementById('register-form');
  const errBox = document.getElementById('auth-error');

  function showTab(mode) {
    errBox.classList.add('hidden');
    const isReg = mode === 'register';
    loginForm.classList.toggle('hidden', isReg);
    regForm.classList.toggle('hidden', !isReg);
    tabLogin.className = `py-2 text-xs font-semibold uppercase tracking-[0.14em] rounded-sm transition-all ${
      !isReg ? 'bg-maroon-800 text-gold-200' : 'text-ink-muted hover:text-maroon-900'
    }`;
    tabReg.className = `py-2 text-xs font-semibold uppercase tracking-[0.14em] rounded-sm transition-all ${
      isReg ? 'bg-maroon-800 text-gold-200' : 'text-ink-muted hover:text-maroon-900'
    }`;
  }

  function showError(msg) {
    errBox.textContent = msg;
    errBox.classList.remove('hidden');
  }

  tabLogin.addEventListener('click', () => showTab('login'));
  tabReg.addEventListener('click', () => showTab('register'));
  showTab(window.location.pathname === '/register' ? 'register' : 'login');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.classList.add('hidden');
    const btn = document.getElementById('login-submit');
    btn.disabled = true;
    btn.textContent = 'Signing in...';
    try {
      const res = await api('/api/auth/login', {
        method: 'POST',
        body: {
          email: document.getElementById('login-email').value.trim(),
          password: document.getElementById('login-password').value
        }
      });
      toast(`Welcome back, ${res.user.name}!`);
      setTimeout(() => {
        window.location.href = res.user.role === 'admin' ? '/admin' : '/account';
      }, 350);
    } catch (err) {
      showError(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  });

  regForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.classList.add('hidden');
    const btn = document.getElementById('reg-submit');
    btn.disabled = true;
    btn.textContent = 'Creating account...';
    try {
      const res = await api('/api/auth/register', {
        method: 'POST',
        body: {
          name: document.getElementById('reg-name').value.trim(),
          email: document.getElementById('reg-email').value.trim(),
          phone: document.getElementById('reg-phone').value.trim(),
          password: document.getElementById('reg-password').value
        }
      });
      toast(res.message);
      setTimeout(() => {
        window.location.href = '/account';
      }, 350);
    } catch (err) {
      showError(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  });
})();
