/**
 * 通用工具函数：日期格式化、成绩统计、算术验证码生成、本地存储、PDF 导出
 */
import { CourseItem, GradeItem } from '../types';

export function formatNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatShortNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function getTodayDateString(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export interface GradeSummary {
  weightedAverage: number;
  averageGpa: number | null;
  totalCredits: number;
  passedCount: number;
  totalCount: number;
}

export function calculateGradeSummary(grades: GradeItem[]): GradeSummary {
  if (grades.length === 0) {
    return {
      weightedAverage: 0,
      averageGpa: null,
      totalCredits: 0,
      passedCount: 0,
      totalCount: 0,
    };
  }
  const totalCredits = grades.reduce((sum, g) => sum + g.credit, 0);
  const weightedScoreSum = grades.reduce((sum, g) => sum + g.numericScore * g.credit, 0);
  const gpaGrades = grades.filter((g) => g.gpa !== null);
  const gpaCredits = gpaGrades.reduce((sum, g) => sum + g.credit, 0);
  const weightedGpaSum = gpaGrades.reduce((sum, g) => sum + (g.gpa ?? 0) * g.credit, 0);
  const passedCount = grades.filter((g) => g.passed).length;

  return {
    weightedAverage: totalCredits > 0 ? Number((weightedScoreSum / totalCredits).toFixed(2)) : 0,
    averageGpa: gpaCredits > 0 ? Number((weightedGpaSum / gpaCredits).toFixed(2)) : null,
    totalCredits: Number(totalCredits.toFixed(1)),
    passedCount,
    totalCount: grades.length,
  };
}

export interface ArithmeticCaptcha {
  expression: string;
  answer: number;
}

export function generateArithmeticCaptcha(): ArithmeticCaptcha {
  const a = Math.floor(Math.random() * 9) + 1;
  const b = Math.floor(Math.random() * 9) + 1;
  const isAdd = Math.random() > 0.35;
  if (isAdd) {
    return { expression: `${a} + ${b} = ?`, answer: a + b };
  }
  const max = Math.max(a, b);
  const min = Math.min(a, b);
  return { expression: `${max} - ${min} = ?`, answer: max - min };
}

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function exportScheduleToPrintPdf(
  courses: CourseItem[],
  semesterLabel: string,
  week: number,
  studentName: string
): void {
  const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const rows = Array.from({ length: 10 }, (_, idx) => {
    const sec = idx + 1;
    const cells = days
      .map((_, dayIdx) => {
        const day = dayIdx + 1;
        const hit = courses.find(
          (c) =>
            c.dayOfWeek === day &&
            c.weeks.includes(week) &&
            sec >= c.startSection &&
            sec <= c.endSection
        );
        if (!hit) return '<td></td>';
        if (hit.startSection !== sec) return '';
        const span = hit.endSection - hit.startSection + 1;
        return `<td rowspan="${span}" style="background:#EEF4FB;border:1px solid #CBD5E1;padding:6px;vertical-align:top;">
          <div style="font-weight:700;font-size:12px;color:#0F172A;">${hit.name}</div>
          <div style="font-size:11px;color:#475569;margin-top:4px;">${hit.teacher}</div>
          <div style="font-size:11px;color:#64748B;">${hit.location}</div>
        </td>`;
      })
      .join('');
    return `<tr><td style="text-align:center;font-weight:600;border:1px solid #CBD5E1;width:48px;">第${sec}节</td>${cells}</tr>`;
  }).join('');

  const html = `<!doctype html>
  <html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <title>课程表 - 第${week}周</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; padding: 24px; color: #0F172A; }
      h1 { font-size: 20px; margin: 0 0 6px; }
      p { margin: 0 0 16px; color: #64748B; font-size: 13px; }
      table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      th { background: #1D5696; color: #fff; padding: 8px; font-size: 13px; border: 1px solid #1D5696; }
      td { height: 44px; border: 1px solid #E2E8F0; }
    </style>
  </head>
  <body>
    <h1>校园助手 · 个人课程表（第 ${week} 周）</h1>
    <p>学期：${semesterLabel} ｜ 姓名：${studentName} ｜ 导出时间：${formatNow()}</p>
    <table>
      <thead><tr><th>节次</th>${days.map((d) => `<th>${d}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <script>window.onload = () => window.print();</script>
  </body>
  </html>`;

  const w = window.open('', '_blank');
  if (w) {
    w.document.write(html);
    w.document.close();
  }
}

export function exportGradesToPrintPdf(
  grades: GradeItem[],
  semester: string,
  studentName: string,
  studentId: string
): void {
  const summary = calculateGradeSummary(grades);
  const rows = grades
    .map(
      (g) => `<tr>
        <td>${g.courseName}</td>
        <td>${g.type}</td>
        <td>${g.credit.toFixed(1)}</td>
        <td>${g.gpa === null ? '—' : g.gpa.toFixed(2)}</td>
        <td>${g.teacher}</td>
        <td style="font-weight:700;color:#1D5696;">${g.score}</td>
        <td>${g.level}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
  <html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <title>学业成绩单 - ${semester}</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; padding: 28px; color: #0F172A; }
      h1 { font-size: 20px; margin: 0 0 6px; }
      .meta { color: #64748B; font-size: 13px; margin-bottom: 18px; }
      .summary { display: flex; gap: 24px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 14px 20px; margin-bottom: 20px; }
      .summary div span { display: block; font-size: 12px; color: #64748B; }
      .summary div strong { font-size: 20px; color: #0F172A; }
      table { width: 100%; border-collapse: collapse; }
      th { background: #1D5696; color: #fff; text-align: left; padding: 10px; font-size: 13px; }
      td { padding: 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; }
    </style>
  </head>
  <body>
    <h1>学业成绩单（${semester}）</h1>
    <div class="meta">姓名：${studentName} ｜ 学号：${studentId} ｜ 导出时间：${formatNow()}</div>
    <div class="summary">
      <div><span>加权均分</span><strong>${summary.weightedAverage.toFixed(2)}</strong></div>
      <div><span>平均绩点</span><strong>${summary.averageGpa === null ? '—' : summary.averageGpa.toFixed(2)}</strong></div>
      <div><span>总学分</span><strong>${summary.totalCredits.toFixed(1)}</strong></div>
      <div><span>通过门数</span><strong>${summary.passedCount}/${summary.totalCount}</strong></div>
    </div>
    <table>
      <thead><tr><th>课程名称</th><th>类型</th><th>学分</th><th>绩点</th><th>任课教师</th><th>成绩</th><th>等级</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <script>window.onload = () => window.print();</script>
  </body>
  </html>`;

  const w = window.open('', '_blank');
  if (w) {
    w.document.write(html);
    w.document.close();
  }
}
