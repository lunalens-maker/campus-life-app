import { CourseItem, DataMode, ExamItem, GradeItem, NoticeItem } from '../types';
import { MOCK_COURSES, MOCK_EXAMS, MOCK_GRADES, MOCK_NOTICES } from '../data/mockData';

/**
 * Endpoints confirmed from the user's Reqable HAR.
 * The login exchange is intentionally not implemented here: the school app's
 * login request is encrypted and the HAR token is session-specific.
 */
export const IZHgx_ENDPOINTS = {
  semesters: '/api/baseInfo/mobile/common/querySemester',
  currentWeeks: '/api/baseInfo/mobile/common/queryCurrentSemesterWeekList',
  schedule: '/api/arrange/mobile/courseSchedule/courseSchedule',
  grades: '/api/score/mobile/scoremange/query',
} as const;

export interface IzhgxLoginParams {
  baseUrl: string;
  studentId: string;
  password: string;
  captchaCode: string;
}

export interface IzhgxLoginResult {
  success: boolean;
  token?: string;
  studentName?: string;
  college?: string;
  message: string;
}

type ApiEnvelope<T> = {
  code?: number | string;
  msg?: string;
  message?: string;
  data?: T;
};

type RawGrade = Record<string, unknown>;
type RawCourse = Record<string, unknown>;

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

const first = (row: RawGrade, keys: string[]): unknown => {
  for (const key of keys) if (row[key] !== undefined && row[key] !== null) return row[key];
  return undefined;
};

