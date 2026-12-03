import { appState, renderAvatarHtml, showToast } from './state.js';
import {
  loginStudent,
  registerStudent,
  processAvatarFile,
  verifyBirthDateAndResetPassword,
  requestPasswordReset,
  confirmPasswordReset
} from '../services/authService.js';

let pendingAvatarDataUrl = '';

export function renderAuth(container, onAuthenticated) {
  const mode = appState.authTab || 'login';
  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';
  const isReset = mode === 'reset';

  container.innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <div style="display:flex; align-items:center; gap:0.75rem; margin-bottom:1rem;">
          <div class="brand-logo" aria-hidden="true">TÖ</div>
          <div>
            <h1 class="brand-title" style="font-size:1.25rem;">Türkçe Öğreniyorum</h1>
            <p class="brand-sub">Web ve Mobil Ortak Öğrenci Hesabı</p>
          </div>
        </div>

        ${!isForgot && !isReset ? `
          <div class="tab-row" role="tablist" style="margin-bottom:1rem;">
            <button type="button" id="tab-login" class="tab-pill ${!isRegister ? 'active' : ''}" role="tab" aria-selected="${!isRegister}">
              Giriş Yap
            </button>
            <button type="button" id="tab-register" class="tab-pill ${isRegister ? 'active' : ''}" role="tab" aria-selected="${isRegister}">
              Yeni Hesap Oluştur
            </button>
          </div>
        ` : ''}

        ${isReset ? renderResetForm() : isForgot ? renderForgotForm() : isRegister ? renderRegisterForm() : renderLoginForm()}

        <div style="margin-top:1rem; padding-top:0.75rem; border-top:1px solid var(--border); font-size:0.78rem; color:var(--text-muted);">
          <div>• ☁️ Hesabınız ve tüm çalışma verileriniz bulut veritabanında saklanır; aynı e-posta ve şifreyle hem PC hem telefondan giriş yapabilirsiniz.</div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('tab-login')?.addEventListener('click', () => {
    appState.authTab = 'login';
    renderAuth(container, onAuthenticated);
  });

  document.getElementById('tab-register')?.addEventListener('click', () => {
    appState.authTab = 'register';
    renderAuth(container, onAuthenticated);
  });

  document.getElementById('btn-goto-forgot')?.addEventListener('click', () => {
    appState.authTab = 'forgot';
    renderAuth(container, onAuthenticated);
  });

  document.getElementById('btn-back-to-login')?.addEventListener('click', () => {
    appState.recoveryToken = '';
    appState.authTab = 'login';
    renderAuth(container, onAuthenticated);
  });

  if (mode === 'login') {
    const form = document.getElementById('login-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('auth-error');
      const btn = document.getElementById('login-submit');
      errBox.textContent = '';
      btn.disabled = true;
      try {
        const user = await loginStudent({
          email: document.getElementById('login-email').value,
          password: document.getElementById('login-password').value
        });
        pendingAvatarDataUrl = '';
        showToast(`Hoş geldin, ${user.firstName}!`, 'success');
        onAuthenticated(user);
      } catch (err) {
        errBox.textContent = err.message || 'Giriş yapılamadı.';
      } finally {
        btn.disabled = false;
      }
    });
  } else if (mode === 'forgot') {
    document.getElementById('verify-reset-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('auth-error');
      const okBox = document.getElementById('auth-success');
      const btn = document.getElementById('verify-reset-submit');
      errBox.textContent = '';
      if (okBox) okBox.textContent = '';
      btn.disabled = true;
      try {
        const msg = await verifyBirthDateAndResetPassword({
          email: document.getElementById('vr-email').value,
          firstName: document.getElementById('vr-first').value,
          lastName: document.getElementById('vr-last').value,
          birthDate: document.getElementById('vr-birth').value,
          newPassword: document.getElementById('vr-new-pw').value,
          newPasswordConfirm: document.getElementById('vr-new-pw2').value
        });
        showToast(msg, 'success', 6000);
        appState.authTab = 'login';
        renderAuth(container, onAuthenticated);
      } catch (err) {
        errBox.textContent = err.message || 'Şifre yenilenemedi.';
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById('email-forgot-btn')?.addEventListener('click', async () => {
      const errBox = document.getElementById('auth-error');
      const okBox = document.getElementById('auth-success');
      const btn = document.getElementById('email-forgot-btn');
      errBox.textContent = '';
      if (okBox) okBox.textContent = '';
      btn.disabled = true;
      try {
        const email = document.getElementById('vr-email').value;
        const msg = await requestPasswordReset({ email });
        if (okBox) okBox.textContent = msg;
      } catch (err) {
        errBox.textContent = err.message;
      } finally {
        btn.disabled = false;
      }
    });
  } else if (mode === 'reset') {
    const form = document.getElementById('reset-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('auth-error');
      const btn = document.getElementById('reset-submit');
      errBox.textContent = '';
      btn.disabled = true;
      try {
        const msg = await confirmPasswordReset({
          recoveryToken: appState.recoveryToken,
          newPassword: document.getElementById('reset-password').value,
          newPasswordConfirm: document.getElementById('reset-password-confirm').value
        });
        appState.recoveryToken = '';
        appState.authTab = 'login';
        showToast(msg, 'success', 6000);
        renderAuth(container, onAuthenticated);
      } catch (err) {
        errBox.textContent = err.message || 'Şifre sıfırlanamadı.';
      } finally {
        btn.disabled = false;
      }
    });
  } else {
    const fileInput = document.getElementById('reg-avatar');
    const previewWrap = document.getElementById('reg-avatar-preview');
    fileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      const errBox = document.getElementById('auth-error');
      errBox.textContent = '';
      if (!file) {
        pendingAvatarDataUrl = '';
        previewWrap.innerHTML = '';
        return;
      }
      try {
        pendingAvatarDataUrl = await processAvatarFile(file);
        previewWrap.innerHTML = renderAvatarHtml({ firstName: 'Ö', lastName: 'F', avatarDataUrl: pendingAvatarDataUrl });
      } catch (err) {
        pendingAvatarDataUrl = '';
        fileInput.value = '';
        errBox.textContent = err.message;
      }
    });

    const form = document.getElementById('register-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('auth-error');
      const btn = document.getElementById('reg-submit');
      errBox.textContent = '';
      btn.disabled = true;
      try {
        const user = await registerStudent({
          firstName: document.getElementById('reg-first').value,
          lastName: document.getElementById('reg-last').value,
          email: document.getElementById('reg-email').value,
          birthDate: document.getElementById('reg-birth').value,
          password: document.getElementById('reg-password').value,
          passwordConfirm: document.getElementById('reg-password-confirm').value,
          avatarDataUrl: pendingAvatarDataUrl
        });
        pendingAvatarDataUrl = '';
        showToast(`Hesabın oluşturuldu, hoş geldin ${user.firstName}!`, 'success');
        onAuthenticated(user);
      } catch (err) {
        errBox.textContent = err.message || 'Kayıt tamamlanamadı.';
      } finally {
        btn.disabled = false;
      }
    });
  }
}

