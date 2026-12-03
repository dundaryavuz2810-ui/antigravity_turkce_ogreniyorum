import { LEVELS } from '../data/categories.js';
import { computeStudentAssessment } from '../services/assessmentService.js';
import { getValidationReport } from '../services/questionService.js';
import { startNewExamSession } from './renderExams.js';
import { appState, escapeHtml } from './state.js';

export function renderProgress() {
  const p = appState.progress;
  const a = computeStudentAssessment(p);
  const report = getValidationReport();

  return `
    <div class="card">
      <span class="badge badge-primary">Kişisel Gelişim Raporu</span>
      <h2 class="section-title" style="margin-top:0.35rem;">Öğrenme İstatistiklerin ve Zayıf Konu Analizi</h2>
      <p class="muted" style="margin:0;">
        Çoklu beceri değerlendirmesine göre önerilen seviye: <strong>${escapeHtml(a.recommendedLevel)}</strong> (Çözdüğün soru: ${a.totalSolved}, Konuşma: ${a.speakingDone}, Yazma: ${a.writingDone}).
      </p>
    </div>

    <div class="grid-4">
      ${LEVELS.map((lvl) => {
        const stat = a.levelAccuracy[lvl];
        return `
          <div class="card card-compact">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong>${lvl} Seviyesi</strong>
              <span class="badge badge-primary">%${stat.pct}</span>
            </div>
            <div class="muted" style="margin:0.3rem 0 0.5rem;">${stat.solved} çözüldü · ${stat.wrong} yanlış</div>
            <div class="progress-track" style="height:8px;">
              <div class="progress-fill" style="width:${stat.pct}%;"></div>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <div class="grid-2">
      <section class="card">
        <h3 class="section-title">En Çok Hata Yapılan Konular</h3>
        ${a.weakTopics.length === 0 ? `
          <p class="muted">Harika! Kayıtlı yanlış sorunuz bulunmuyor. B1 ve B2 sınavlarıyla kendinizi test edebilirsiniz.</p>
        ` : `
          <div style="display:grid; gap:0.55rem;">
            ${a.weakTopics.map((wt) => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:0.6rem 0.75rem; background:var(--surface-muted); border-radius:10px;">
                <div>
                  <strong>${escapeHtml(wt.category)}</strong>
                  <div class="muted" style="font-size:0.78rem;">${wt.errorCount} yanlış soru kayıtlı</div>
                </div>
                <button type="button" class="btn btn-sm btn-outline" data-focus-topic="${escapeHtml(wt.category)}">Bu Konuyu Çalış</button>
              </div>
            `).join('')}
          </div>
        `}
      </section>

      <section class="card">
        <h3 class="section-title">Soru Havuzu Doğrulama Raporu</h3>
        ${report ? `
          <div style="display:grid; gap:0.4rem; font-size:0.88rem;">
            <div><strong>Toplam Doğrulanmış Soru:</strong> ${report.total.toLocaleString('tr-TR')} / ${report.targetTotal.toLocaleString('tr-TR')}</div>
            <div><strong>Dağılım:</strong> A1 (${report.counts.A1}), A2 (${report.counts.A2}), B1 (${report.counts.B1}), B2 (${report.counts.B2})</div>
            <div><strong>Tekrar Kontrolü:</strong> ${report.duplicateCount} tekrar</div>
            <div><strong>Cevap Anahtarı Kontrolü:</strong> ${report.invalidAnswerCount} hata</div>
            <div><strong>Genel Sağlık:</strong> ${report.isHealthy ? '✅ Tüm kontroller başarılı' : '⚠️ Sorun tespit edildi'}</div>
          </div>
        ` : `<p class="muted">Soru havuzu yükleniyor...</p>`}
      </section>
    </div>
  `;
}

export function bindProgressEvents(onNavigateExams) {
  document.querySelectorAll('[data-focus-topic]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.focusTopic;
      if (startNewExamSession({ mode: 'topic', level: appState.progress?.currentLevel || 'B1', category: cat, count: 15 })) {
        onNavigateExams();
      }
    });
  });
}
