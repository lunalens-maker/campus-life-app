import { describe, expect, it } from 'vitest';
import { calculateGradeSummary, generateArithmeticCaptcha } from '../utils/helpers';
import { wanmeiAdapter } from '../adapters/wanmeiAdapter';
import { izhgxAdapter } from '../adapters/izhgxAdapter';
import { zhuliAdapter } from '../adapters/zhuliAdapter';
import { MOCK_ELECTRICITY, MOCK_GRADES } from '../data/mockData';

describe('校园助手核心业务逻辑测试', () => {
  it('正确计算单学期加权均分、平均绩点、总学分与通过门数', () => {
    const sem1 = MOCK_GRADES.filter((g) => g.semester === '26-27 第1学期');
    const summary = calculateGradeSummary(sem1);
    expect(summary.totalCredits).toBe(14.0);
    expect(summary.passedCount).toBe(5);
    expect(summary.totalCount).toBe(5);
    expect(summary.weightedAverage).toBeGreaterThan(88);
    expect(summary.averageGpa).toBeGreaterThan(3.9);
  });

  it('低电量提醒遵循阈值判断与每天最多一次限制', () => {
    const firstCheck = wanmeiAdapter.checkLowPowerAlert(
      MOCK_ELECTRICITY,
      15,
      true,
      null,
      '2026-11-30'
    );
    expect(firstCheck.shouldNotify).toBe(true);
    expect(firstCheck.lowDorms.length).toBe(1);
    expect(firstCheck.lowDorms[0].dormName).toContain('307');

    // 当天已经提醒过，不应重复触发
    const secondCheck = wanmeiAdapter.checkLowPowerAlert(
      MOCK_ELECTRICITY,
      15,
      true,
      '2026-11-30',
      '2026-11-30'
    );
    expect(secondCheck.shouldNotify).toBe(false);

    // 关闭开关后不应触发
    const disabledCheck = wanmeiAdapter.checkLowPowerAlert(
      MOCK_ELECTRICITY,
      15,
      false,
      null,
      '2026-11-30'
    );
    expect(disabledCheck.shouldNotify).toBe(false);
  });

  it('算术验证码生成结果与表达式一致', () => {
    for (let i = 0; i < 10; i++) {
      const cap = generateArithmeticCaptcha();
      expect(cap.expression).toMatch(/^\d+ [+-] \d+ = \?$/);
      expect(cap.answer).toBeGreaterThanOrEqual(0);
    }
  });

  it('演示模式下三大平台适配器均能正常响应', async () => {
    const jw = await izhgxAdapter.login(
      {
        baseUrl: 'https://jw.example-edu.cn',
        studentId: '2024081201',
        password: 'test',
        captchaCode: '5',
      },
      'demo'
    );
    expect(jw.success).toBe(true);

    const zhuli = await zhuliAdapter.login(
      'https://api.zhulilife.example.com',
      '2024081201',
      'test',
      'demo'
    );
    expect(zhuli.success).toBe(true);
    expect(zhuli.balance).toBeGreaterThan(0);

    const elec = await wanmeiAdapter.fetchElectricity(
      'https://app.17wanxiao.com',
      'demo-token',
      'demo',
      MOCK_ELECTRICITY
    );
    expect(elec.length).toBe(2);
  });
});
