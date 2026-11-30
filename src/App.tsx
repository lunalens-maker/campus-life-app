import React, { useEffect, useState } from 'react';
import {
  AppPreferences,
  CourseItem,
  DormElectricity,
  ElectiveCourse,
  GradeItem,
  LaundryMachine,
  LaundryOrder,
  NoticeItem,
  PlatformBinding,
  TabKey,
  WaterDevice,
} from './types';
import {
  INITIAL_BINDINGS,
  INITIAL_PREFERENCES,
  MOCK_ALERTS,
  MOCK_COURSES,
  MOCK_ELECTIVES,
  MOCK_ELECTRICITY,
  MOCK_EXAMS,
  MOCK_GRADES,
  MOCK_LAUNDRY_MACHINES,
  MOCK_LAUNDRY_ORDERS,
  MOCK_NOTICES,
  MOCK_WATER_DEVICES,
} from './data/mockData';
import { formatNow, getTodayDateString, loadFromStorage, saveToStorage } from './utils/helpers';
import { wanmeiAdapter } from './adapters/wanmeiAdapter';
import { izhgxAdapter } from './adapters/izhgxAdapter';
import { syncAcademicData } from './adapters/campusAcademic';
import { BottomNav } from './components/BottomNav';
import { OnboardingFlow } from './components/OnboardingFlow';
import { SchedulePage } from './pages/SchedulePage';
import { ServicesPage } from './pages/ServicesPage';
import { StudyPage } from './pages/StudyPage';
import { ProfilePage } from './pages/ProfilePage';

