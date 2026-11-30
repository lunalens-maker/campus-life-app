import { Capacitor, registerPlugin } from '@capacitor/core';

export interface RawAcademicSyncResult {
  studentName: string;
  studentId: string;
  college: string;
  semesterLabel: string;
  semesterId: string;
  week: number;
  grades: Array<Record<string, unknown>>;
  courses: Array<Record<string, unknown>>;
}

interface CampusAcademicPlugin {
  syncAcademicData(options?: { week?: number }): Promise<RawAcademicSyncResult>;
}

const nativeAcademic = registerPlugin<CampusAcademicPlugin>('CampusAcademic');

export async function syncAcademicData(week?: number): Promise<RawAcademicSyncResult> {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('请在安卓校园助手 App 中连接学校账号');
  }
  return nativeAcademic.syncAcademicData(week ? { week } : undefined);
}
