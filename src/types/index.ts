export type TabKey = 'schedule' | 'services' | 'study' | 'profile';

export type ServiceSubTab = 'water' | 'laundry' | 'electricity';

export type StudySubPage =
  | null
  | 'grades'
  | 'career'
  | 'exams'
  | 'notices'
  | 'enrolled'
  | 'electives'
  | 'export';

export type DataMode = 'demo' | 'live';

export interface CourseItem {
  id: string;
  name: string;
  teacher: string;
  location: string;
  dayOfWeek: number; // 1 = Mon .. 7 = Sun
  startSection: number; // 1..10
  endSection: number; // 1..10
  weeks: number[]; // e.g. [1,2,3,...16]
  color: 'pink' | 'blue' | 'green' | 'purple' | 'yellow' | 'cyan';
  credit?: number;
  note?: string;
}

export interface HomeworkOrAlert {
  id: string;
  tag: '作业' | '调课' | '考试';
  courseName: string;
  title: string;
  badgeText: string;
  deadline?: string;
  detail: string;
}

export interface GradeItem {
  id: string;
  semester: string;
  courseName: string;
  type: '考试' | '实验' | '考查';
  credit: number;
  gpa: number | null;
  teacher: string;
  score: string; // e.g. '92' or '优秀'
  numericScore: number; // for weighted average calculation
  level: '优秀' | '良好' | '中等' | '及格' | '不及格';
  passed: boolean;
}

export interface ExamItem {
  id: string;
  courseName: string;
  date: string;
  timeRange: string;
  location: string;
  seatNo: string;
  type: '期末考试' | '期中考试' | '补考';
}

export interface NoticeItem {
  id: string;
  title: string;
  category: '停补换课' | '教务通知' | '考试安排';
  date: string;
  summary: string;
  content: string;
  read: boolean;
}

export interface ElectiveCourse {
  id: string;
  block: '板块 1' | '板块 2' | '板块 3';
  name: string;
  teacher: string;
  credit: number;
  schedule: string;
  capacity: number;
  enrolled: number;
  selected: boolean;
}

export interface DormElectricity {
  id: string;
  dormName: string;
  remainingKwh: number;
  usedKwh: number;
  totalCapacityKwh: number;
  powerNormal: boolean;
  updatedAt: string;
}

export interface WaterDevice {
  id: string;
  name: string;
  code: string;
  location: string;
  type: '洗澡水控' | '饮水机';
  status: 'idle' | 'running';
  startedAt?: number;
}

export interface LaundryMachine {
  id: string;
  name: string;
  location: string;
  code: string;
  status: '空闲' | '使用中';
  remainingMinutes?: number;
}

export interface LaundryOrder {
  id: string;
  machineName: string;
  location: string;
  mode: string;
  price: number;
  status: '已完成' | '运行中';
  createdAt: string;
}

export interface PlatformBinding {
  izhgx: {
    bound: boolean;
    studentId: string;
    studentName: string;
    college: string;
    lastSyncAt?: string;
    baseUrl: string;
  };
  wanmei: {
    bound: boolean;
    account: string;
    dormName: string;
    lastSyncAt?: string;
    baseUrl: string;
  };
  zhuli: {
    bound: boolean;
    account: string;
    balance: number;
    lastSyncAt?: string;
    baseUrl: string;
  };
}

export interface AppPreferences {
  lowPowerThreshold: number;
  lowPowerNotifyEnabled: boolean;
  lastLowPowerNotifiedDate: string | null;
  currentWeek: number;
  semesterLabel: string;
  dataMode: DataMode;
  onboardingCompleted: boolean;
}
