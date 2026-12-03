import { LEVELS } from '../data/categories.js';
import { computeStudentAssessment } from '../services/assessmentService.js';
import { startNewExamSession } from './renderExams.js';
import { appState, escapeHtml, showToast } from './state.js';

let expandedWrongId = null;

export function renderProgress() {
  const p = appState.progress;
  const a = computeStudentAssessment(p);
  const exams = Array.isArray(p?.exams) ? p.exams : [];
  const max7 = Math.max(60, ...a.last7.map((d) => d.minutes));

  return `
    <div class="card">
      <span class="badge badge-primary">Kişisel Gelişim ve Hata Analizi</span>
      <h2 class="section-title" style="margin-top:0.35rem;">Gelişim Özeti</h2>
      <p class="muted" style="margin:0;">
        Önerilen düzey: <strong>${escapeHtml(a.recommendedLevel)}</strong> ·
        Konuşma: <strong>${a.speakingDone}</strong> · Dinleme: <strong>${a.listeningDone}</strong> · Okuma: <strong>${a.readingDone}</strong>
      </p>
    </div>

    <!-- Gerçek Sınav & Doğruluk Metrikleri -->
    <div class="grid-4">
      <div class="card card-compact">
        <div class="muted">Sınav / Çözülen Soru</div>
        <div style="font-size:1.25rem; font-weight:800;">${a.totalExams} sınav · ${a.totalAnswered} soru</div>
      </div>
      <div class="card card-compact" style="background:var(--success-soft);">
        <div class="muted" style="color:#166534;">Doğru / Yanlış / Boş</div>
        <div style="font-size:1.15rem; font-weight:800; color:#14532d;">
          ${a.totalCorrect} D · ${a.totalWrong} Y · ${a.totalBlank} B
        </div>
      </div>
      <div class="card card-compact">
        <div class="muted">Genel Başarı Oranı</div>
        <div style="font-size:1.25rem; font-weight:800; color:var(--primary);">
          ${a.overallAccuracyPct !== null ? `%${a.overallAccuracyPct}` : 'Henüz yeterli veri yok'}
        </div>
      </div>
      <div class="card card-compact">
        <div class="muted">30 Günlük Çalışma</div>
        <div style="font-size:1.25rem; font-weight:800; color:var(--accent);">${a.minutes30Days} dk (${a.activeDays30} gün)</div>
      </div>
    </div>

    <!-- Seviyelere Göre Gerçek Başarı -->
    <div class="grid-4">
      ${LEVELS.map((lvl) => {
        const stat = a.levelAccuracy[lvl];
        const hasData = stat.answered > 0;
        return `
          <div class="card card-compact">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong>${lvl} Seviyesi</strong>
              <span class="badge ${hasData ? 'badge-primary' : ''}">${hasData ? `%${stat.pct}` : 'Veri yok'}</span>
            </div>
            <div class="muted" style="margin:0.3rem 0 0.5rem; font-size:0.8rem;">
              ${stat.correct} doğru · ${stat.wrong} yanlış · ${stat.blank} boş
            </div>
            <div class="progress-track" style="height:8px;">
              <div class="progress-fill" style="width:${hasData ? stat.pct : 0}%;"></div>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <!-- Kişisel Çalışma Önerileri & En Çok Hata Yapılan Konular -->
    <div class="grid-2">
      <section class="card">
        <h3 class="section-title">En Çok Hata Yapılan Konular ve Konu Analizi</h3>
        ${a.topicStats.length === 0 ? `
          <p class="muted">Henüz yeterli sınav verisi yok. İlk sınavınızı tamamladığınızda konu bazlı doğru, yanlış ve öneriler burada görünecektir.</p>
        ` : `
          <div style="display:grid; gap:0.6rem; max-height:360px; overflow-y:auto;">
            ${a.topicStats.map((t) => `
              <div style="padding:0.75rem; background:var(--surface-muted); border-radius:10px; border-left:4px solid ${t.wrong > 0 ? 'var(--danger)' : 'var(--success)'};">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
                  <strong>${escapeHtml(t.category)}</strong>
                  <span class="badge ${t.accuracyPct !== null && t.accuracyPct < 70 ? 'badge-warn' : 'badge-primary'}">
                    ${t.accuracyPct !== null ? `Başarı: %${t.accuracyPct}` : 'Boş bırakıldı'}
                  </span>
                </div>
                <div class="muted" style="font-size:0.82rem; margin:0.25rem 0;">
                  ${t.answered} soru çözüldü · ${t.correct} doğru · ${t.wrong} yanlış${t.blank > 0 ? ` · ${t.blank} boş` : ''}
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap; margin-top:0.35rem;">
                  <span class="muted" style="font-size:0.8rem;">${escapeHtml(t.suggestion)}</span>
                  <button type="button" class="btn btn-sm btn-outline" data-focus-topic="${escapeHtml(t.category)}">Tekrar Çalış</button>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </section>

      <section class="card">
        <h3 class="section-title">Kişisel Çalışma Önerileri</h3>
        ${a.recommendations.length === 0 ? `
          <p class="muted">Henüz yeterli veri yok. Bir sınav tamamladığınızda veya kelime işaretlediğinizde kişisel öneriler burada oluşturulur.</p>
        ` : `
          <div style="display:grid; gap:0.6rem;">
            ${a.recommendations.map((rec) => `
              <div style="padding:0.75rem; background:var(--surface-muted); border-radius:10px;">
                <strong style="font-size:0.9rem;">${escapeHtml(rec.title)}</strong>
                <p class="muted" style="margin:0.2rem 0 0.45rem; font-size:0.82rem;">${escapeHtml(rec.detail)}</p>
                ${rec.actionType === 'topic' ? `
                  <button type="button" class="btn btn-sm btn-primary" data-focus-topic="${escapeHtml(rec.category)}">${escapeHtml(rec.actionLabel)}</button>
                ` : rec.actionType === 'wrong_review' ? `
                  <button type="button" id="btn-retry-all-wrong" class="btn btn-sm btn-accent">${escapeHtml(rec.actionLabel)}</button>
                ` : rec.actionType === 'vocab' ? `
                  <button type="button" class="btn btn-sm btn-outline" data-nav="vocab">${escapeHtml(rec.actionLabel)}</button>
                ` : ''}
              </div>
            `).join('')}
          </div>
        `}
      </section>
    </div>

    <!-- Yanlış Sorular İnceleme Listesi -->
    <section class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem; margin-bottom:0.75rem;">
        <h3 class="section-title" style="margin:0;">Hatalı Cevaplanan Sorular (${a.wrongDetails.length})</h3>
        ${a.wrongCount > 0 ? `<button type="button" id="btn-solve-wrong-questions" class="btn btn-sm btn-primary">Yanlış Soruları Yeniden Çöz (${a.wrongCount})</button>` : ''}
      </div>

      ${a.wrongDetails.length === 0 ? `
        <p class="muted">${a.totalExams === 0 ? 'Henüz sınav verisi yok.' : 'Sınavlarda kayıtlı yanlış cevabınız bulunmuyor.'}</p>
      ` : `
        <div style="display:grid; gap:0.55rem; max-height:360px; overflow-y:auto;">
          ${a.wrongDetails.map((w) => {
            const isOpen = expandedWrongId === w.qId;
            return `
              <div style="border:1px solid var(--border); border-radius:10px; background:var(--surface-muted); padding:0.65rem 0.8rem;">
                <button type="button" data-toggle-wrong="${escapeHtml(w.qId)}" style="width:100%; background:none; border:none; text-align:left; cursor:pointer; display:flex; justify-content:space-between; align-items:center; gap:0.5rem; padding:0;">
                  <div style="min-width:0;">
                    <span class="badge">${escapeHtml(w.level)}</span>
                    <span class="badge">${escapeHtml(w.category)}</span>
                    <div style="font-weight:700; font-size:0.9rem; margin-top:0.3rem; color:var(--text);">${escapeHtml(w.prompt)}</div>
                  </div>
                  <span style="font-size:0.85rem; color:var(--primary); flex-shrink:0;">${isOpen ? '▲ Gizle' : '▼ İncele'}</span>
                </button>
                ${isOpen ? `
                  <div style="margin-top:0.6rem; padding-top:0.6rem; border-top:1px solid var(--border); font-size:0.86rem;">
                    <div style="color:#7f1d1d;">Verdiğin Cevap: <strong>${escapeHtml(w.userAnswer)}</strong></div>
                    <div style="color:#14532d; margin-top:0.2rem;">Doğru Cevap: <strong>${escapeHtml(w.correctAnswer)}</strong></div>
                    <div class="muted" style="margin-top:0.3rem;">${escapeHtml(w.explanation)}</div>
                    <div style="margin-top:0.5rem;">
                      <button type="button" class="btn btn-sm btn-outline" data-focus-topic="${escapeHtml(w.category)}">Bu Konuda Tekrar Çalış</button>
                    </div>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `}
    </section>

    <!-- 7 Günlük Grafik + Sınav Geçmişi Karşılaştırması -->
    <div class="grid-2">
      <section class="card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h3 class="section-title" style="margin:0;">Son 7 Gün Çalışma (${a.minutes7Days} dk)</h3>
          <span class="muted">30 gün: ${a.minutes30Days} dk</span>
        </div>
        <div class="weekly-chart">
          ${a.last7.map((d) => {
            const hPct = Math.round((d.minutes / max7) * 100);
            return `
              <div class="chart-col" title="${escapeHtml(d.fullDate)}: ${d.minutes} dk">
                <span style="font-size:0.72rem; font-weight:700; color:var(--text-muted);">${d.minutes}d</span>
                <div class="chart-bar-wrap"><div class="chart-bar" style="height:${Math.max(4, hPct)}%;"></div></div>
                <span style="font-size:0.74rem; font-weight:600;">${escapeHtml(d.label)}</span>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <section class="card">
        <h3 class="section-title">Sınav Sonuç Geçmişi (${exams.length})</h3>
        ${exams.length === 0 ? `
          <p class="muted">Henüz tamamlanmış sınav kaydınız bulunmuyor.</p>
        ` : `
          <div style="display:grid; gap:0.45rem; max-height:220px; overflow-y:auto;">
            ${[...exams].reverse().map((ex) => {
              const acc = Number(ex.accuracyPct ?? ex.pct ?? 0);
              const c = Number(ex.correctCount ?? ex.correct ?? 0);
              const t = Number(ex.totalQuestions ?? ex.total ?? 0);
              const b = Number(ex.blankCount ?? 0);
              const w = ex.wrongCount !== undefined ? Number(ex.wrongCount) : Math.max(0, t - c - b);
              return `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:0.55rem 0.7rem; background:var(--surface-muted); border-radius:9px;">
                  <div>
                    <strong style="font-size:0.86rem;">${escapeHtml(ex.modeLabel || ex.level)}</strong>
                    <div class="muted" style="font-size:0.75rem;">${escapeHtml(ex.date || '')} · ${c}D / ${w}Y / ${b}B</div>
                  </div>
                  <span class="badge ${acc >= 70 ? 'badge-primary' : 'badge-warn'}">%${acc}</span>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </section>
    </div>
  `;
}

export function bindProgressEvents(onNavigateExams, onRefresh) {
  document.querySelectorAll('[data-focus-topic]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.focusTopic;
      if (startNewExamSession({ mode: 'topic', level: appState.progress?.currentLevel || 'B1', category: cat, count: 15 })) {
        onNavigateExams();
      }
    });
  });

  const retryWrong = () => {
    if (startNewExamSession({ mode: 'wrong_review', count: 15 })) {
      onNavigateExams();
    } else {
      showToast('Yanlış soru listeniz boş.', 'info');
    }
  };
  document.getElementById('btn-retry-all-wrong')?.addEventListener('click', retryWrong);
  document.getElementById('btn-solve-wrong-questions')?.addEventListener('click', retryWrong);

  document.querySelectorAll('[data-toggle-wrong]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleWrong;
      expandedWrongId = expandedWrongId === id ? null : id;
      onRefresh?.();
    });
  });
}
