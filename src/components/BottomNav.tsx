import React from 'react';
import { Calendar, GraduationCap, LayoutGrid, LucideIcon, User } from 'lucide-react';
import { TabKey } from '../types';

interface BottomNavProps {
  activeTab: TabKey;
  onChange: (tab: TabKey) => void;
}

const ITEMS: { key: TabKey; label: string; Icon: LucideIcon }[] = [
  { key: 'schedule', label: '课程', Icon: Calendar },
  { key: 'services', label: '服务', Icon: LayoutGrid },
  { key: 'study', label: '学习', Icon: GraduationCap },
  { key: 'profile', label: '我的', Icon: User },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChange }) => {
  return (
    <div className="bottom-nav-wrap">
      <nav className="bottom-nav" aria-label="主导航">
        {ITEMS.map(({ key, label, Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => onChange(key)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
