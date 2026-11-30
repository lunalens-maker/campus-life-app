import React, { useState } from 'react';
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  Droplets,
  RefreshCw,
  WashingMachine,
  Zap,
} from 'lucide-react';
import { AppPreferences, PlatformBinding } from '../types';
import { generateArithmeticCaptcha } from '../utils/helpers';
import { izhgxAdapter } from '../adapters/izhgxAdapter';
import { zhuliAdapter } from '../adapters/zhuliAdapter';

interface OnboardingFlowProps {
  bindings: PlatformBinding;
  preferences: AppPreferences;
  onUpdateBindings: (next: PlatformBinding) => void;
  onUpdatePreferences: (next: AppPreferences) => void;
  onFinish: () => void;
  onToast: (msg: string) => void;
}

const STEP_LABELS = ['欢迎', '教务', '服务', '偏好', '完成'];

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  bindings,
  preferences,
  onUpdateBindings,
  onUpdatePreferences,
  onFinish,
  onToast,
}) => {
  const [step, setStep] = useState(0);

  // 第 2 步：i智慧工院
  const [studentId, setStudentId] = useState(bindings.izhgx.studentId);
  const [jwPassword, setJwPassword] = useState('demo123456');
  const [captcha, setCaptcha] = useState(() => generateArithmeticCaptcha());
  const [captchaInput, setCaptchaInput] = useState('');
  const [jwLoading, setJwLoading] = useState(false);

  // 第 3 步：完美校园 + 住理生活
  const [wanmeiDorm, setWanmeiDorm] = useState(bindings.wanmei.dormName);
  const [zhuliAccount, setZhuliAccount] = useState(bindings.zhuli.account);
  const [zhuliPassword, setZhuliPassword] = useState('demo123456');

  // 第 4 步：偏好
  const [threshold, setThreshold] = useState(preferences.lowPowerThreshold);
  const [notifyEnabled, setNotifyEnabled] = useState(preferences.lowPowerNotifyEnabled);

  const handleJwSubmit = async () => {
    if (preferences.dataMode === 'demo' && captchaInput.trim() && Number(captchaInput.trim()) !== captcha.answer) {
      onToast('算术验证码不正确，请重新计算');
      setCaptcha(generateArithmeticCaptcha());
      setCaptchaInput('');
      return;
    }
    setJwLoading(true);
    const res = await izhgxAdapter.login(
      {
        baseUrl: bindings.izhgx.baseUrl,
        studentId,
        password: jwPassword,
        captchaCode: captchaInput || String(captcha.answer),
      },
      preferences.dataMode
    );
    setJwLoading(false);
    if (!res.success) {
      onToast(res.message);
      return;
    }
    onUpdateBindings({
      ...bindings,
      izhgx: {
        ...bindings.izhgx,
        bound: true,
        studentId,
        studentName: res.studentName ?? bindings.izhgx.studentName,
        college: res.college ?? bindings.izhgx.college,
      },
    });
    onToast(res.message);
    setStep(2);
  };

  const handleServicesSubmit = async () => {
    const res = await zhuliAdapter.login(
      bindings.zhuli.baseUrl,
      zhuliAccount,
      zhuliPassword,
      preferences.dataMode
    );
    onUpdateBindings({
      ...bindings,
      wanmei: {
        ...bindings.wanmei,
        bound: true,
        dormName: wanmeiDorm || '3号楼 306',
      },
      zhuli: {
        ...bindings.zhuli,
        bound: res.success,
        account: zhuliAccount,
        balance: res.balance ?? bindings.zhuli.balance,
      },
    });
    onToast('已保存完美校园与住理生活绑定信息');
    setStep(3);
  };

  const handlePrefsSubmit = () => {
    onUpdatePreferences({
      ...preferences,
      lowPowerThreshold: threshold,
      lowPowerNotifyEnabled: notifyEnabled,
    });
    setStep(4);
  };

  return (
    <div className="app-shell" style={{ background: '#F7F8FA' }}>
      <div style={{ padding: '18px 20px 0' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 13,
            color: 'var(--text-secondary)',
            marginBottom: 12,
          }}
        >
          <span>初次设置</span>
          <span>
            {step + 1} / {STEP_LABELS.length}
          </span>
        </div>

        {/* 顶部 5 步进度条 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
          {STEP_LABELS.map((label, idx) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div
                style={{
                  height: 3,
                  borderRadius: 99,
                  background: idx <= step ? 'var(--primary)' : '#DDE2EA',
                  marginBottom: 8,
                  transition: 'background 0.2s ease',
                }}
              />
              <span
                style={{
                  fontSize: 12,
                  fontWeight: idx === step ? 700 : 500,
                  color: idx === step ? 'var(--primary)' : 'var(--text-secondary)',
                }}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 主体内容 */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '28px 20px 30px',
        }}
      >
        {step === 0 && (
          <div style={{ marginTop: 28, textAlign: 'center' }}>
            <div
              style={{
                width: 92,
                height: 92,
                margin: '0 auto 22px',
                borderRadius: 24,
                background: 'linear-gradient(135deg, #1E63B5 0%, #0E3C75 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: '0 14px 28px rgba(29, 86, 150, 0.28)',
              }}
            >
              <Calendar size={44} />
            </div>
            <h1 style={{ fontSize: 26, fontWeight: 800, margin: '0 0 8px' }}>欢迎使用校园助手</h1>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: '0 0 28px' }}>
              i智慧工院 · 完美校园电费 · 住理生活，一处搞定
            </p>

            <div className="card" style={{ textAlign: 'left', padding: '18px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '8px 0' }}>
                <Calendar size={20} color="#1D5696" />
                <div>
                  <span style={{ fontWeight: 700, marginRight: 10 }}>课程</span>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    i智慧工院课表与成绩同步
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '8px 0' }}>
                <Droplets size={20} color="#1D5696" />
                <div>
                  <span style={{ fontWeight: 700, marginRight: 10 }}>洗浴/喝水</span>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    住理生活账密登录与常用设备
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '8px 0' }}>
                <Zap size={20} color="#1D5696" />
                <div>
                  <span style={{ fontWeight: 700, marginRight: 10 }}>电费</span>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    完美校园余额查询与低电量提醒
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '8px 0' }}>
                <WashingMachine size={20} color="#1D5696" />
                <div>
                  <span style={{ fontWeight: 700, marginRight: 10 }}>洗衣</span>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    扫码查看洗衣机状态与订单
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 6px' }}>连接 i智慧工院</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 18px' }}>
              支持外网流量直连与简单算术验证，账号密码仅保存在本机。
            </p>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>学号</div>
                <input
                  className="input-field"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="请输入学号"
                />
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>教务密码</div>
                <input
                  className="input-field"
                  type="password"
                  value={jwPassword}
                  onChange={(e) => setJwPassword(e.target.value)}
                  placeholder="请输入密码"
                />
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>
                  算术验证码（演示模式可直接留空或输入答案）
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <input
                    className="input-field"
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value)}
                    placeholder="输入计算结果"
                  />
                  <button
                    type="button"
                    onClick={() => setCaptcha(generateArithmeticCaptcha())}
                    style={{
                      flexShrink: 0,
                      border: '1px solid #D5E2F2',
                      background: '#EEF4FB',
                      color: '#1D5696',
                      borderRadius: 12,
                      padding: '10px 14px',
                      fontWeight: 800,
                      fontSize: 15,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <span>{captcha.expression}</span>
                    <RefreshCw size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 6px' }}>绑定校园服务</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 18px' }}>
              配置完美校园电费宿舍与住理生活洗浴账密。
            </p>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--primary)' }}>
                完美校园 · 宿舍电费（仅查询）
              </div>
              <input
                className="input-field"
                value={wanmeiDorm}
                onChange={(e) => setWanmeiDorm(e.target.value)}
                placeholder="例如：3号楼 306"
              />
            </div>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--primary)' }}>
                住理生活 · 洗澡水控（账密登录）
              </div>
              <input
                className="input-field"
                value={zhuliAccount}
                onChange={(e) => setZhuliAccount(e.target.value)}
                placeholder="住理生活账号 / 手机号"
              />
              <input
                className="input-field"
                type="password"
                value={zhuliPassword}
                onChange={(e) => setZhuliPassword(e.target.value)}
                placeholder="住理生活密码"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 6px' }}>设置提醒偏好</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 18px' }}>
              宿舍电量低于设定阈值时，每天最多提醒一次。
            </p>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Bell size={20} color="#1D5696" />
                  <div>
                    <div style={{ fontWeight: 700 }}>开启低电量提醒</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>每天最多发送一次</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={notifyEnabled}
                  onChange={(e) => setNotifyEnabled(e.target.checked)}
                  style={{ width: 20, height: 20, accentColor: '#1D5696' }}
                />
              </div>
              <div>
                <div style={{ fontSize: 13, marginBottom: 8 }}>
                  提醒阈值：<strong>{threshold} 度</strong>
                </div>
                <input
                  type="range"
                  min={5}
                  max={30}
                  step={1}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#1D5696' }}
                />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div style={{ marginTop: 40, textAlign: 'center' }}>
            <CheckCircle2 size={72} color="#2A7B4F" style={{ marginBottom: 16 }} />
            <h2 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 8px' }}>全部准备就绪</h2>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              当前已启用 <strong>演示数据模式</strong>，你可以立即体验完整课表、成绩、电费提醒、住理洗浴与洗衣功能。
              <br />
              后续在「我的 → 数据源设置」中填入抓包接口即可切换为真实数据。
            </p>
          </div>
        )}

        {/* 底部操作按钮 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {step === 0 && (
            <button type="button" className="primary-btn" onClick={() => setStep(1)}>
              <span>开始设置</span>
              <ArrowRight size={18} />
            </button>
          )}
          {step === 1 && (
            <button type="button" className="primary-btn" onClick={handleJwSubmit} disabled={jwLoading}>
              <span>{jwLoading ? '正在验证...' : '验证并继续'}</span>
              <ArrowRight size={18} />
            </button>
          )}
          {step === 2 && (
            <button type="button" className="primary-btn" onClick={handleServicesSubmit}>
              <span>保存服务绑定</span>
              <ArrowRight size={18} />
            </button>
          )}
          {step === 3 && (
            <button type="button" className="primary-btn" onClick={handlePrefsSubmit}>
              <span>下一步</span>
              <ArrowRight size={18} />
            </button>
          )}
          {step === 4 && (
            <button type="button" className="primary-btn" onClick={onFinish}>
              <span>进入校园助手</span>
              <ArrowRight size={18} />
            </button>
          )}
          {step > 0 && step < 4 && (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--text-secondary)',
                fontSize: 13,
                padding: 6,
                cursor: 'pointer',
              }}
            >
              先跳过这一步
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
