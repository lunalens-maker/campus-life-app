import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Calendar,
  ChevronRight,
  ClipboardList,
  FileText,
  GraduationCap,
  RefreshCw,
  ShoppingCart,
  Trophy,
} from 'lucide-react';
import {
  CourseItem,
  ElectiveCourse,
  ExamItem,
  GradeItem,
  NoticeItem,
  PlatformBinding,
  StudySubPage,
} from '../types';
import {
  calculateGradeSummary,
  exportGradesToPrintPdf,
  exportScheduleToPrintPdf,
  formatShortNow,
} from '../utils/helpers';

interface StudyPageProps {
  grades: GradeItem[];
  exams: ExamItem[];
  notices: NoticeItem[];
  electives: ElectiveCourse[];
  courses: CourseItem[];
  bindings: PlatformBinding;
  currentWeek: number;
  semesterLabel: string;
  onToggleElective: (id: string) => void;
  onMarkNoticeRead: (id: string) => void;
  onRefreshGrades: () => void;
  onToast: (msg: string) => void;
}

export const StudyPage: React.FC<StudyPageProps> = ({
  grades,
  exams,
  notices,
  electives,
  courses,
  bindings,
  currentWeek,
  semesterLabel,
  onToggleElective,
  onMarkNoticeRead,
  onRefreshGrades,
  onToast,
}) => {
  const [subPage, setSubPage] = useState<StudySubPage>(null);
  const semesters = useMemo(
    () => Array.from(new Set(grades.map((g) => g.semester))),
    [grades]
  );
  const [selectedSemester, setSelectedSemester] = useState(semesters[0] ?? '26-27 第1学期');
  const [updatedLabel, setUpdatedLabel] = useState('11-27 14:33');

  const semesterGrades = useMemo(
    () => grades.filter((g) => g.semester === selectedSemester),
    [grades, selectedSemester]
  );
  const summary = useMemo(() => calculateGradeSummary(semesterGrades), [semesterGrades]);
  const allSummary = useMemo(() => calculateGradeSummary(grades), [grades]);
  const unreadCount = notices.filter((n) => !n.read).length;

  const renderBackHeader = (title: string) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
      <button
        type="button"
        onClick={() => setSubPage(null)}
        style={{
          border: 'none',
          background: 'transparent',
          padding: 4,
          display: 'flex',
          alignItems: 'center',
          cursor: 'pointer',
        }}
        aria-label="返回"
      >
        <ArrowLeft size={22} />
      </button>
      <span style={{ fontSize: 20, fontWeight: 800 }}>{title}</span>
    </div>
  );

  // 二级页：成绩查询（1:1 复刻图 5）
  if (subPage === 'grades') {
    return (
      <div className="page-content">
        {renderBackHeader('成绩')}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Trophy size={24} color="#181C24" />
            <span style={{ fontSize: 24, fontWeight: 800 }}>成绩</span>
            <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>{semesterGrades.length} 门</span>
          </div>
          <button
            type="button"
            onClick={() => {
              onRefreshGrades();
              setUpdatedLabel(formatShortNow());
              onToast('已刷新 i智慧工院成绩数据');
            }}
            style={{ border: 'none', background: 'transparent', color: 'var(--primary)', cursor: 'pointer', padding: 6 }}
            aria-label="刷新成绩"
          >
            <RefreshCw size={20} />
          </button>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
          更新于 {updatedLabel}
        </div>

        {/* 学期切换胶囊 */}
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 12 }}>
          {semesters.map((sem) => {
            const active = sem === selectedSemester;
            return (
              <button
                key={sem}
                type="button"
                onClick={() => setSelectedSemester(sem)}
                style={{
                  flexShrink: 0,
                  border: active ? '1px solid #181C24' : '1px solid var(--border-light)',
                  background: active ? '#181C24' : '#ffffff',
                  color: active ? '#ffffff' : 'var(--text-secondary)',
                  borderRadius: 12,
                  padding: '8px 14px',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {sem}
              </button>
            );
          })}
        </div>

        {/* 成绩汇总大卡片 */}
        <div
          className="card"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 8,
            padding: '18px 14px',
            marginBottom: 18,
          }}
        >
          <div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>{summary.weightedAverage.toFixed(2)}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>加权均分</div>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>{summary.averageGpa === null ? '—' : summary.averageGpa.toFixed(2)}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>平均绩点</div>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>{summary.totalCredits.toFixed(1)}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>总学分</div>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>
              {summary.passedCount}/{summary.totalCount}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>通过</div>
          </div>
        </div>

        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 12 }}>课程成绩</div>

        <div className="card" style={{ padding: '6px 16px' }}>
          {semesterGrades.map((g, idx) => (
            <div
              key={g.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 0',
                borderBottom: idx === semesterGrades.length - 1 ? 'none' : '1px solid var(--border-light)',
              }}
            >
              <div style={{ display: 'flex', gap: 12, alignItems: 'stretch' }}>
                <div
                  style={{
                    width: 4,
                    borderRadius: 99,
                    background: 'var(--primary)',
                    flexShrink: 0,
                  }}
                />
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>{g.courseName}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                    {g.type} · {g.credit.toFixed(1)} 学分 · 绩点 {g.gpa === null ? '—' : g.gpa.toFixed(2)} · {g.teacher}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 600, marginTop: 6 }}>
                    {g.level}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary)' }}>{g.score}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 二级页：学业生涯
  if (subPage === 'career') {
    const targetCredits = 160;
    const progress = Math.min(100, Math.round((allSummary.totalCredits / targetCredits) * 100));
    return (
      <div className="page-content">
        {renderBackHeader('学业生涯')}
        <div className="card">
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>累计培养方案进度</div>
          <div style={{ fontSize: 30, fontWeight: 800, color: 'var(--primary)' }}>
            {allSummary.totalCredits.toFixed(1)}{' '}
            <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 500 }}>
              / {targetCredits} 学分
            </span>
          </div>
          <div style={{ height: 8, background: '#E9EEF5', borderRadius: 99, margin: '12px 0' }}>
            <div style={{ width: `${progress}%`, height: '100%', background: 'var(--primary)', borderRadius: 99 }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-secondary)' }}>
            <span>累计平均绩点：{allSummary.averageGpa === null ? '—' : allSummary.averageGpa.toFixed(2)}</span>
            <span>已通过 {allSummary.passedCount} 门课程</span>
          </div>
        </div>
      </div>
    );
  }

  // 二级页：考试信息
  if (subPage === 'exams') {
    return (
      <div className="page-content">
        {renderBackHeader('考试信息')}
        {exams.map((e) => (
          <div key={e.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{e.courseName}</div>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--primary)',
                  background: 'var(--primary-soft)',
                  padding: '3px 9px',
                  borderRadius: 999,
                }}
              >
                {e.type}
              </span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 8 }}>
              时间：{e.date} {e.timeRange}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
              地点：{e.location} · 座位号 <strong style={{ color: 'var(--text-main)' }}>{e.seatNo}</strong>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // 二级页：通知消息
  if (subPage === 'notices') {
    return (
      <div className="page-content">
        {renderBackHeader('通知消息')}
        {notices.map((n) => (
          <div
            key={n.id}
            className="card"
            onClick={() => onMarkNoticeRead(n.id)}
            style={{ cursor: 'pointer', opacity: n.read ? 0.78 : 1 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: n.read ? 'var(--text-secondary)' : 'var(--primary)',
                  background: n.read ? '#F1F3F6' : 'var(--primary-soft)',
                  padding: '2px 8px',
                  borderRadius: 6,
                }}
              >
                {n.category}
              </span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{n.date}</span>
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>{n.title}</div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{n.content}</div>
          </div>
        ))}
      </div>
    );
  }

  // 二级页：已选课程 / 板块课
  if (subPage === 'enrolled' || subPage === 'electives') {
    const list = subPage === 'enrolled' ? electives.filter((e) => e.selected) : electives;
    return (
      <div className="page-content">
        {renderBackHeader(subPage === 'enrolled' ? '已选课程' : '板块课选课')}
        {list.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
            暂无已选板块课程
          </div>
        ) : (
          list.map((el) => (
            <div key={el.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 700 }}>
                  {el.block} · {el.credit.toFixed(1)} 学分
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>{el.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                  {el.teacher} · {el.schedule}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  容量：{el.enrolled}/{el.capacity}
                </div>
              </div>
              <button
                type="button"
                className="secondary-btn"
                style={{
                  background: el.selected ? '#FDECEC' : 'var(--primary)',
                  color: el.selected ? '#D94343' : '#fff',
                  border: 'none',
                  flexShrink: 0,
                }}
                onClick={() => {
                  onToggleElective(el.id);
                  onToast(el.selected ? `已退选「${el.name}」` : `已选修「${el.name}」`);
                }}
              >
                {el.selected ? '退选' : '选课'}
              </button>
            </div>
          ))
        )}
      </div>
    );
  }

  // 二级页：导出 PDF
  if (subPage === 'export') {
    return (
      <div className="page-content">
        {renderBackHeader('导出 PDF')}
        <div className="card">
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>导出个人课程表</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
            生成第 {currentWeek} 周（{semesterLabel}）高清排版课表，支持直接保存为 PDF 或打印。
          </div>
          <button
            type="button"
            className="primary-btn"
            onClick={() => {
              exportScheduleToPrintPdf(
                courses,
                semesterLabel,
                currentWeek,
                bindings.izhgx.studentName
              );
              onToast('已打开课程表 PDF 导出预览');
            }}
          >
            <FileText size={18} />
            <span>导出课程表 PDF</span>
          </button>
        </div>

        <div className="card">
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>导出学业成绩单</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
            汇总 {selectedSemester} 的加权均分、平均绩点与各科成绩明细。
          </div>
          <button
            type="button"
            className="primary-btn"
            onClick={() => {
              exportGradesToPrintPdf(
                semesterGrades,
                selectedSemester,
                bindings.izhgx.studentName,
                bindings.izhgx.studentId
              );
              onToast('已打开成绩单 PDF 导出预览');
            }}
          >
            <Trophy size={18} />
            <span>导出成绩单 PDF</span>
          </button>
        </div>
      </div>
    );
  }

  // 主页面：学习（1:1 复刻图 4）
  return (
    <div className="page-content">
      <h1 className="page-title">学习</h1>
      <div
        role="note"
        style={{
          padding: '10px 13px',
          marginBottom: 14,
          borderRadius: 12,
          background: '#EEF5FC',
          color: '#345778',
          fontSize: 12,
          lineHeight: 1.55,
        }}
      >
        成绩和课表可从 i智慧工院同步；考试、通知和选课目前显示示例内容。
      </div>

      {/* 顶部大卡片：成绩查询 */}
      <button
        type="button"
        className="card"
        onClick={() => setSubPage('grades')}
        style={{
          width: '100%',
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div className="icon-box" style={{ borderRadius: 999 }}>
            <Trophy size={24} />
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main)' }}>成绩查询</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>
              绩点、学分与加权均分
            </div>
          </div>
        </div>
        <ChevronRight size={20} color="#98A2B3" />
      </button>

      {/* 学业信息分组 */}
      <div className="section-label">学业信息</div>
      <div className="card" style={{ padding: '4px 18px' }}>
        <MenuRow
          icon={<GraduationCap size={20} color="#1D5696" />}
          title="学业生涯"
          subtitle="GPA、学分与通过课程"
          onClick={() => setSubPage('career')}
        />
        <MenuRow
          icon={<Calendar size={20} color="#1D5696" />}
          title="考试信息"
          subtitle="考试时间、地点、座位号"
          onClick={() => setSubPage('exams')}
        />
        <MenuRow
          icon={<Bell size={20} color="#1D5696" />}
          title="通知消息"
          subtitle="停补换课与教务通知"
          badge={unreadCount > 0 ? String(unreadCount) : undefined}
          last
          onClick={() => setSubPage('notices')}
        />
      </div>

      {/* 选课分组 */}
      <div className="section-label">选课</div>
      <div className="card" style={{ padding: '4px 18px' }}>
        <MenuRow
          icon={<ClipboardList size={20} color="#1D5696" />}
          title="已选课程"
          subtitle="查看并退选课程"
          onClick={() => setSubPage('enrolled')}
        />
        <MenuRow
          icon={<ShoppingCart size={20} color="#1D5696" />}
          title="板块课"
          subtitle="板块 1 / 2 / 3 与选课"
          last
          onClick={() => setSubPage('electives')}
        />
      </div>

      {/* 导出分组 */}
      <div className="section-label">导出</div>
      <div className="card" style={{ padding: '4px 18px' }}>
        <MenuRow
          icon={<FileText size={20} color="#1D5696" />}
          title="导出 PDF"
          subtitle="课程表与学业成绩单"
          last
          onClick={() => setSubPage('export')}
        />
      </div>
    </div>
  );
};

interface MenuRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  badge?: string;
  last?: boolean;
  onClick: () => void;
}

const MenuRow: React.FC<MenuRowProps> = ({ icon, title, subtitle, badge, last, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    style={{
      width: '100%',
      border: 'none',
      background: 'transparent',
      padding: '15px 0',
      borderBottom: last ? 'none' : '1px solid var(--border-light)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      cursor: 'pointer',
      textAlign: 'left',
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <div style={{ width: 28, display: 'flex', justifyContent: 'center' }}>{icon}</div>
      <div>
        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>{title}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</div>
      </div>
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      {badge && (
        <span
          style={{
            background: '#D94343',
            color: '#fff',
            fontSize: 11,
            fontWeight: 700,
            borderRadius: 999,
            padding: '2px 7px',
          }}
        >
          {badge}
        </span>
      )}
      <ChevronRight size={18} color="#98A2B3" />
    </div>
  </button>
);