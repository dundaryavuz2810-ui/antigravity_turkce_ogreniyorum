import { LEVEL_DESCRIPTIONS } from '../data/categories.js';
import { getDailySummary } from '../services/timerService.js';
import { getLast7Days } from '../services/storageService.js';
import { computeStudentAssessment } from '../services/assessmentService.js';
import { appState, escapeHtml } from './state.js';

const BUCKET_ROUTES = {
  vocab: 'vocab',
  grammar: 'exams',
  listening_reading: 'listening',
  speaking: 'speaking'
};

export function renderHome(onAction) {
  const user = appState.user;
  const progress = appState.progress;
  const daily = getDailySummary(progress);
  const assessment = computeStudentAssessment(progress);
  const days = getLast7Days();
  const maxDayMin = Math.max(60, ...days.map((d) => Number(progress?.weeklyMinutes?.[d.key] || 0)));
  const currentLvl = progress?.currentLevel || 'B1';
  const totalQ = appState.bankStatus?.report?.total || 0;

  return `
    ${appState.legacyData ? `
      <div class="card card-compact" style="border-color:#0284c7; background:#f0f9ff; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem;">
        <div>
          <strong>Önceki Tarayıcı Verisi Bulundu</strong>
          <div class="muted">${escapeHtml(appState.legacyData.userName)} (${appState.legacyData.answeredCount} çözülmüş soru, ${appState.legacyData.examCount} sınav). Bu hesaba aktarmak ister misiniz?</div>
        </div>
        <div style="display:flex; gap:0.5rem;">
          <button type="button" class="btn btn-sm btn-accent" data-home-action="import-legacy">Verilerimi Hesabıma Aktar</button>
          <button type="button" class="btn btn-sm btn-outline" data-home-action="dismiss-legacy">Hayır, Temiz Başla</button>
        </div>
      </div>
    ` : ''}

    <!-- Günlük 60 Dakika Hedef Paneli -->
    <section class="card" aria-labelledby="daily-goal-heading">
      <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem; margin-bottom:0.85rem;">
        <div>
          <span class="badge badge-primary">Günlük Hedef: 60 Dakika</span>
          <h2 id="daily-goal-heading" class="section-title" style="margin-top:0.35rem;">
            Merhaba ${escapeHtml(user?.firstName || '')}, bugünkü Türkçe çalışman
          </h2>
          <p class="muted" style="margin:0;">Aktif seviye: <strong>${escapeHtml(currentLvl)}</strong> — ${escapeHtml(LEVEL_DESCRIPTIONS[currentLvl] || '')}</p>
        </div>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" data-nav="speaking">🎙️ Konuşma Pratiğine Başla</button>
          <button type="button" class="btn btn-outline" data-home-action="quick-b1b2">B1–B2 Çalış</button>
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:0.85rem;">
        <div class="card card-compact" style="background:var(--surface-muted);">
          <div class="muted">Günlük Hedef</div>
          <div style="font-size:1.3rem; font-weight:800;">${daily.goalMinutes} dakika</div>
        </div>
        <div class="card card-compact" style="background:var(--surface-muted);">
          <div class="muted">Bugünkü Çalışma</div>
          <div style="font-size:1.3rem; font-weight:800; color:var(--primary);">${daily.todayMinutes} dakika</div>
        </div>
        <div class="card card-compact" style="background:var(--surface-muted);">
          <div class="muted">Kalan Süre</div>
          <div style="font-size:1.3rem; font-weight:800;">${daily.remainingMinutes} dakika</div>
        </div>
        <div class="card card-compact" style="background:var(--surface-muted);">
          <div class="muted">Tamamlanma</div>
          <div style="font-size:1.3rem; font-weight:800; color:var(--accent);">%${daily.completionPct}</div>
        </div>
      </div>

      <div class="progress-track" aria-label="Günlük hedef ilerlemesi">
        <div class="progress-fill" style="width:${daily.completionPct}%;"></div>
      </div>
      ${daily.isGoalCompleted ? `
        <div style="margin-top:0.65rem; padding:0.55rem 0.85rem; border-radius:10px; background:var(--success-soft); color:#14532d; font-weight:700; font-size:0.88rem;">
          🎉 Tebrikler! Bugünkü 60 dakikalık Türkçe çalışma hedefini tamamladın.
        </div>
      ` : ''}

      <div class="grid-4" style="margin-top:0.95rem;">
        ${daily.buckets.map((b) => `
          <button type="button" class="card card-compact" data-nav="${BUCKET_ROUTES[b.id] || 'home'}" style="text-align:left; cursor:pointer; background:#fff;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.35rem;">
              <strong style="font-size:0.88rem;">${escapeHtml(b.title)}</strong>
              <span class="badge">${b.doneMinutes}/${b.targetMinutes} dk</span>
            </div>
            <div class="progress-track" style="height:8px;">
              <div class="progress-fill" style="width:${b.pct}%; background:${b.color};"></div>
            </div>
          </button>
        `).join('')}
      </div>
    </section>

    <!-- Doğrudan Öğrenme, Konuşma Akademisi, Küçültülmüş Sınav Başlat & Haftalık Grafik -->
    <div class="grid-2">
      <section class="card">
        <h3 class="section-title">Doğrudan Öğrenme ve Konuşma</h3>
        <p class="muted" style="margin-top:0;">B1 ve B2 ağırlıklı gerçek hayat senaryoları, dinleme ve yazma pratikleriyle akıcılık kazan.</p>
        <div style="display:grid; gap:0.55rem; margin-top:0.75rem;">
          <button type="button" class="btn btn-primary" style="justify-content:space-between;" data-nav="speaking">
            <span>🎙️ Konuşma Akademisi (15 Senaryo + Karşılıklı Diyalog)</span>
            <span>→</span>
          </button>
          <button type="button" class="btn btn-outline" style="justify-content:space-between;" data-nav="listening">
            <span>🎧 Dinleme ve Anlama (Haber, Röportaj, Akademik)</span>
            <span>→</span>
          </button>
          <button type="button" class="btn btn-outline" style="justify-content:space-between;" data-nav="reading_writing">
            <span>📖 Okuma ve Yazma Atölyesi (Anında Geri Bildirim)</span>
            <span>→</span>
          </button>
          <button type="button" class="btn btn-outline" style="justify-content:space-between;" data-nav="vocab">
            <span>🃏 Kelime Kartları ve Aralıklı Tekrar</span>
            <span>→</span>
          </button>
        </div>

        <!-- Bilinçli olarak küçültülmüş Sınava Başla şeridi -->
        <div style="margin-top:0.9rem; padding:0.7rem 0.85rem; border-radius:10px; background:var(--surface-muted); border:1px solid var(--border); display:flex; align-items:center; justify-content:space-between; gap:0.65rem; flex-wrap:wrap;">
          <div>
            <strong style="font-size:0.9rem;">📝 Sınava Başla</strong>
            <div class="muted" style="font-size:0.78rem;">${totalQ.toLocaleString('tr-TR')} soruluk doğrulanmış havuz (B1–B2 ağırlıklı)</div>
          </div>
          <div style="display:flex; gap:0.4rem;">
            <button type="button" class="btn btn-sm btn-accent" data-quick-exam="B1">B1 Test</button>
            <button type="button" class="btn btn-sm btn-accent" data-quick-exam="B2">B2 Test</button>
            <button type="button" class="btn btn-sm btn-outline" data-nav="exams">Tüm Modlar</button>
          </div>
        </div>
      </section>

      <section class="card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h3 class="section-title" style="margin:0;">Haftalık Çalışma Grafiği</h3>
          <span class="muted">Son 7 Gün</span>
        </div>
        <div class="weekly-chart" role="img" aria-label="Son 7 günlük çalışma süresi grafiği">
          ${days.map((d) => {
            const mins = Number(progress?.weeklyMinutes?.[d.key] || 0);
            const hPct = Math.round((mins / maxDayMin) * 100);
            return `
              <div class="chart-col" title="${escapeHtml(d.fullDate)}: ${mins} dakika">
                <span style="font-size:0.72rem; font-weight:700; color:var(--text-muted);">${mins}d</span>
                <div class="chart-bar-wrap">
                  <div class="chart-bar" style="height:${Math.max(4, hPct)}%;"></div>
                </div>
                <span style="font-size:0.74rem; font-weight:600;">${escapeHtml(d.label)}</span>
              </div>
            `;
          }).join('')}
        </div>

        <div style="margin-top:0.85rem; padding-top:0.75rem; border-top:1px solid var(--border);">
          <strong style="font-size:0.88rem;">Önerilen Odak Alanı</strong>
          ${assessment.weakTopics.length > 0 ? `
            <p class="muted" style="margin:0.25rem 0 0.5rem;">
              En çok hata yapılan konu: <strong>${escapeHtml(assessment.weakTopics[0].category)}</strong> (${assessment.weakTopics[0].errorCount} soru).
            </p>
            <button type="button" class="btn btn-sm btn-outline" data-nav="exams">Yanlışlardan Tekrar Et</button>
          ` : `
            <p class="muted" style="margin:0.25rem 0 0;">
              Bugün B1/B2 konuşma senaryolarından birini tamamlaman ve en az 15 soru çözmen önerilir.
            </p>
          `}
        </div>
      </section>
    </div>
  `;
}
