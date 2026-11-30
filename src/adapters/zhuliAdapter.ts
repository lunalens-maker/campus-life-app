import { DataMode } from '../types';

export interface ZhuliLoginResult {
  success: boolean;
  balance?: number;
  message: string;
}

/**
 * 住理生活适配器（支持账密登录、余额查询、云端设备启停）
 */
export class ZhuliWaterAdapter {
  async login(
    baseUrl: string,
    account: string,
    password: string,
    mode: DataMode
  ): Promise<ZhuliLoginResult> {
    if (mode === 'demo') {
      if (!account.trim() || !password.trim()) {
        return { success: false, message: '请输入住理生活账号和密码' };
      }
      return {
        success: true,
        balance: 36.5,
        message: '住理生活账密登录成功（演示模式）',
      };
    }

    try {
      const resp = await fetch(`${baseUrl.replace(/\/$/, '')}/api/user/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account, password }),
      });
      if (!resp.ok) {
        return { success: false, message: `住理生活登录失败（HTTP ${resp.status}）` };
      }
      const data = await resp.json();
      return {
        success: true,
        balance: Number(data.balance ?? data.data?.balance ?? 0),
        message: '住理生活登录成功',
      };
    } catch (err) {
      return {
        success: false,
        message: `无法连接住理生活接口：${err instanceof Error ? err.message : '网络错误'}`,
      };
    }
  }

  async toggleDevice(
    baseUrl: string,
    deviceCode: string,
    action: 'start' | 'stop',
    mode: DataMode
  ): Promise<{ success: boolean; message: string }> {
    if (mode === 'demo') {
      return {
        success: true,
        message:
          action === 'start'
            ? `已启动设备 ${deviceCode}，请在设备上调节水温并用水`
            : `已关闭设备 ${deviceCode}，本次用水已结算`,
      };
    }

    const resp = await fetch(`${baseUrl.replace(/\/$/, '')}/api/device/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceCode }),
    });
    if (!resp.ok) {
      return { success: false, message: `设备操作失败（HTTP ${resp.status}）` };
    }
    return { success: true, message: action === 'start' ? '设备已启动' : '设备已停止' };
  }
}

export const zhuliAdapter = new ZhuliWaterAdapter();
