import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  Droplets,
  GraduationCap,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react';
import { AppPreferences, PlatformBinding } from '../types';

const APP_VERSION = '1.0.3';
const OTA_VERSION_URL =
  'https://github.com/lunalens-maker/campus-life-app/releases/download/latest/version.json';

interface ProfilePageProps {
  bindings: PlatformBinding;
  preferences: AppPreferences;
  onUpdateBindings: (next: PlatformBinding) => void;
  onUpdatePreferences: (next: AppPreferences) => void;
  onRestartOnboarding: () => void;
  onResetAllData: () => void;
  onToast: (msg: string) => void;
  onSyncAcademicData: () => void;
  academicSyncing: boolean;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  bindings,
  preferences,
  onUpdateBindings,
  onUpdatePreferences,
  onRestartOnboarding,
  onResetAllData,
  onToast,
  onSyncAcademicData,
  academicSyncing,
}) => {
  const [izhgxUrl, setIzhgxUrl] = useState(bindings.izhgx.baseUrl);
  const [wanmeiUrl, setWanmeiUrl] = useState(bindings.wanmei.baseUrl);
  const [zhuliUrl, setZhuliUrl] = useState(bindings.zhuli.baseUrl);

  const handleSaveUrls = () => {
    onUpdateBindings({
      ...bindings,
      izhgx: { ...bindings.izhgx, baseUrl: izhgxUrl.trim() || bindings.izhgx.baseUrl },
      wanmei: { ...bindings.wanmei, baseUrl: wanmeiUrl.trim() || bindings.wanmei.baseUrl },
      zhuli: { ...bindings.zhuli, baseUrl: zhuliUrl.trim() || bindings.zhuli.baseUrl },
    });
    onToast('已保存接口地址配置');
  };

  return (
    <div className="page-content">
      <h1 className="page-title">我的</h1>

      {/* 个人名片 */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: 999,
            background: 'linear-gradient(135deg, #1E63B5, #14437A)',
            color: '#fff',
            fontSize: 22,
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {bindings.izhgx.studentName.slice(0, 1)}
        </div>
        <div>
          <div style={{ fontSize: 19, fontWeight: 800 }}>{bindings.izhgx.studentName}</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
            {bindings.izhgx.college} · {bindings.izhgx.studentId}
          </div>
        </div>
      </div>

      {/* 已绑定平台状态 */}
      <div className="section-label">已连接平台</div>
      <div className="card" style={{ padding: '6px 18px' }}>
        <PlatformRow
          icon={<GraduationCap size={20} color="#1D5696" />}
          name="i智慧工院"
          detail={`学号 ${bindings.izhgx.studentId} · 外网直连`}
          bound={bindings.izhgx.bound}
        />
        <PlatformRow
          icon={<Zap size={20} color="#D97706" />}
          name="完美校园（电费）"
          detail={`宿舍 ${bindings.wanmei.dormName} · 仅查询提醒`}
          bound={bindings.wanmei.bound}
        />
        <PlatformRow
          icon={<Droplets size={20} color="#1D5696" />}
          name="住理生活（洗浴）"
          detail={`账号 ${bindings.zhuli.account} · 余额 ¥${bindings.zhuli.balance.toFixed(2)}`}
          bound={bindings.zhuli.bound}
          last
        />
      </div>

      {/* 数据模式与真实接口配置 */}
      <div className="section-label">数据源与真实接口对接</div>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Database size={18} color="#1D5696" />
            <div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>当前运行模式</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {preferences.dataMode === 'demo'
                  ? '演示数据模式（离线可用）'
                  : '真实接口模式（直连下方配置地址）'}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => {
              const nextMode = preferences.dataMode === 'demo' ? 'live' : 'demo';
              onUpdatePreferences({ ...preferences, dataMode: nextMode });
              onToast(nextMode === 'live' ? '已切换为真实接口模式' : '已切换为演示数据模式');
            }}
          >
            切换为{preferences.dataMode === 'demo' ? '真实' : '演示'}
          </button>
        </div>

        <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          首次连接会打开学校官方统一认证页；登录后自动同步成绩和课表，账号密码由学校页面处理。
        </div>
        <button
          type="button"
          className="primary-btn"
          disabled={academicSyncing}
          onClick={() => onSyncAcademicData()}
          style={{ opacity: academicSyncing ? 0.7 : 1 }}
        >
          <GraduationCap size={18} />
          <span>{academicSyncing ? '正在连接并同步…' : '学校登录并同步成绩、课表'}</span>
        </button>

        <div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>i智慧工院 Base URL</div>
          <input className="input-field" value={izhgxUrl} onChange={(e) => setIzhgxUrl(e.target.value)} />
        </div>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>完美校园电费接口 URL</div>
          <input className="input-field" value={wanmeiUrl} onChange={(e) => setWanmeiUrl(e.target.value)} />
        </div>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>住理生活接口 URL</div>
          <input className="input-field" value={zhuliUrl} onChange={(e) => setZhuliUrl(e.target.value)} />
        </div>
        <button type="button" className="primary-btn" onClick={handleSaveUrls}>
          保存接口配置
        </button>
      </div>

      {/* 安全说明与重置 */}
      <div className="section-label">其他</div>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--text-secondary)' }}>
          <ShieldCheck size={18} color="#2A7B4F" />
          <span>所有账号、密码与 Token 仅保存在本机浏览器/设备本地存储。</span>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
          <button
            type="button"
            className="secondary-btn"
            style={{ flex: 1, justifyContent: 'center', padding: '10px 12px' }}
            onClick={onRestartOnboarding}
          >
            <RotateCcw size={15} />
            <span>重新引导设置</span>
          </button>
          <button
            type="button"
            className="secondary-btn"
            style={{ flex: 1, justifyContent: 'center', padding: '10px 12px', color: '#D94343' }}
            onClick={onResetAllData}
          >
            <Trash2 size={15} />
            <span>重置本地数据</span>
          </button>
        </div>
        <button
          type="button"
          className="secondary-btn"
          style={{ width: '100%', justifyContent: 'center', padding: '11px 12px', color: '#1D5696' }}
          onClick={async () => {
            onToast('正在检查新版本...');
            try {
              const resp = await fetch(`${OTA_VERSION_URL}?t=${Date.now()}`);
              if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
              const info = (await resp.json()) as { version: string; apkUrl: string; notes?: string };
              if (info.version && info.version !== APP_VERSION) {
                onToast(`发现新版本 v${info.version}，正在打开下载...`);
                window.open(info.apkUrl, '_blank');
              } else {
                onToast(`当前已是最新版本 (v${APP_VERSION})`);
              }
            } catch {
              onToast('检查更新失败，请确认网络或前往 GitHub Releases 查看');
            }
          }}
        >
          <Download size={15} />
          <span>检查应用更新（当前 v{APP_VERSION}）</span>
        </button>
      </div>
    </div>
  );
};

interface PlatformRowProps {
  icon: React.ReactNode;
  name: string;
  detail: string;
  bound: boolean;
  last?: boolean;
}

const PlatformRow: React.FC<PlatformRowProps> = ({ icon, name, detail, bound, last }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '14px 0',
      borderBottom: last ? 'none' : '1px solid var(--border-light)',
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      {icon}
      <div>
        <div style={{ fontSize: 15, fontWeight: 700 }}>{name}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{detail}</div>
      </div>
    </div>
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        fontSize: 12,
        fontWeight: 700,
        color: bound ? '#2A7B4F' : 'var(--text-muted)',
      }}
    >
      <CheckCircle2 size={14} />
      <span>{bound ? '已绑定' : '未绑定'}</span>
    </span>
  </div>
);
