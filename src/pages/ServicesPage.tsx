import React, { useState } from 'react';
import {
  BatteryWarning,
  Bell,
  ChevronRight,
  Droplets,
  ListChecks,
  Pencil,
  Power,
  QrCode,
  RefreshCw,
  WashingMachine,
  X,
  Zap,
} from 'lucide-react';
import {
  AppPreferences,
  DormElectricity,
  LaundryMachine,
  LaundryOrder,
  PlatformBinding,
  ServiceSubTab,
  WaterDevice,
} from '../types';
import { zhuliAdapter } from '../adapters/zhuliAdapter';
import { formatNow } from '../utils/helpers';

interface ServicesPageProps {
  electricity: DormElectricity[];
  waterDevices: WaterDevice[];
  laundryMachines: LaundryMachine[];
  laundryOrders: LaundryOrder[];
  preferences: AppPreferences;
  bindings: PlatformBinding;
  onRefreshElectricity: () => void;
  onUpdatePreferences: (next: AppPreferences) => void;
  onUpdateWaterDevices: (next: WaterDevice[]) => void;
  onAddWaterDevice: (device: WaterDevice) => void;
  onCreateLaundryOrder: (machine: LaundryMachine, mode: string, price: number) => void;
  onRefreshLaundry: () => void;
  onTestLowPowerNotify: () => void;
  onToast: (msg: string) => void;
}

