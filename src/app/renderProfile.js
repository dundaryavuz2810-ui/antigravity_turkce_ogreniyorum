import { VOCAB_CARDS } from '../data/vocabData.js';
import { getDailySummary } from '../services/timerService.js';
import { computeStudentAssessment } from '../services/assessmentService.js';
import { getValidationReport } from '../services/questionService.js';
import {
  updateStudentProfile,
  changeStudentPassword,
  processAvatarFile,
  logoutStudent
} from '../services/authService.js';
import { exportAccountBackup, validateAndMergeBackup, saveUserProgress } from '../services/storageService.js';
import { appState, escapeHtml, renderAvatarHtml, showToast } from './state.js';

export function renderProfile() {
  const user = appState.user;
  const progress = appState.progress;
  const daily = getDailySummary(progress);
  const assessment = computeStudentAssessment(progress);
  const report = getValidationReport();
  const fullName = `${user.firstName} ${user.lastName}`.trim();

  const learnedWords = VOCAB_CARDS.filter((w) => progress.vocabStatus?.[w.id] === 'learned');

  return `
    <div class="card" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:1rem;">
      <div style="display:flex; align-items:center; gap:1rem;">
        ${renderAvatarHtml(user, 'lg')}
        <div>
          <h2 class="section-title" style="margin:0;">${escapeHtml(fullName)}</h2>
          <div class="muted">${escapeHtml(user.email)}${user.birthDate ? ` · Doğum Tarihi: ${escapeHtml(user.birthDate)}` : ''}</div>
          <div style="display:flex; gap:0.45rem; flex-wrap:wrap; margin-top:0.45rem;">
            <span class="badge badge-primary">Seviye: ${escapeHtml(progress.currentLevel)}</span>
            <span class="badge badge-accent">Önerilen Düzey: ${escapeHtml(assessment.recommendedLevel)}</span>
          </div>
        </div>
      </div>
      <button type="button" id="profile-logout-btn" class="btn btn-outline">Çıkış Yap</button>
    </div>

    <!-- Öğrenci Özeti İstatistikleri -->
    <div class="grid-4">
      <div class="card card-compact">
        <div class="muted">Bugünkü Çalışma</div>
        <div style="font-size:1.3rem; font-weight:800;">${daily.todayMinutes} / 60 dk</div>
      </div>
      <div class="card card-compact">
        <div class="muted">Çözülen Soru</div>
        <div style="font-size:1.3rem; font-weight:800;">${assessment.totalSolved}</div>
      </div>
      <div class="card card-compact">
        <div class="muted">Konuşma Pratiği</div>
        <div style="font-size:1.3rem; font-weight:800;">${assessment.speakingDone} oturum</div>
      </div>
      <div class="card card-compact">
        <div class="muted">Öğrenilen Kelime</div>
        <div style="font-size:1.3rem; font-weight:800;">${assessment.vocabLearnedCount}</div>
      </div>
    </div>

    <div class="grid-2">
      <!-- Profil Bilgileri & Fotoğraf Güncelleme -->
      <section class="card">
        <h3 class="section-title">Profil Bilgilerini ve Fotoğrafı Düzenle</h3>
        <form id="profile-edit-form">
          <div class="grid-2" style="gap:0.65rem;">
            <div class="form-group">
              <label class="form-label" for="prof-first">Adı</label>
              <input id="prof-first" class="input" type="text" value="${escapeHtml(user.firstName)}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-last">Soyadı</label>
              <input id="prof-last" class="input" type="text" value="${escapeHtml(user.lastName)}" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="prof-birth">Doğum Tarihi <span class="muted">(Şifre kurtarma için)</span></label>
            <input id="prof-birth" class="input" type="date" value="${escapeHtml(user.birthDate || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="prof-avatar-input">Yeni Profil Fotoğrafı (PNG/JPG/WebP, max 2 MB)</label>
            <input id="prof-avatar-input" class="input" type="file" accept="image/png,image/jpeg,image/webp" />
          </div>
          <p id="profile-edit-msg" class="muted" style="font-weight:600;"></p>
          <button type="submit" class="btn btn-primary">Değişiklikleri Kaydet</button>
        </form>
      </section>

      <!-- Şifre Değiştirme -->
      <section class="card">
        <h3 class="section-title">Şifre Değiştir</h3>
        <form id="password-change-form">
          <div class="form-group">
            <label class="form-label" for="pw-current">Mevcut Şifre</label>
            <input id="pw-current" class="input" type="password" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="pw-new">Yeni Şifre (en az 6 karakter)</label>
            <input id="pw-new" class="input" type="password" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="pw-confirm">Yeni Şifre Tekrarı</label>
            <input id="pw-confirm" class="input" type="password" required />
          </div>
          <p id="pw-change-msg" class="muted" style="font-weight:600;"></p>
          <button type="submit" class="btn btn-outline">Şifreyi Güncelle</button>
        </form>
      </section>
    </div>

    <div class="grid-2">
      <!-- Sınav Sonuçları & Konuşma Geçmişi -->
      <section class="card">
        <h3 class="section-title">Sınav Sonuçlarım (${(progress.exams || []).length})</h3>
        ${(progress.exams || []).length === 0
          ? `<p class="muted">Henüz tamamlanmış sınav kaydınız bulunmuyor.</p>`
          : `<div style="display:flex; flex-direction:column; gap:0.5rem; max-height:240px; overflow-y:auto;">
              ${[...(progress.exams || [])].reverse().slice(0, 10).map((ex) => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:0.55rem 0.7rem; background:var(--surface-muted); border-radius:9px;">
                  <div>
                    <strong style="font-size:0.88rem;">${escapeHtml(ex.modeLabel || ex.level)}</strong>
                    <div class="muted" style="font-size:0.76rem;">${escapeHtml(ex.date || '')} · ${ex.correct}/${ex.total} doğru</div>
                  </div>
                  <span class="badge ${ex.pct >= 70 ? 'badge-primary' : 'badge-warn'}">%${ex.pct}</span>
                </div>
              `).join('')}
            </div>`
        }

        <h3 class="section-title" style="margin-top:1.1rem;">Konuşma Pratiği Gelişimi</h3>
        ${(progress.speakingSessions || []).length === 0
          ? `<p class="muted">Konuşma Akademisi oturumlarınız burada listelenir.</p>`
          : `<div style="display:flex; flex-direction:column; gap:0.45rem; max-height:180px; overflow-y:auto;">
              ${[...(progress.speakingSessions || [])].reverse().slice(0, 6).map((s) => `
                <div style="padding:0.5rem 0.65rem; background:var(--surface-muted); border-radius:9px; font-size:0.85rem;">
                  <strong>${escapeHtml(s.title)}</strong> <span class="muted">(${s.wordCount} kelime)</span>
                  <div class="muted">${escapeHtml((s.transcript || '').slice(0, 90))}${(s.transcript || '').length > 90 ? '...' : ''}</div>
                </div>
              `).join('')}
            </div>`
        }
      </section>

      <!-- Öğrenilen Kelimeler, Soru Bankası Kontrolü & Hesap Yedekleme -->
      <section class="card">
        <h3 class="section-title">Öğrendiğim Kelimeler (${learnedWords.length})</h3>
        ${learnedWords.length === 0
          ? `<p class="muted">Kelime Çalış bölümünde "Öğrendim" olarak işaretlediğiniz kelimeler burada görünür.</p>`
          : `<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:1rem;">
              ${learnedWords.map((w) => `<span class="badge badge-primary">${escapeHtml(w.word)} (${w.level})</span>`).join('')}
            </div>`
        }

        <h3 class="section-title" style="margin-top:0.85rem;">Soru Havuzu Otomatik Doğrulama</h3>
        ${report ? `
          <div style="padding:0.65rem; border-radius:10px; background:var(--surface-muted); font-size:0.84rem; margin-bottom:0.85rem;">
            <div><strong>Toplam:</strong> ${report.total.toLocaleString('tr-TR')} / ${report.targetTotal.toLocaleString('tr-TR')} · <strong>Durum:</strong> ${report.isHealthy ? '✅ Sağlıklı' : '⚠️ Uyarı'}</div>
            <div class="muted">A1: ${report.counts.A1} · A2: ${report.counts.A2} · B1: ${report.counts.B1} · B2: ${report.counts.B2}</div>
            <div class="muted">Tekrarlanan: ${report.duplicateCount} · Hatalı anahtar: ${report.invalidAnswerCount}</div>
          </div>
        ` : `<p class="muted">Soru havuzu yükleniyor...</p>`}

        <h3 class="section-title">Hesap Verisi Yedekleme</h3>
        <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
          <button type="button" id="btn-export-backup" class="btn btn-sm btn-outline">JSON Yedeği İndir</button>
          <label class="btn btn-sm btn-outline" style="cursor:pointer;">
            Yedekten Geri Yükle
            <input type="file" id="input-import-backup" accept="application/json" class="sr-only" />
          </label>
        </div>
      </section>
    </div>
  `;
}

export function bindProfileEvents(onRefresh) {
  document.getElementById('profile-logout-btn')?.addEventListener('click', () => {
    logoutStudent();
    appState.user = null;
    appState.progress = null;
    appState.profileMenuOpen = false;
    onRefresh();
  });

  document.getElementById('profile-edit-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('profile-edit-msg');
    try {
      const file = document.getElementById('prof-avatar-input')?.files?.[0];
      let avatarDataUrl;
      if (file) {
        avatarDataUrl = await processAvatarFile(file);
      }
      const updated = await updateStudentProfile(appState.user.id, {
        firstName: document.getElementById('prof-first').value,
        lastName: document.getElementById('prof-last').value,
        birthDate: document.getElementById('prof-birth')?.value,
        avatarDataUrl
      });
      appState.user = updated;
      showToast('Profil bilgileriniz güncellendi.', 'success');
      onRefresh();
    } catch (err) {
      if (msg) {
        msg.style.color = 'var(--danger)';
        msg.textContent = err.message;
      }
    }
  });

  document.getElementById('password-change-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('pw-change-msg');
    try {
      await changeStudentPassword(appState.user.id, {
        currentPassword: document.getElementById('pw-current').value,
        newPassword: document.getElementById('pw-new').value,
        newPasswordConfirm: document.getElementById('pw-confirm').value
      });
      e.target.reset();
      showToast('Şifreniz başarıyla değiştirildi.', 'success');
      if (msg) {
        msg.style.color = 'var(--success)';
        msg.textContent = 'Şifre güncellendi.';
      }
    } catch (err) {
      if (msg) {
        msg.style.color = 'var(--danger)';
        msg.textContent = err.message;
      }
    }
  });

  document.getElementById('btn-export-backup')?.addEventListener('click', () => {
    const json = exportAccountBackup(appState.user, appState.progress);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = String(appState.user.email || 'ogrenci').replace(/[^a-zA-Z0-9._-]/g, '_');
    a.download = `turkce_ogreniyorum_${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('input-import-backup')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        appState.progress = validateAndMergeBackup(String(reader.result || ''), appState.user.id, appState.progress);
        saveUserProgress(appState.user.id, appState.progress);
        showToast('Hesap yedeğiniz başarıyla yüklendi.', 'success');
        onRefresh();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
    reader.readAsText(file);
  });
}
