/**
 * nena-man · frontend/services/reportService.ts
 * Printable reading report, built only from recorded sessions and the engine's recommendation.
 */

import { Platform } from 'react-native';
import { IS_RECOMMENDATION_DEMO, USE_MOCK_READING_ANALYSIS } from '@/config/flags';
import { ERROR_GUIDANCE } from '@/constants/errorGuidance';
import { recommendationService, RecommendationResult } from '@/services/recommendationService';
import { countErrors, getMissedWords } from '@/utils/practiceHints';
import { getProfileStats } from '@/utils/profileStats';
import type { ErrorType, ReadingSessionRecord } from '@/types';

export type ReportPeriod = 'weekly' | 'monthly';

const PERIOD_DAYS: Record<ReportPeriod, number> = { weekly: 7, monthly: 30 };

export interface ReportData {
  childName: string;
  grade?: number;
  period: ReportPeriod;
  /** Sessions inside the period, newest first. */
  sessions: ReadingSessionRecord[];
  recommendation: RecommendationResult | null;
  /** The cloud could not be read, so sessions may be missing. */
  isIncomplete: boolean;
  isSinhala: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const STYLES = `
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Noto Sans Sinhala', 'Nirmala UI', 'Iskoola Pota', sans-serif; color: #172B20;
    font-size: 14px; line-height: 1.6; padding: 16px; max-width: 800px; margin: 0 auto; }
  header { border-bottom: 2px solid #0B7A44; padding-bottom: 12px; margin-bottom: 16px; }
  h1 { font-size: 22px; color: #0B7A44; }
  h2 { font-size: 16px; color: #0B7A44; margin: 20px 0 8px; }
  .muted { color: #4F6659; font-size: 12px; }
  .demo { display: inline-block; background: #FEF3C7; color: #92400E; border: 1px solid #F5D48A;
    border-radius: 99px; padding: 0 8px; font-size: 12px; font-weight: 700; }
  .note { background: #FEF3C7; color: #92400E; border-radius: 8px; padding: 8px 12px; }
  .empty { border: 1px dashed #9DB5A7; border-radius: 8px; padding: 20px; text-align: center; }
  .metrics { display: flex; gap: 10px; }
  .metric { flex: 1; border: 1px solid #D9E6DE; border-radius: 8px; padding: 10px; text-align: center; }
  .metric strong { display: block; font-size: 22px; }
  .box { border: 1px solid #D9E6DE; border-radius: 8px; padding: 12px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #D9E6DE; padding: 6px 8px; text-align: left; }
  th { background: #F0F7F3; }
  section, tr { break-inside: avoid; }
`;

export const reportService = {
  getSessionsInPeriod(
    sessions: ReadingSessionRecord[],
    period: ReportPeriod,
    now: number = Date.now()
  ): ReadingSessionRecord[] {
    const start = now - PERIOD_DAYS[period] * 24 * 60 * 60 * 1000;
    return sessions.filter((s) => (s.startTime || Date.parse(s.createdAt) || 0) >= start);
  },

  generateReportHtml(data: ReportData): string {
    const { sessions, isSinhala, recommendation } = data;
    const tr = (si: string, en: string) => (isSinhala ? si : en);
    const days = PERIOD_DAYS[data.period];
    const title = tr('කියවීමේ ප්‍රගති වාර්තාව', 'Reading Progress Report');
    const noValue = tr('දත්ත නැත', 'No data');
    const demo = `<span class="demo">${tr('ආදර්ශන දත්ත', 'Demo data')}</span>`;
    const readingDemo = USE_MOCK_READING_ANALYSIS ? demo : '';

    let readingHtml = `<div class="empty"><strong>${tr('තවමත් දත්ත නැත', 'No data yet')}</strong><br>${tr(
      `පසුගිය දින ${days} තුළ කියවීම් වාර්තා වී නැත.`,
      `No readings were recorded in the last ${days} days.`
    )}</div>`;

    if (sessions.length > 0) {
      const stats = getProfileStats(sessions);
      const timed = sessions.filter((s) => Number.isFinite(s.durationSeconds));
      const minutes = Math.round(timed.reduce((sum, s) => sum + s.durationSeconds, 0) / 60);
      const errors = countErrors(sessions);
      const hasErrorData = sessions.some((s) => s.results?.errorAnalysis);
      const missed = getMissedWords(sessions, 10);
      const rows = (Object.keys(errors) as ErrorType[])
        .map((type) => {
          const text = ERROR_GUIDANCE[type][isSinhala ? 'si' : 'en'];
          return `<tr><td>${text.label}</td><td>${errors[type]}</td><td>${text.description}</td></tr>`;
        })
        .join('');
      const metric = (label: string, value: string) =>
        `<div class="metric">${label}<strong>${value}</strong></div>`;

      readingHtml = `
        <div class="metrics">
          ${metric(tr('කියවීම්', 'Readings'), `${stats.sessionCount}`)}
          ${metric(
            tr('නිරවද්‍යතාව', 'Accuracy'),
            stats.averageAccuracy === null ? noValue : `${stats.averageAccuracy}%`
          )}
          ${metric(
            tr('කියවූ මිනිත්තු', 'Minutes read'),
            timed.length === 0 ? noValue : minutes > 0 ? `${minutes}` : '&lt; 1'
          )}
        </div>
        <h2>${tr('කියවීමේ වැරදි', 'Reading errors')} ${readingDemo}</h2>
        ${
          hasErrorData
            ? `<table><tr><th>${tr('වර්ගය', 'Type')}</th><th>${tr('ගණන', 'Count')}</th><th>${tr(
                'තේරුම',
                'Meaning'
              )}</th></tr>${rows}</table>`
            : `<div class="empty">${noValue}</div>`
        }
        ${
          missed.length > 0
            ? `<h2>${tr('ගෙදරදී පුහුණු වන වචන', 'Words to practise at home')} ${readingDemo}</h2>
               <div class="box">${missed.map(escapeHtml).join(' &nbsp;·&nbsp; ')}</div>`
            : ''
        }`;
    }

    const nextTitle = tr('ඊළඟට කළ යුතු ක්‍රියාකාරකම', 'Next recommended activity');
    let nextHtml = '';
    if (recommendation?.status === 'ok') {
      const { data: next } = recommendation;
      const reason = recommendationService.getSinhalaReason(next);
      const name = recommendationService.getActivityName(next.nextActivityLabel, isSinhala);
      const reasonLabel = tr('හේතුව (අවසන් කියවීම අනුව)', 'Reason (latest reading)');
      nextHtml = `<section><h2>${nextTitle} ${IS_RECOMMENDATION_DEMO ? demo : ''}</h2>
        <div class="box"><strong>${escapeHtml(name)}</strong>${
          reason ? `<br>${reasonLabel}: ${escapeHtml(reason)}` : ''
        }</div></section>`;
    } else if (recommendation?.status === 'unavailable') {
      nextHtml = `<section><h2>${nextTitle}</h2><div class="empty">${tr(
        'නිර්දේශය ලබාගත නොහැකි විය.',
        'The recommendation could not be loaded.'
      )}</div></section>`;
    }

    const date = new Date().toLocaleDateString(isSinhala ? 'si-LK' : 'en-GB', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const grade = data.grade ? ` · ${tr(`${data.grade} ශ්‍රේණිය`, `Grade ${data.grade}`)}` : '';
    const note = tr(
      'අලුත් දත්ත ලබාගත නොහැකි විය. සමහර කියවීම් මෙහි නොතිබිය හැක.',
      'The latest data could not be loaded. Some readings may be missing from this report.'
    );

    return `<!DOCTYPE html>
<html lang="${isSinhala ? 'si' : 'en'}">
<head><meta charset="utf-8"><title>${title}</title><style>${STYLES}</style></head>
<body>
  <header>
    <h1>${tr('නැණ මං', 'Nena-Man')} · ${title}</h1>
    <div><strong>${escapeHtml(data.childName)}</strong>${grade}</div>
    <div class="muted">${tr(`පසුගිය දින ${days}`, `Last ${days} days`)} · ${date}</div>
  </header>
  ${data.isIncomplete ? `<div class="note">${note}</div>` : ''}
  <section>
    <h2>${tr('දරුවා කියවන ආකාරය', 'How the child is reading')} ${sessions.length > 0 ? readingDemo : ''}</h2>
    ${readingHtml}
  </section>
  ${nextHtml}
</body>
</html>`;
  },

  /** Saving as PDF needs the browser; the phone app has no PDF package installed. */
  canCreatePdf: Platform.OS === 'web',

  /** Opens the print window, where the report can be saved as a PDF. False when it was blocked. */
  openPrintWindow(html: string): boolean {
    if (!this.canCreatePdf) return false;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return false;
    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 400);
    return true;
  },
};

export default reportService;