const STORAGE_KEYS = {
  prefs: 'campus_app_prefs_v1',
  bindings: 'campus_app_bindings_v1',
  courses: 'campus_app_courses_v1',
  grades: 'campus_app_grades_v1',
  electricity: 'campus_app_electricity_v1',
  water: 'campus_app_water_v1',
  laundryOrders: 'campus_app_laundry_orders_v1',
};

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('schedule');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [preferences, setPreferences] = useState<AppPreferences>(() =>
    loadFromStorage(STORAGE_KEYS.prefs, INITIAL_PREFERENCES)
  );
  const [bindings, setBindings] = useState<PlatformBinding>(() =>
    loadFromStorage(STORAGE_KEYS.bindings, INITIAL_BINDINGS)
  );
  const [courses, setCourses] = useState<CourseItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.courses, MOCK_COURSES)
  );
  const [grades, setGrades] = useState<GradeItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.grades, MOCK_GRADES)
  );
  const [academicSyncing, setAcademicSyncing] = useState(false);
  const [notices, setNotices] = useState<NoticeItem[]>(MOCK_NOTICES);
  const [electives, setElectives] = useState<ElectiveCourse[]>(MOCK_ELECTIVES);
  const [electricity, setElectricity] = useState<DormElectricity[]>(() =>
    loadFromStorage(STORAGE_KEYS.electricity, MOCK_ELECTRICITY)
  );
  const [waterDevices, setWaterDevices] = useState<WaterDevice[]>(() =>
    loadFromStorage(STORAGE_KEYS.water, MOCK_WATER_DEVICES)
  );
  const [laundryMachines, setLaundryMachines] = useState<LaundryMachine[]>(MOCK_LAUNDRY_MACHINES);
  const [laundryOrders, setLaundryOrders] = useState<LaundryOrder[]>(() =>
    loadFromStorage(STORAGE_KEYS.laundryOrders, MOCK_LAUNDRY_ORDERS)
  );

  // 持久化到本地存储
  useEffect(() => saveToStorage(STORAGE_KEYS.prefs, preferences), [preferences]);
  useEffect(() => saveToStorage(STORAGE_KEYS.bindings, bindings), [bindings]);
  useEffect(() => saveToStorage(STORAGE_KEYS.courses, courses), [courses]);
  useEffect(() => saveToStorage(STORAGE_KEYS.grades, grades), [grades]);
  useEffect(() => saveToStorage(STORAGE_KEYS.electricity, electricity), [electricity]);
  useEffect(() => saveToStorage(STORAGE_KEYS.water, waterDevices), [waterDevices]);
  useEffect(() => saveToStorage(STORAGE_KEYS.laundryOrders, laundryOrders), [laundryOrders]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  const handleSyncAcademicData = async (week?: number) => {
    if (academicSyncing) return;
    setAcademicSyncing(true);
    try {
      const data = await syncAcademicData(week);
      const nextGrades = izhgxAdapter.normalizeGrades(data.grades, data.semesterLabel);
      const nextCourses = izhgxAdapter.normalizeCourses(data.courses, data.week);
      setGrades(nextGrades);
      setCourses(nextCourses);
      setBindings((previous) => ({
        ...previous,
        izhgx: {
          ...previous.izhgx,
          bound: true,
          studentId: data.studentId || previous.izhgx.studentId,
          studentName: data.studentName || previous.izhgx.studentName,
          college: data.college || previous.izhgx.college,
          lastSyncAt: formatNow(),
          baseUrl: 'https://jw.jxvcie.edu.cn:17230',
        },
      }));
      setPreferences((previous) => ({
        ...previous,
        dataMode: 'live',
        currentWeek: data.week,
        semesterLabel: data.semesterLabel || previous.semesterLabel,
      }));
      showToast(`已同步学校数据：${nextGrades.length} 门成绩、${nextCourses.length} 门课程`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : '学校账号连接失败';
      if (msg.includes('not implemented')) {
        showToast('当前版本使用演示数据模式，如需同步真实教务请先配置抓包接口');
      } else {
        showToast(msg);
      }
    } finally {
      setAcademicSyncing(false);
    }
  };

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  const triggerLowPowerNotification = (dorms: DormElectricity[]) => {
    const first = dorms[0];
    if (!first) return;
    const message = `低电量提醒：${first.dormName} 仅剩 ${first.remainingKwh.toFixed(2)} 度，请及时前往完美校园充值`;
    showToast(message);
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('校园助手 · 宿舍低电量提醒', { body: message });
    }
  };

  const handleRefreshElectricity = async () => {
    try {
      const next = await wanmeiAdapter.fetchElectricity(
        bindings.wanmei.baseUrl,
        'demo-token',
        preferences.dataMode,
        electricity
      );
      setElectricity(next);
      const today = getTodayDateString();
      const check = wanmeiAdapter.checkLowPowerAlert(
        next,
        preferences.lowPowerThreshold,
        preferences.lowPowerNotifyEnabled,
        preferences.lastLowPowerNotifiedDate,
        today
      );
      if (check.shouldNotify) {
        triggerLowPowerNotification(check.lowDorms);
        setPreferences((prev) => ({ ...prev, lastLowPowerNotifiedDate: today }));
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : '电量刷新失败');
    }
  };

  const handleTestLowPowerNotify = () => {
    const lowDorms = electricity.filter((d) => d.remainingKwh < preferences.lowPowerThreshold);
    const target = lowDorms.length > 0 ? lowDorms : electricity;
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().finally(() => triggerLowPowerNotification(target));
    } else {
      triggerLowPowerNotification(target);
    }
  };

  const handleCreateLaundryOrder = (machine: LaundryMachine, mode: string, price: number) => {
    const order: LaundryOrder = {
      id: `o-${Date.now()}`,
      machineName: machine.name,
      location: machine.location,
      mode,
      price,
      status: '运行中',
      createdAt: formatNow(),
    };
    setLaundryOrders((prev) => [order, ...prev]);
    setLaundryMachines((prev) =>
      prev.map((m) => (m.id === machine.id ? { ...m, status: '使用中', remainingMinutes: 35 } : m))
    );
  };

  const handleResetAllData = () => {
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    setPreferences({ ...INITIAL_PREFERENCES, onboardingCompleted: true });
    setBindings(INITIAL_BINDINGS);
    setCourses(MOCK_COURSES);
    setGrades(MOCK_GRADES);
    setElectricity(MOCK_ELECTRICITY);
    setWaterDevices(MOCK_WATER_DEVICES);
    setLaundryOrders(MOCK_LAUNDRY_ORDERS);
    showToast('已重置为初始演示数据');
  };

  if (!preferences.onboardingCompleted) {
    return (
      <>
        {toastMsg && <div className="toast-banner">{toastMsg}</div>}
        <OnboardingFlow
          bindings={bindings}
          preferences={preferences}
          onUpdateBindings={setBindings}
          onUpdatePreferences={setPreferences}
          onFinish={() => setPreferences((prev) => ({ ...prev, onboardingCompleted: true }))}
          onToast={showToast}
        />
      </>
    );
  }

  return (
    <div className="app-shell">
      {toastMsg && <div className="toast-banner">{toastMsg}</div>}

      {activeTab === 'schedule' && (
        <SchedulePage
          courses={courses}
          alerts={MOCK_ALERTS}
          currentWeek={preferences.currentWeek}
          semesterLabel={preferences.semesterLabel}
          onChangeWeek={(w) => {
            setPreferences((prev) => ({ ...prev, currentWeek: w }));
            if (preferences.dataMode === 'live') void handleSyncAcademicData(w);
          }}
          onAddCourse={(c) => setCourses((prev) => [...prev, c])}
          onDeleteCourse={(id) => setCourses((prev) => prev.filter((c) => c.id !== id))}
          onToast={showToast}
        />
      )}

      {activeTab === 'services' && (
        <ServicesPage
          electricity={electricity}
          waterDevices={waterDevices}
          laundryMachines={laundryMachines}
          laundryOrders={laundryOrders}
          preferences={preferences}
          bindings={bindings}
          onRefreshElectricity={handleRefreshElectricity}
          onUpdatePreferences={setPreferences}
          onUpdateWaterDevices={setWaterDevices}
          onAddWaterDevice={(d) => setWaterDevices((prev) => [d, ...prev])}
          onCreateLaundryOrder={handleCreateLaundryOrder}
          onRefreshLaundry={() => setLaundryMachines([...MOCK_LAUNDRY_MACHINES])}
          onTestLowPowerNotify={handleTestLowPowerNotify}
          onToast={showToast}
        />
      )}

      {activeTab === 'study' && (
        <StudyPage
          grades={grades}
          exams={MOCK_EXAMS}
          notices={notices}
          electives={electives}
          courses={courses}
          bindings={bindings}
          currentWeek={preferences.currentWeek}
          semesterLabel={preferences.semesterLabel}
          onToggleElective={(id) =>
            setElectives((prev) =>
              prev.map((el) =>
                el.id === id
                  ? {
                      ...el,
                      selected: !el.selected,
                      enrolled: el.selected ? el.enrolled - 1 : el.enrolled + 1,
                    }
                  : el
              )
            )
          }
          onMarkNoticeRead={(id) =>
            setNotices((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
          }
          onRefreshGrades={() => {
            if (preferences.dataMode === 'live') void handleSyncAcademicData();
            else setGrades([...MOCK_GRADES]);
          }}
          onToast={showToast}
        />
      )}

      {activeTab === 'profile' && (
        <ProfilePage
          bindings={bindings}
          preferences={preferences}
          onUpdateBindings={setBindings}
          onUpdatePreferences={setPreferences}
          onRestartOnboarding={() =>
            setPreferences((prev) => ({ ...prev, onboardingCompleted: false }))
          }
          onResetAllData={handleResetAllData}
          onToast={showToast}
          onSyncAcademicData={handleSyncAcademicData}
          academicSyncing={academicSyncing}
        />
      )}

      <BottomNav activeTab={activeTab} onChange={setActiveTab} />
    </div>
  );
};
export default App;
