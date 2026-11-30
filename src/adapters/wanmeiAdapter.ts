import { DataMode, DormElectricity } from '../types';
import { MOCK_ELECTRICITY } from '../data/mockData';
import { formatNow } from '../utils/helpers';

/**
 * 完美校园电费适配器（仅做余额查询 + 低电量提醒，不涉及支付扣款）
 */
export class WanmeiElectricityAdapter {
  async fetchElectricity(
    baseUrl: string,
    token: string,
    mode: DataMode,
    currentList?: DormElectricity[]
  ): Promise<DormElectricity[]> {
    if (mode === 'demo') {
      const now = formatNow();
      const base = currentList && currentList.length > 0 ? currentList : MOCK_ELECTRICITY;
      // 模拟轻微电量波动
      return base.map((item) => {
        const delta = Number((Math.random() * 0.15).toFixed(2));
        const nextRemaining = Math.max(0, Number((item.remainingKwh - delta).toFixed(2)));
        const nextUsed = Number((item.usedKwh + delta).toFixed(2));
        return {
          ...item,
          remainingKwh: nextRemaining,
          usedKwh: nextUsed,
          updatedAt: now,
        };
      });
    }

    const resp = await fetch(`${baseUrl.replace(/\/$/, '')}/api/electricity/balance`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) throw new Error(`完美校园电费查询失败: HTTP ${resp.status}`);
    return (await resp.json()) as DormElectricity[];
  }

  /**
   * 检查是否存在低于阈值的宿舍，并在允许时发送浏览器/系统通知（每天最多一次）
   */
  checkLowPowerAlert(
    dorms: DormElectricity[],
    threshold: number,
    enabled: boolean,
    lastNotifiedDate: string | null,
    todayDate: string
  ): { shouldNotify: boolean; lowDorms: DormElectricity[] } {
    const lowDorms = dorms.filter((d) => d.remainingKwh < threshold);
    if (!enabled || lowDorms.length === 0) {
      return { shouldNotify: false, lowDorms };
    }
    if (lastNotifiedDate === todayDate) {
      return { shouldNotify: false, lowDorms };
    }
    return { shouldNotify: true, lowDorms };
  }
}

export const wanmeiAdapter = new WanmeiElectricityAdapter();
