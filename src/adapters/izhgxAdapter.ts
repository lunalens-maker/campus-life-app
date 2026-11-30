import { CourseItem, DataMode, ExamItem, GradeItem, NoticeItem } from '../types';
import { MOCK_COURSES, MOCK_EXAMS, MOCK_GRADES, MOCK_NOTICES } from '../data/mockData';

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

/**
 * i智慧工院适配器
 * - demo 模式：直接返回本地模拟数据，无需真实网络
 * - live 模式：按抓包得到的实际接口路径发起请求（外网直连 + 简单算术验证码）
 */
export class IzhgxAdapter {
  async login(params: IzhgxLoginParams, mode: DataMode): Promise<IzhgxLoginResult> {
    if (mode === 'demo') {
      if (!params.studentId.trim() || !params.password.trim()) {
        return { success: false, message: '请输入学号和密码' };
      }
      return {
        success: true,
        token: `demo-izhgx-token-${Date.now()}`,
        studentName: '示例同学',
        college: '计算机科学与技术学院',
        message: '已连接 i智慧工院（演示模式）',
      };
    }

    // 真实接口模式：根据抓包结果替换下方路径与字段
    try {
      const resp = await fetch(`${params.baseUrl.replace(/\/$/, '')}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: params.studentId,
          password: params.password,
          captcha: params.captchaCode,
        }),
      });
      if (!resp.ok) {
        return { success: false, message: `登录失败（HTTP ${resp.status}），请检查接口地址或抓包配置` };
      }
      const data = await resp.json();
      return {
        success: true,
        token: data.token ?? data.data?.token,
        studentName: data.name ?? data.data?.name ?? params.studentId,
        college: data.college ?? data.data?.college ?? '工学院',
        message: 'i智慧工院登录成功',
      };
    } catch (err) {
      return {
        success: false,
        message: `无法连接 i智慧工院接口：${err instanceof Error ? err.message : '网络或跨域限制'}`,
      };
    }
  }

  async fetchCourses(baseUrl: string, token: string, mode: DataMode): Promise<CourseItem[]> {
    if (mode === 'demo') return MOCK_COURSES;
    const resp = await fetch(`${baseUrl.replace(/\/$/, '')}/api/jw/schedule`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) throw new Error(`课表拉取失败: HTTP ${resp.status}`);
    return (await resp.json()) as CourseItem[];
  }

  async fetchGrades(baseUrl: string, token: string, mode: DataMode): Promise<GradeItem[]> {
    if (mode === 'demo') return MOCK_GRADES;
    const resp = await fetch(`${baseUrl.replace(/\/$/, '')}/api/jw/grades`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) throw new Error(`成绩拉取失败: HTTP ${resp.status}`);
    return (await resp.json()) as GradeItem[];
  }

  async fetchExams(baseUrl: string, token: string, mode: DataMode): Promise<ExamItem[]> {
    if (mode === 'demo') return MOCK_EXAMS;
    const resp = await fetch(`${baseUrl.replace(/\/$/, '')}/api/jw/exams`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) throw new Error(`考试信息拉取失败: HTTP ${resp.status}`);
    return (await resp.json()) as ExamItem[];
  }

  async fetchNotices(baseUrl: string, token: string, mode: DataMode): Promise<NoticeItem[]> {
    if (mode === 'demo') return MOCK_NOTICES;
    const resp = await fetch(`${baseUrl.replace(/\/$/, '')}/api/jw/notices`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) throw new Error(`教务通知拉取失败: HTTP ${resp.status}`);
    return (await resp.json()) as NoticeItem[];
  }
}

export const izhgxAdapter = new IzhgxAdapter();