function renderLoginForm() {
  return `
    <form id="login-form" novalidate>
      <div class="form-group">
        <label class="form-label" for="login-email">E-posta Adresi</label>
        <input id="login-email" class="input" type="email" autocomplete="email" placeholder="ornek@posta.com" required />
      </div>
      <div class="form-group">
        <label class="form-label" for="login-password">Şifre</label>
        <input id="login-password" class="input" type="password" autocomplete="current-password" placeholder="Şifrenizi girin" required />
      </div>
      <p id="auth-error" style="color:var(--danger); font-size:0.86rem; font-weight:600; min-height:1.25rem; margin:0.25rem 0 0.65rem;"></p>
      <button id="login-submit" type="submit" class="btn btn-primary" style="width:100%;">Giriş Yap</button>
      <div style="text-align:right; margin-top:0.6rem;">
        <button type="button" id="btn-goto-forgot" style="background:none; border:none; color:var(--primary); font-weight:600; font-size:0.86rem; cursor:pointer; padding:0.25rem;">
          Şifremi Unuttum
        </button>
      </div>
    </form>
  `;
}

function renderForgotForm() {
  return `
    <form id="verify-reset-form" novalidate>
      <h2 class="section-title" style="margin-bottom:0.35rem;">Şifre Sıfırlama</h2>
      <p class="muted" style="margin:0 0 0.85rem;">
        E-posta beklemeden kimliğinizi <strong>Ad, Soyad ve Doğum Tarihi</strong> ile doğrulayıp anında yeni şifre belirleyebilirsiniz.
      </p>
      <div class="form-group">
        <label class="form-label" for="vr-email">Kayıtlı E-posta Adresi *</label>
        <input id="vr-email" class="input" type="email" autocomplete="email" placeholder="ornek@posta.com" required />
      </div>
      <div class="grid-2" style="gap:0.6rem;">
        <div class="form-group">
          <label class="form-label" for="vr-first">Adı *</label>
          <input id="vr-first" class="input" type="text" placeholder="Kayıtlı adınız" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="vr-last">Soyadı *</label>
          <input id="vr-last" class="input" type="text" placeholder="Kayıtlı soyadınız" required />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label" for="vr-birth">Doğum Tarihi *</label>
        <input id="vr-birth" class="input" type="date" required />
      </div>
      <div class="grid-2" style="gap:0.6rem;">
        <div class="form-group">
          <label class="form-label" for="vr-new-pw">Yeni Şifre *</label>
          <input id="vr-new-pw" class="input" type="password" placeholder="En az 6 karakter" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="vr-new-pw2">Yeni Şifre Tekrarı *</label>
          <input id="vr-new-pw2" class="input" type="password" placeholder="Şifreyi tekrarlayın" required />
        </div>
      </div>
      <p id="auth-error" style="color:var(--danger); font-size:0.86rem; font-weight:600; min-height:1.1rem; margin:0.2rem 0;"></p>
      <p id="auth-success" style="color:var(--success); font-size:0.86rem; font-weight:600; min-height:1.1rem; margin:0.2rem 0 0.6rem;"></p>
      <button id="verify-reset-submit" type="submit" class="btn btn-primary" style="width:100%;">Doğrula ve Yeni Şifreyi Kaydet</button>
      <button type="button" id="email-forgot-btn" class="btn btn-outline btn-sm" style="width:100%; margin-top:0.5rem;">Alternatif: E-posta ile Bağlantı Gönder</button>
      <button type="button" id="btn-back-to-login" class="btn btn-outline btn-sm" style="width:100%; margin-top:0.5rem;">← Giriş Ekranına Dön</button>
    </form>
  `;
}

