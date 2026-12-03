import { appState, escapeHtml, renderAvatarHtml, showToast } from './state.js';
import {
  loginStudent,
  registerStudent,
  processAvatarFile,
  getSupabaseConfig
} from '../services/authService.js';

let pendingAvatarDataUrl = '';

export function renderAuth(container, onAuthenticated) {
  const isRegister = appState.authTab === 'register';
  const sbConfigured = Boolean(getSupabaseConfig());

  container.innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <div style="display:flex; align-items:center; gap:0.75rem; margin-bottom:1rem;">
          <div class="brand-logo" aria-hidden="true">TÖ</div>
          <div>
            <h1 class="brand-title" style="font-size:1.25rem;">Türkçe Öğreniyorum</h1>
            <p class="brand-sub">Kişisel Öğrenci Hesabı ve Gelişim Platformu</p>
          </div>
        </div>

        <div class="tab-row" role="tablist" style="margin-bottom:1rem;">
          <button type="button" id="tab-login" class="tab-pill ${!isRegister ? 'active' : ''}" role="tab" aria-selected="${!isRegister}">
            Giriş Yap
          </button>
          <button type="button" id="tab-register" class="tab-pill ${isRegister ? 'active' : ''}" role="tab" aria-selected="${isRegister}">
            Yeni Hesap Oluştur
          </button>
        </div>

        ${isRegister ? renderRegisterForm() : renderLoginForm()}

        <div style="margin-top:1rem; padding-top:0.75rem; border-top:1px solid var(--border); font-size:0.78rem; color:var(--text-muted);">
          <div>• Her öğrencinin sınav, kelime, konuşma ve çalışma süresi verileri hesabına özel saklanır.</div>
          <div>• Şifreler hiçbir zaman düz metin olarak saklanmaz (PBKDF2 özetleme${sbConfigured ? ' + Supabase Auth aktif' : ''}).</div>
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

  if (!isRegister) {
    const form = document.getElementById('login-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('auth-error');
      const btn = document.getElementById('login-submit');
      errBox.textContent = '';
      btn.disabled = true;
      try {
        const user = await loginStudent({
          identifier: document.getElementById('login-identifier').value,
          password: document.getElementById('login-password').value
        });
        pendingAvatarDataUrl = '';
        showToast(`Tekrar hoş geldin, ${user.firstName}!`, 'success');
        onAuthenticated(user);
      } catch (err) {
        errBox.textContent = err.message || 'Giriş yapılamadı.';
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
          username: document.getElementById('reg-username').value,
          email: document.getElementById('reg-email').value,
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
        <label class="form-label" for="login-identifier">Kullanıcı Adı veya E-posta</label>
        <input id="login-identifier" class="input" type="text" autocomplete="username" placeholder="ör. ayseyilmaz veya ayse@ornek.com" required />
      </div>
      <div class="form-group">
        <label class="form-label" for="login-password">Şifre</label>
        <input id="login-password" class="input" type="password" autocomplete="current-password" placeholder="Şifrenizi girin" required />
      </div>
      <p id="auth-error" style="color:var(--danger); font-size:0.86rem; font-weight:600; min-height:1.25rem; margin:0.25rem 0 0.65rem;"></p>
      <button id="login-submit" type="submit" class="btn btn-primary" style="width:100%;">Giriş Yap</button>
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
        <label class="form-label" for="reg-username">Kullanıcı Adı *</label>
        <input id="reg-username" class="input" type="text" required placeholder="En az 3 karakter (ör. elif_kara)" />
      </div>
      <div class="form-group">
        <label class="form-label" for="reg-email">E-posta Adresi *</label>
        <input id="reg-email" class="input" type="email" required placeholder="ornek@posta.com" />
      </div>
      <div class="grid-2" style="gap:0.65rem;">
        <div class="form-group">
          <label class="form-label" for="reg-password">Şifre *</label>
          <input id="reg-password" class="input" type="password" required placeholder="En az 6 karakter" />
        </div>
        <div class="form-group">
          <label class="form-label" for="reg-password-confirm">Şifre Tekrarı *</label>
          <input id="reg-password-confirm" class="input" type="password" required placeholder="Şifreyi tekrarlayın" />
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
