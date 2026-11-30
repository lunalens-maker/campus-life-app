import { Capacitor, registerPlugin } from '@capacitor/core';

export interface RawAcademicSyncResult {
  studentName: string;
  studentId: string;
  college: string;
  semesterLabel: string;
  semesterId: string;
  week: number;
  grades: Array<Record<string, unknown>>;
  courses: unknown;
}

interface CampusAcademicPlugin {
  syncAcademicData(): Promise<RawAcademicSyncResult>;
}

const nativeAcademic = registerPlugin<CampusAcademicPlugin>('CampusAcademic');

export async function syncAcademicData(): Promise<RawAcademicSyncResult> {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('请在安卓校园助手 App 中连接学校账号');
  }
  return nativeAcademic.syncAcademicData();
}
