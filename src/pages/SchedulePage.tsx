import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { CourseItem, HomeworkOrAlert } from '../types';
import { SECTION_TIMES } from '../data/mockData';

interface SchedulePageProps {
  courses: CourseItem[];
  alerts: HomeworkOrAlert[];
  currentWeek: number;
  semesterLabel: string;
  onChangeWeek: (week: number) => void;
  onAddCourse: (course: CourseItem) => void;
  onDeleteCourse: (id: string) => void;
  onToast: (msg: string) => void;
}

const WEEK_DAYS = [
  { label: '一', date: '23', day: 1 },
  { label: '二', date: '24', day: 2 },
  { label: '三', date: '25', day: 3 },
  { label: '四', date: '26', day: 4 },
  { label: '今', date: '27', day: 5, isToday: true },
  { label: '六', date: '28', day: 6 },
  { label: '日', date: '29', day: 7 },
];

const ROW_HEIGHT = 56;

export const SchedulePage: React.FC<SchedulePageProps> = ({
  courses,
  alerts,
  currentWeek,
  semesterLabel,
  onChangeWeek,
  onAddCourse,
  onDeleteCourse,
  onToast,
}) => {
  const [alertIndex, setAlertIndex] = useState(0);
  const [selectedCourse, setSelectedCourse] = useState<CourseItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // 新增课程表单
  const [newName, setNewName] = useState('');
  const [newTeacher, setNewTeacher] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newDay, setNewDay] = useState(1);
  const [newStart, setNewStart] = useState(1);
  const [newEnd, setNewEnd] = useState(2);

  const activeAlert = alerts[alertIndex % alerts.length];
  const weekCourses = courses.filter(
    (c) => c.weeks.includes(currentWeek) && c.name && c.name.trim().length > 0
  );

  const handleCycleAlert = () => {
    setAlertIndex((prev) => (prev + 1) % alerts.length);
  };

  const handleSaveNewCourse = () => {
    if (!newName.trim()) {
      onToast('请输入课程名称');
      return;
    }
    const colors: CourseItem['color'][] = ['pink', 'blue', 'green', 'purple', 'yellow', 'cyan'];
    const item: CourseItem = {
      id: `custom-${Date.now()}`,
      name: newName.trim(),
      teacher: newTeacher.trim() || '任课教师',
      location: newLocation.trim() || '待定教室',
      dayOfWeek: newDay,
      startSection: Math.min(newStart, newEnd),
      endSection: Math.max(newStart, newEnd),
      weeks: Array.from({ length: 16 }, (_, i) => i + 1),
      color: colors[courses.length % colors.length],
    };
    onAddCourse(item);
    setShowAddModal(false);
    setNewName('');
    setNewTeacher('');
    setNewLocation('');
    onToast(`已添加课程「${item.name}」`);
  };

  return (
    <div className="page-content" style={{ paddingTop: 12 }}>
      {/* 顶部作业/调课提醒卡片 */}
      {activeAlert && (
        <div
          className="card"
          onClick={handleCycleAlert}
          style={{
            padding: '14px 16px',
            marginBottom: 14,
            cursor: 'pointer',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#D94343',
                background: '#FDECEC',
                border: '1px solid #F7CACA',
                borderRadius: 6,
                padding: '2px 7px',
              }}
            >
              {activeAlert.tag}
            </span>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600 }}>
              {activeAlert.courseName}
            </span>
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)', marginBottom: 10 }}>
            {activeAlert.title}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                fontSize: 12,
                color: 'var(--text-secondary)',
                background: '#F1F3F6',
                padding: '3px 10px',
                borderRadius: 999,
              }}
            >
              {activeAlert.badgeText}
            </span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              点击切换下一条 ({alertIndex + 1}/{alerts.length}) ↑
            </span>
          </div>
        </div>
      )}

      {/* 周次标题栏 */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
          padding: '0 2px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={() => onChangeWeek(Math.max(1, currentWeek - 1))}
            style={{
              border: 'none',
              background: '#fff',
              width: 28,
              height: 28,
              borderRadius: 999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
            }}
            aria-label="上一周"
          >
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontSize: 18, fontWeight: 800 }}>第 {currentWeek} 周</span>
          <button
            type="button"
            onClick={() => onChangeWeek(Math.min(20, currentWeek + 1))}
            style={{
              border: 'none',
              background: '#fff',
              width: 28,
              height: 28,
              borderRadius: 999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
            }}
            aria-label="下一周"
          >
            <ChevronRight size={16} />
          </button>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 2 }}>
            {semesterLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          style={{
            width: 38,
            height: 38,
            borderRadius: 999,
            border: '1px solid var(--border-light)',
            background: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
          }}
          aria-label="添加课程"
        >
          <Plus size={18} />
        </button>
      </div>

      {/* 周课表主卡片 */}
      <div className="card" style={{ padding: '12px 6px 14px', overflow: 'hidden' }}>
        {/* 星期表头 */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '38px repeat(7, 1fr)',
            alignItems: 'center',
            textAlign: 'center',
            paddingBottom: 10,
            borderBottom: '1px solid var(--border-light)',
          }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--primary)' }}>11</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>NOV</div>
          </div>
          {WEEK_DAYS.map((d) => (
            <div key={d.day}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: d.isToday ? 800 : 600,
                  color: d.isToday ? '#D94343' : 'var(--text-main)',
                }}
              >
                {d.label}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: d.isToday ? '#D94343' : 'var(--text-muted)',
                  marginTop: 2,
                }}
              >
                {d.date}
              </div>
            </div>
          ))}
        </div>

        {/* 课表网格区域 */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '38px repeat(7, 1fr)',
            position: 'relative',
            marginTop: 6,
          }}
        >
          {/* 左侧节次时间列 */}
          <div>
            {SECTION_TIMES.map((s) => (
              <div
                key={s.section}
                style={{
                  height: ROW_HEIGHT,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderBottom: '1px dashed #F0F2F5',
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                  {s.section}
                </span>
                <span style={{ fontSize: 9, color: 'var(--text-muted)', lineHeight: 1.2 }}>
                  {s.start}
                </span>
                <span style={{ fontSize: 9, color: 'var(--text-muted)', lineHeight: 1.2 }}>
                  {s.end}
                </span>
              </div>
            ))}
          </div>

          {/* 7 天课程列 */}
          {WEEK_DAYS.map((d) => {
            const dayCourses = weekCourses.filter((c) => c.dayOfWeek === d.day);
            return (
              <div
                key={d.day}
                style={{
                  position: 'relative',
                  height: ROW_HEIGHT * 10,
                  borderLeft: '1px solid #F5F6F8',
                }}
              >
                {dayCourses.map((c) => {
                  const top = (c.startSection - 1) * ROW_HEIGHT + 2;
                  const height = (c.endSection - c.startSection + 1) * ROW_HEIGHT - 4;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCourse(c)}
                      className={`course-${c.color}`}
                      style={{
                        position: 'absolute',
                        top,
                        left: 2,
                        right: 2,
                        height,
                        border: 'none',
                        borderRadius: 8,
                        padding: '5px 4px',
                        textAlign: 'left',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        overflow: 'hidden',
                        cursor: 'pointer',
                      }}
                    >
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          lineHeight: 1.25,
                          display: '-webkit-box',
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {c.name}
                      </div>
                      <div style={{ fontSize: 9.5, opacity: 0.85, lineHeight: 1.2 }}>
                        <div>{c.teacher}</div>
                        <div style={{ wordBreak: 'break-all' }}>{c.location}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* 课程详情弹窗 */}
      {selectedCourse && (
        <div className="modal-backdrop" onClick={() => setSelectedCourse(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>{selectedCourse.name}</h3>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: 'var(--text-secondary)' }}>
              <div>任课教师：<strong style={{ color: 'var(--text-main)' }}>{selectedCourse.teacher}</strong></div>
              <div>上课地点：<strong style={{ color: 'var(--text-main)' }}>{selectedCourse.location}</strong></div>
              <div>
                上课时间：
                <strong style={{ color: 'var(--text-main)' }}>
                  周{['一', '二', '三', '四', '五', '六', '日'][selectedCourse.dayOfWeek - 1]} 第 {selectedCourse.startSection}-{selectedCourse.endSection} 节
                </strong>
              </div>
              {selectedCourse.credit && (
                <div>课程学分：<strong style={{ color: 'var(--text-main)' }}>{selectedCourse.credit.toFixed(1)} 学分</strong></div>
              )}
            </div>
            <div style={{ marginTop: 20, display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="primary-btn danger"
                onClick={() => {
                  onDeleteCourse(selectedCourse.id);
                  setSelectedCourse(null);
                  onToast('已从本地课表移除该课程');
                }}
              >
                删除课程
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 添加课程弹窗 */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>手动添加课程</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                className="input-field"
                placeholder="课程名称（如：计算机网络）"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <input
                className="input-field"
                placeholder="任课教师"
                value={newTeacher}
                onChange={(e) => setNewTeacher(e.target.value)}
              />
              <input
                className="input-field"
                placeholder="上课地点（如：明理楼 B-201）"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <select
                  className="input-field"
                  value={newDay}
                  onChange={(e) => setNewDay(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <option key={d} value={d}>
                      周{['一', '二', '三', '四', '五', '六', '日'][d - 1]}
                    </option>
                  ))}
                </select>
                <select
                  className="input-field"
                  value={newStart}
                  onChange={(e) => setNewStart(Number(e.target.value))}
                >
                  {SECTION_TIMES.map((s) => (
                    <option key={s.section} value={s.section}>
                      第 {s.section} 节起
                    </option>
                  ))}
                </select>
                <select
                  className="input-field"
                  value={newEnd}
                  onChange={(e) => setNewEnd(Number(e.target.value))}
                >
                  {SECTION_TIMES.map((s) => (
                    <option key={s.section} value={s.section}>
                      第 {s.section} 节止
                    </option>
                  ))}
                </select>
              </div>
              <button type="button" className="primary-btn" onClick={handleSaveNewCourse}>
                保存到课表
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