const asNumber = (value: unknown, fallback = 0): number => {
  const parsed = typeof value === 'number' ? value : Number(String(value ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toSemesterLabel = (value: unknown): string => {
  if (typeof value === 'string') return value;
  const row = asRecord(value);
  const year = first(row, ['academicYear', 'yearName', 'xnmc', 'xn', 'year']);
  const term = first(row, ['semesterName', 'termName', 'xqmc', 'xq', 'semester']);
  return [year, term].filter(Boolean).join(' ') || '未知学期';
};

const unwrapList = (payload: unknown, keys: string[]): Record<string, unknown>[] => {
  if (Array.isArray(payload)) return payload.map(asRecord);
  const root = asRecord(payload);
  for (const key of keys) {
    const value = root[key];
    if (Array.isArray(value)) return value.map(asRecord);
  }
  return [];
};

const normalizeScore = (value: unknown): { score: string; numeric: number; level: GradeItem['level']; passed: boolean } => {
  const score = String(value ?? '');
  const numeric = asNumber(value, Number.NaN);
  if (!Number.isFinite(numeric)) {
    const normalized = score.trim();
    const passed = !['不及格', '未通过', '缺考', ''].includes(normalized);
    return { score: normalized || '—', numeric: 0, level: passed ? '良好' : '不及格', passed };
  }
  const level: GradeItem['level'] =
    numeric >= 90 ? '优秀' : numeric >= 80 ? '良好' : numeric >= 70 ? '中等' : numeric >= 60 ? '及格' : '不及格';
  return { score, numeric, level, passed: numeric >= 60 };
};

const mapGrade = (row: RawGrade, index: number, semester: string): GradeItem => {
  const rawScore = first(row, ['score', 'totalScore', 'scoreChar', 'cj', 'kscj', 'zpcj', 'scoreValue']);
  const normalized = normalizeScore(rawScore);
  const rawType = String(first(row, ['scoreType', 'courseType']) ?? '');
  const type: GradeItem['type'] = /实验/.test(rawType) ? '实验' : /考查/.test(rawType) ? '考查' : '考试';
  return {
    id: String(first(row, ['studentScoreId', 'id', 'courseId', 'kcid']) ?? `grade-${semester}-${index}`),
    semester: String(first(row, ['semesterLabel', 'semesterName', 'termName', 'xqmc']) ?? semester),
    courseName: String(first(row, ['course', 'courseName', '课程名称', 'kcmc', 'name']) ?? '未命名课程'),
    type,
    credit: asNumber(first(row, ['courseCredit', 'credit', 'xf'])),
    // GPA and teacher are not present in the confirmed response; do not invent them.
    gpa: null,
    teacher: String(first(row, ['teacherName', 'jsxm', 'teacher']) ?? '—'),
    score: normalized.score,
    numericScore: normalized.numeric,
    level: normalized.level,
    passed: normalized.passed,
  };
};

const palette: CourseItem['color'][] = ['blue', 'green', 'purple', 'pink', 'yellow', 'cyan'];

const mapCourse = (row: RawCourse, index: number): CourseItem | null => {
  const day = asNumber(first(row, ['dayOfWeek', 'weekday', 'weekDay', 'xqj', 'day']));
  const start = asNumber(first(row, ['time', 'startSection', 'startNode', 'start', 'ksjc', 'sectionStart']));
  const end = asNumber(first(row, ['endSection', 'endNode', 'end', 'jsjc', 'sectionEnd']), start);
  if (day < 1 || day > 7 || start < 1 || start > 20) return null;

  // The verified schedule response is week-scoped. Its "weeks" value identifies
  // the queried week, while each row describes one class period.
  const rawWeeks = first(row, ['weeks', 'weekList', 'teachingWeeks', 'zcd', 'week']);
  const weeks = Array.isArray(rawWeeks)
    ? rawWeeks.map((w) => asNumber(w)).filter((w) => w > 0)
    : String(rawWeeks ?? '')
        .split(/[,，\s]+/)
        .map((w) => asNumber(w))
        .filter((w) => w > 0);

  return {
    id: String(first(row, ['courseCode', 'teachingClassCode', 'id', 'courseId', 'kcid']) ?? `course-${index}`),
    name: String(first(row, ['courseName', 'course', 'kcmc', 'name']) ?? '未命名课程'),
    teacher: String(first(row, ['teacherName', 'jsxm', 'teacher']) ?? '—'),
    location: String(first(row, ['classroomName', 'classroom', 'location', '教室', 'jxcdmc']) ?? '—'),
    dayOfWeek: day,
    startSection: start,
    endSection: Math.max(start, end),
    weeks,
    color: palette[index % palette.length],
    credit: asNumber(first(row, ['credit', 'courseCredit', 'xf'])),
  };
};

export class IzhgxAdapter {
  normalizeGrades(rows: unknown, semesterLabel: string): GradeItem[] {
    return unwrapList(rows, ['scoreList', 'list', 'rows', 'records'])
      .map((row, index) => mapGrade(row, index, semesterLabel));
  }

  normalizeCourses(rows: unknown, currentWeek: number): CourseItem[] {
    const mapped = unwrapList(rows, ['course', 'list', 'rows', 'records'])
      .map((row, index) => {
        const item = mapCourse(row, index);
        if (item && item.weeks.length === 0 && currentWeek > 0) item.weeks = [currentWeek];
        return item;
      })
      .filter((course): course is CourseItem => Boolean(course))
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startSection - b.startSection);

    const merged: CourseItem[] = [];
    for (const course of mapped) {
      const previous = merged[merged.length - 1];
      const sameClass = previous
        && previous.dayOfWeek === course.dayOfWeek
        && previous.name === course.name
        && previous.teacher === course.teacher
        && previous.location === course.location
        && previous.weeks.join(',') === course.weeks.join(',')
        && course.startSection <= previous.endSection + 1;
      if (sameClass) {
        previous.endSection = Math.max(previous.endSection, course.endSection);
      } else {
        merged.push({ ...course });
      }
    }
    return merged;
  }

  async login(params: IzhgxLoginParams, mode: DataMode): Promise<IzhgxLoginResult> {
    if (mode === 'demo') {
      if (!params.studentId.trim()) return { success: false, message: '请输入学号' };
      return {
        success: true,
        token: `demo-izhgx-token-${Date.now()}`,
        studentName: '示例同学',
        college: '计算机科学与技术学院',
        message: '已连接 i智慧工院（演示模式）',
      };
    }
    return {
      success: false,
      message: '成绩和课表接口已配置，但学校登录授权尚未接入。请先切回演示模式；不要重复输入密码。',
    };
  }

  private async post<T>(baseUrl: string, path: string, token: string, body: unknown): Promise<T> {
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', accessToken: token },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`教务接口请求失败（HTTP ${response.status}）`);
    const envelope = (await response.json()) as ApiEnvelope<T>;
    if (envelope.code !== undefined && ![0, 200, '0', '200', 'success', 'SUCCESS'].includes(envelope.code)) {
      throw new Error(envelope.msg ?? envelope.message ?? `教务接口返回错误码 ${envelope.code}`);
    }
    if (envelope.data === undefined) throw new Error('教务接口未返回 data');
    return envelope.data;
  }

  async fetchCourses(
    baseUrl: string,
    token: string,
    mode: DataMode,
    options: { academicYearSemester: string; userId: string; userType: string; weeks: number[] },
  ): Promise<CourseItem[]> {
    if (mode === 'demo') return MOCK_COURSES;
    const data = await this.post<unknown>(baseUrl, IZHgx_ENDPOINTS.schedule, token, options);
    const root = asRecord(data);
    const rawCourses = root.course ?? asRecord(data).course;
    const courses = unwrapList(rawCourses ?? data, ['list', 'rows', 'records', 'course']);
    const timeRows = unwrapList(root.time, []);
    const sectionById = new Map<string, number>();
    for (const time of timeRows) {
      const id = String(first(time, ['id', 'timeId', 'jcsjId']) ?? '');
      const section = asNumber(first(time, ['section', 'node', 'jcsj', 'jcdm', 'sort']));
      if (id && section > 0) sectionById.set(id, section);
    }
    return courses
      .map((row, index) => {
        const normalized = { ...row };
        if (!first(normalized, ['startSection', 'startNode', 'start', 'ksjc', 'sectionStart'])) {
          const startId = String(first(row, ['startTimeId', 'startId', 'startTime']) ?? '');
          const endId = String(first(row, ['endTimeId', 'endId', 'endTime']) ?? startId);
          normalized.startSection = sectionById.get(startId);
          normalized.endSection = sectionById.get(endId);
        }
        return mapCourse(normalized, index);
      })
      .filter((course): course is CourseItem => Boolean(course));
  }

  async fetchGrades(
    baseUrl: string,
    token: string,
    mode: DataMode,
    params: { semesterId: string; studentId: string },
  ): Promise<GradeItem[]> {
    if (mode === 'demo') return MOCK_GRADES;
    const data = await this.post<unknown>(baseUrl, IZHgx_ENDPOINTS.grades, token, params);
    const root = asRecord(data);
    const statistics = asRecord(root.scoreStatisticsVo);
    const semester = String(first(statistics, ['semesterName', 'termName', 'xqmc']) ?? params.semesterId);
    const rows = unwrapList(root.scoreList ?? data, ['list', 'rows', 'records', 'scoreList']);
    return rows.map((row, index) => mapGrade(row, index, semester));
  }

  async fetchExams(_baseUrl: string, _token: string, mode: DataMode): Promise<ExamItem[]> {
    if (mode === 'demo') return MOCK_EXAMS;
    throw new Error('本次只接入成绩与课表，考试信息接口尚未接入');
  }

  async fetchNotices(_baseUrl: string, _token: string, mode: DataMode): Promise<NoticeItem[]> {
    if (mode === 'demo') return MOCK_NOTICES;
    throw new Error('本次只接入成绩与课表，教务通知接口尚未接入');
  }
}

export const izhgxAdapter = new IzhgxAdapter();