export const ServicesPage: React.FC<ServicesPageProps> = ({
  electricity,
  waterDevices,
  laundryMachines,
  laundryOrders,
  preferences,
  bindings,
  onRefreshElectricity,
  onUpdatePreferences,
  onUpdateWaterDevices,
  onAddWaterDevice,
  onCreateLaundryOrder,
  onRefreshLaundry,
  onTestLowPowerNotify,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<ServiceSubTab>('electricity');
  const [laundryView, setLaundryView] = useState<'nearby' | 'orders'>('nearby');
  const [selectedWaterId, setSelectedWaterId] = useState(waterDevices[0]?.id ?? 'w1');

  // 弹窗状态
  const [showThresholdModal, setShowThresholdModal] = useState(false);
  const [tempThreshold, setTempThreshold] = useState(preferences.lowPowerThreshold);
  const [tempNotifyEnabled, setTempNotifyEnabled] = useState(preferences.lowPowerNotifyEnabled);

  const [showManualCodeModal, setShowManualCodeModal] = useState<'water' | 'laundry' | null>(null);
  const [manualCodeInput, setManualCodeInput] = useState('');

  const [selectedMachine, setSelectedMachine] = useState<LaundryMachine | null>(null);

  const activeWater = waterDevices.find((w) => w.id === selectedWaterId) ?? waterDevices[0];

  const handleToggleWater = async () => {
    if (!activeWater) return;
    const nextAction = activeWater.status === 'running' ? 'stop' : 'start';
    const res = await zhuliAdapter.toggleDevice(
      bindings.zhuli.baseUrl,
      activeWater.code,
      nextAction,
      'demo'
    );
    if (!res.success) {
      onToast(res.message);
      return;
    }
    const nextDevices = waterDevices.map((d) =>
      d.id === activeWater.id
        ? {
            ...d,
            status: nextAction === 'start' ? ('running' as const) : ('idle' as const),
            startedAt: nextAction === 'start' ? Date.now() : undefined,
          }
        : d
    );
    onUpdateWaterDevices(nextDevices);
    onToast(res.message);
  };

  const handleManualCodeSubmit = () => {
    const code = manualCodeInput.trim();
    if (!code) {
      onToast('请输入设备编号');
      return;
    }
    if (showManualCodeModal === 'water') {
      const newDev: WaterDevice = {
        id: `w-${Date.now()}`,
        name: `自定义设备 · ${code}`,
        code,
        location: '手动绑定设备',
        type: '洗澡水控',
        status: 'idle',
      };
      onAddWaterDevice(newDev);
      setSelectedWaterId(newDev.id);
      onToast(`已绑定设备 ${code}`);
    } else if (showManualCodeModal === 'laundry') {
      const hit = laundryMachines.find((m) => m.code.toLowerCase() === code.toLowerCase());
      if (hit) {
        setSelectedMachine(hit);
      } else {
        setSelectedMachine({
          id: `custom-wash-${Date.now()}`,
          name: `洗衣机 · ${code}`,
          location: '东校区 · 3号公寓洗衣房',
          code,
          status: '空闲',
        });
      }
    }
    setManualCodeInput('');
    setShowManualCodeModal(null);
  };

  return (
    <div className="page-content">
      <h1 className="page-title">校园服务</h1>
      <div
        role="note"
        style={{
          padding: '11px 13px',
          marginBottom: 14,
          borderRadius: 12,
          background: '#FFF7E8',
          color: '#805B10',
          fontSize: 12,
          lineHeight: 1.55,
        }}
      >
        电费、洗浴和洗衣目前为演示功能。余额、电量与设备状态是样例数据，操作不会连接真实平台或设备。
      </div>

      {/* 顶部三段式切换器 */}
      <div className="segmented-control">
        <button
          type="button"
          className={`segmented-item ${subTab === 'water' ? 'active' : ''}`}
          onClick={() => setSubTab('water')}
        >
          <Droplets size={16} color={subTab === 'water' ? '#1D5696' : undefined} />
          <span>洗浴/喝水</span>
        </button>
        <button
          type="button"
          className={`segmented-item ${subTab === 'laundry' ? 'active' : ''}`}
          onClick={() => setSubTab('laundry')}
        >
          <WashingMachine size={16} color={subTab === 'laundry' ? '#1D5696' : undefined} />
          <span>洗衣</span>
        </button>
        <button
          type="button"
          className={`segmented-item ${subTab === 'electricity' ? 'active' : ''}`}
          onClick={() => setSubTab('electricity')}
        >
          <Zap size={16} color={subTab === 'electricity' ? '#D97706' : undefined} />
          <span>电费</span>
        </button>
      </div>

      {/* ================== 1. 洗浴/喝水（住理生活） ================== */}
      {subTab === 'water' && activeWater && (
        <div>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
              <div className="icon-box">
                <Droplets size={26} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    住理生活 · {activeWater.type}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                    余额 ¥{bindings.zhuli.balance.toFixed(2)}
                  </span>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, marginTop: 3 }}>{activeWater.name}</div>
              </div>
            </div>

            <button
              type="button"
              className={`primary-btn ${activeWater.status === 'running' ? 'danger' : ''}`}
              onClick={handleToggleWater}
            >
              <Power size={18} />
              <span>{activeWater.status === 'running' ? '停止用水设备' : '启动用水设备'}</span>
            </button>

            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 12 }}>
              {activeWater.status === 'running'
                ? '设备运行中，请在设备上调节水温；使用完毕后点击上方按钮结算。'
                : '启动后，在设备上选择水温并接水/洗浴。'}
            </div>
          </div>

          <div
            className="card"
            onClick={() => onToast('移动端浏览器可调用摄像头扫码，当前可使用下方「手动输入设备编号」体验')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <QrCode size={22} color="#1D5696" />
              <div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>扫码绑定</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  扫描住理水控或饮水机二维码
                </div>
              </div>
            </div>
            <ChevronRight size={18} color="#98A2B3" />
          </div>

          <div
            className="card"
            onClick={() => setShowManualCodeModal('water')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <Pencil size={20} color="#1D5696" />
              <div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>手动输入设备编号</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  输入设备编号或二维码内容
                </div>
              </div>
            </div>
            <ChevronRight size={18} color="#98A2B3" />
          </div>

          <div className="section-label">更换设备</div>
          <div className="card" style={{ padding: '6px 18px' }}>
            {waterDevices.map((dev, idx) => {
              const checked = dev.id === activeWater.id;
              return (
                <button
                  key={dev.id}
                  type="button"
                  onClick={() => setSelectedWaterId(dev.id)}
                  style={{
                    width: '100%',
                    border: 'none',
                    background: 'transparent',
                    padding: '14px 0',
                    borderBottom: idx === waterDevices.length - 1 ? 'none' : '1px solid var(--border-light)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 999,
                      border: `2px solid ${checked ? '#1D5696' : '#98A2B3'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {checked && (
                      <div style={{ width: 10, height: 10, borderRadius: 999, background: '#1D5696' }} />
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>{dev.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      设备编号 {dev.code}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ================== 2. 洗衣 ================== */}
      {subTab === 'laundry' && (
        <div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              background: '#ffffff',
              borderRadius: 16,
              padding: 4,
              marginBottom: 14,
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <button
              type="button"
              onClick={() => setLaundryView('nearby')}
              style={{
                border: 'none',
                borderRadius: 12,
                padding: '10px 8px',
                background: laundryView === 'nearby' ? '#E6F0FA' : 'transparent',
                color: laundryView === 'nearby' ? '#1D5696' : 'var(--text-secondary)',
                fontWeight: 700,
                fontSize: 14,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                cursor: 'pointer',
              }}
            >
              <WashingMachine size={16} />
              <span>附近设备</span>
            </button>
            <button
              type="button"
              onClick={() => setLaundryView('orders')}
              style={{
                border: 'none',
                borderRadius: 12,
                padding: '10px 8px',
                background: laundryView === 'orders' ? '#E6F0FA' : 'transparent',
                color: laundryView === 'orders' ? '#1D5696' : 'var(--text-secondary)',
                fontWeight: 700,
                fontSize: 14,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                cursor: 'pointer',
              }}
            >
              <ListChecks size={16} />
              <span>历史订单</span>
            </button>
          </div>

          {laundryView === 'nearby' ? (
            <>
              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                  <div className="icon-box">
                    <WashingMachine size={26} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>自助洗衣</div>
                    <div style={{ fontSize: 18, fontWeight: 800, marginTop: 2 }}>
                      东校区 · 3号公寓洗衣房
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => {
                    const free = laundryMachines.find((m) => m.status === '空闲');
                    if (free) {
                      setSelectedMachine(free);
                    } else {
                      onToast('当前暂无空闲洗衣机，请稍后刷新');
                    }
                  }}
                >
                  <QrCode size={18} />
                  <span>扫码使用洗衣机</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowManualCodeModal('laundry')}
                  style={{
                    width: '100%',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-secondary)',
                    fontSize: 13,
                    marginTop: 12,
                    cursor: 'pointer',
                  }}
                >
                  无法扫码？手动输入设备编号
                </button>

                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10, lineHeight: 1.5 }}>
                  扫码后在设备详情里选择洗衣模式并支付；洗衣机由校园洗衣平台控制。
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  margin: '18px 4px 10px',
                }}
              >
                <span style={{ fontSize: 18, fontWeight: 800 }}>最近使用</span>
                <button
                  type="button"
                  onClick={() => {
                    onRefreshLaundry();
                    onToast('已刷新洗衣机实时状态');
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--primary)',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  刷新
                </button>
              </div>

              {laundryMachines.map((m) => (
                <div
                  key={m.id}
                  className="card"
                  onClick={() => {
                    if (m.status === '空闲') {
                      setSelectedMachine(m);
                    } else {
                      onToast(`${m.name} 使用中，预计剩余 ${m.remainingMinutes ?? 15} 分钟`);
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div className="icon-box" style={{ width: 46, height: 46 }}>
                      <WashingMachine size={22} />
                    </div>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>{m.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                        {m.location}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 700,
                      color: m.status === '空闲' ? 'var(--primary)' : 'var(--text-muted)',
                    }}
                  >
                    {m.status}
                  </div>
                </div>
              ))}
            </>
          ) : (
            <div>
              {laundryOrders.map((o) => (
                <div key={o.id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{o.machineName}</div>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: o.status === '运行中' ? 'var(--primary)' : 'var(--success)',
                      }}
                    >
                      {o.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6 }}>
                    {o.mode} · ¥{o.price.toFixed(2)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                    {o.location} · {o.createdAt}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================== 3. 电费（完美校园：仅查询 + 低电量提醒） ================== */}
      {subTab === 'electricity' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <div style={{ fontSize: 22, fontWeight: 800 }}>宿舍剩余电量</div>
            <button
              type="button"
              onClick={() => {
                onRefreshElectricity();
                onToast('已从完美校园刷新最新电量');
              }}
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--primary)',
                padding: 6,
                cursor: 'pointer',
              }}
              aria-label="刷新电量"
            >
              <RefreshCw size={20} />
            </button>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
            更新于 {electricity[0]?.updatedAt ?? formatNow()} · 数据源：完美校园
          </div>

          {electricity.map((dorm) => {
            const isLow = dorm.remainingKwh < preferences.lowPowerThreshold;
            const percent = Math.min(
              100,
              Math.max(6, Math.round((dorm.remainingKwh / Math.max(1, dorm.totalCapacityKwh)) * 100))
            );
            return (
              <div key={dorm.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: 15, fontWeight: 700 }}>{dorm.dormName}</div>
                  {isLow && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 12,
                        fontWeight: 700,
                        color: 'var(--danger)',
                      }}
                    >
                      <BatteryWarning size={15} />
                      <span>低电量</span>
                    </span>
                  )}
                </div>

                <div style={{ margin: '10px 0 12px', display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span
                    style={{
                      fontSize: 36,
                      fontWeight: 800,
                      letterSpacing: '-0.02em',
                      color: isLow ? 'var(--danger)' : 'var(--primary)',
                    }}
                  >
                    {dorm.remainingKwh.toFixed(2)}
                  </span>
                  <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>度</span>
                </div>

                <div style={{ height: 6, background: '#E9EDF3', borderRadius: 99, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${isLow ? Math.min(60, percent * 2) : 100}%`,
                      height: '100%',
                      background: isLow ? 'var(--danger)' : 'var(--primary)',
                      borderRadius: 99,
                    }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: 12,
                    fontSize: 13,
                  }}
                >
                  <span style={{ color: 'var(--text-muted)' }}>已用 {dorm.usedKwh.toFixed(2)} 度</span>
                  <span
                    style={{
                      fontWeight: 600,
                      color: dorm.powerNormal ? 'var(--primary)' : 'var(--text-muted)',
                    }}
                  >
                    {dorm.powerNormal ? '供电正常' : '当前未供电'}
                  </span>
                </div>
              </div>
            );
          })}

          {/* 低电量提醒卡片 */}
          <div
            className="card"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Bell size={20} color="#1D5696" />
              <div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>低电量提醒</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  {preferences.lowPowerNotifyEnabled
                    ? `阈值 ${preferences.lowPowerThreshold} 度 · 每天最多一次`
                    : '已关闭提醒'}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                setTempThreshold(preferences.lowPowerThreshold);
                setTempNotifyEnabled(preferences.lowPowerNotifyEnabled);
                setShowThresholdModal(true);
              }}
            >
              设置
            </button>
          </div>

          <div style={{ fontSize: 12, color: 'var(--text-muted)', margin: '12px 4px 0', lineHeight: 1.5 }}>
            每天最多发送一次低电量提醒，可在系统设置中关闭通知。本应用仅提供电量查询与预警，如需缴费请前往完美校园。
          </div>
        </div>
      )}

      {/* 低电量提醒设置弹窗 */}
      {showThresholdModal && (
        <div className="modal-backdrop" onClick={() => setShowThresholdModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>低电量提醒设置</h3>
              <button
                type="button"
                onClick={() => setShowThresholdModal(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <span style={{ fontWeight: 600 }}>启用低电量提醒</span>
              <input
                type="checkbox"
                checked={tempNotifyEnabled}
                onChange={(e) => setTempNotifyEnabled(e.target.checked)}
                style={{ width: 20, height: 20, accentColor: '#1D5696' }}
              />
            </div>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 14, marginBottom: 8 }}>
                预警阈值：<strong>{tempThreshold} 度</strong>
              </div>
              <input
                type="range"
                min={5}
                max={30}
                value={tempThreshold}
                onChange={(e) => setTempThreshold(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#1D5696' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className="primary-btn"
                onClick={() => {
                  onUpdatePreferences({
                    ...preferences,
                    lowPowerThreshold: tempThreshold,
                    lowPowerNotifyEnabled: tempNotifyEnabled,
                  });
                  setShowThresholdModal(false);
                  onToast('已保存低电量提醒设置');
                }}
              >
                保存设置
              </button>
              <button
                type="button"
                className="secondary-btn"
                style={{ justifyContent: 'center', padding: '12px 16px' }}
                onClick={() => {
                  onTestLowPowerNotify();
                  setShowThresholdModal(false);
                }}
              >
                发送一次测试提醒
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 手动输入设备编号弹窗 */}
      {showManualCodeModal && (
        <div className="modal-backdrop" onClick={() => setShowManualCodeModal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                {showManualCodeModal === 'water' ? '手动绑定用水设备' : '手动输入洗衣机编号'}
              </h3>
              <button
                type="button"
                onClick={() => setShowManualCodeModal(null)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            <input
              className="input-field"
              placeholder={showManualCodeModal === 'water' ? '如：ZHULI-BATH-306' : '如：WASH-3-01'}
              value={manualCodeInput}
              onChange={(e) => setManualCodeInput(e.target.value)}
            />
            <button
              type="button"
              className="primary-btn"
              style={{ marginTop: 14 }}
              onClick={handleManualCodeSubmit}
            >
              确认
            </button>
          </div>
        </div>
      )}

      {/* 洗衣机模式选择弹窗 */}
      {selectedMachine && (
        <div className="modal-backdrop" onClick={() => setSelectedMachine(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{selectedMachine.name}</h3>
              <button
                type="button"
                onClick={() => setSelectedMachine(null)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
              {selectedMachine.location} · 编号 {selectedMachine.code}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { mode: '快洗（20分钟）', price: 3.0 },
                { mode: '标准洗（35分钟）', price: 4.0 },
                { mode: '大物洗（45分钟）', price: 5.0 },
              ].map((opt) => (
                <button
                  key={opt.mode}
                  type="button"
                  className="secondary-btn"
                  style={{
                    justifyContent: 'space-between',
                    padding: '14px 16px',
                    borderRadius: 14,
                    fontSize: 15,
                  }}
                  onClick={() => {
                    onCreateLaundryOrder(selectedMachine, opt.mode, opt.price);
                    setSelectedMachine(null);
                    setLaundryView('orders');
                    onToast(`已预约 ${selectedMachine.name} · ${opt.mode}`);
                  }}
                >
                  <span>{opt.mode}</span>
                  <strong style={{ color: 'var(--primary)' }}>¥{opt.price.toFixed(2)}</strong>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};