function renderResetForm() {
  return `
    <form id="reset-form" novalidate>
      <h2 class="section-title" style="margin-bottom:0.35rem;">Yeni Şifre Belirle</h2>
      <p class="muted" style="margin:0 0 0.9rem;">
        Hesabınız için en az 6 karakterden oluşan yeni bir şifre belirleyin.
      </p>
      <div class="form-group">
        <label class="form-label" for="reset-password">Yeni Şifre</label>
        <input id="reset-password" class="input" type="password" autocomplete="new-password" placeholder="En az 6 karakter" required />
      </div>
      <div class="form-group">
        <label class="form-label" for="reset-password-confirm">Yeni Şifre Tekrarı</label>
        <input id="reset-password-confirm" class="input" type="password" autocomplete="new-password" placeholder="Yeni şifreyi tekrarlayın" required />
      </div>
      <p id="auth-error" style="color:var(--danger); font-size:0.86rem; font-weight:600; min-height:1.25rem; margin:0.25rem 0 0.65rem;"></p>
      <button id="reset-submit" type="submit" class="btn btn-primary" style="width:100%;">Yeni Şifremi Kaydet</button>
      <button type="button" id="btn-back-to-login" class="btn btn-outline" style="width:100%; margin-top:0.55rem;">← Vazgeç ve Girişe Dön</button>
    </form>
  `;
}

function renderRegisterForm() {
  return `
    <form id="register-form" novalidate>
      <div class="grid-2" style="gap:0.65rem;">
        <div class="form-group">
          <label class="form-label" for="reg-first">Adı *</label>
          <input id="reg-first" class="input" type="text" required placeholder="Adınız" />
        </div>
        <div class="form-group">
          <label class="form-label" for="reg-last">Soyadı *</label>
          <input id="reg-last" class="input" type="text" required placeholder="Soyadınız" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label" for="reg-email">E-posta Adresi *</label>
        <input id="reg-email" class="input" type="email" autocomplete="email" required placeholder="ornek@posta.com" />
      </div>
      <div class="form-group">
        <label class="form-label" for="reg-birth">Doğum Tarihi * <span class="muted">(Şifre kurtarma için)</span></label>
        <input id="reg-birth" class="input" type="date" required />
      </div>
      <div class="grid-2" style="gap:0.65rem;">
        <div class="form-group">
          <label class="form-label" for="reg-password">Şifre *</label>
          <input id="reg-password" class="input" type="password" autocomplete="new-password" required placeholder="En az 6 karakter" />
        </div>
        <div class="form-group">
          <label class="form-label" for="reg-password-confirm">Şifre Tekrarı *</label>
          <input id="reg-password-confirm" class="input" type="password" autocomplete="new-password" required placeholder="Şifreyi tekrarlayın" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label" for="reg-avatar">Profil Fotoğrafı (PNG, JPG veya WebP, en fazla 2 MB)</label>
        <div style="display:flex; align-items:center; gap:0.65rem;">
          <input id="reg-avatar" class="input" type="file" accept="image/png,image/jpeg,image/webp" />
          <span id="reg-avatar-preview">${pendingAvatarDataUrl ? renderAvatarHtml({ firstName: 'Ö', lastName: 'F', avatarDataUrl: pendingAvatarDataUrl }) : ''}</span>
        </div>
      </div>
      <p id="auth-error" style="color:var(--danger); font-size:0.86rem; font-weight:600; min-height:1.25rem; margin:0.25rem 0 0.65rem;"></p>
      <button id="reg-submit" type="submit" class="btn btn-primary" style="width:100%;">Hesap Oluştur ve Başla</button>
    </form>
  `;
}
