import { Home, LayoutGrid, MessageSquare, PlusCircle, User } from 'lucide-react';
import { ScreenId } from '../types/curtaincall';

interface BottomNavProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  activeChatCount?: number;
}

export function BottomNav({ activeScreen, onNavigate, activeChatCount = 0 }: BottomNavProps) {
  const items: Array<{
    id: ScreenId;
    label: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    { id: 'home', label: '홈', icon: Home },
    { id: 'categories', label: '카테고리', icon: LayoutGrid },
    { id: 'register', label: '티켓 등록', icon: PlusCircle },
    { id: 'chat', label: '채팅', icon: MessageSquare, badge: activeChatCount },
    { id: 'mypage', label: '마이페이지', icon: User },
  ];

  return (
    <nav
      aria-label="하단 메인 내비게이션"
      className="shrink-0 bg-white/95 backdrop-blur-md border-t border-[#EAE5FF] px-2 pt-1.5 pb-2 grid grid-cols-5 items-center z-30"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeScreen === item.id;
        const isRegister = item.id === 'register';

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className="relative min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D4AFF]"
            aria-current={isActive ? 'page' : undefined}
          >
            <div className="relative flex items-center justify-center">
              <Icon
                size={21}
                strokeWidth={isActive ? 2.4 : 1.8}
                className={
                  isActive
                    ? 'text-[#6D4AFF]'
                    : isRegister
                      ? 'text-[#A78BFA]'
                      : 'text-[#6E6785]'
                }
              />
              {item.badge && item.badge > 0 ? (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#FF8A9A] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {item.badge}
                </span>
              ) : null}
            </div>
            <span
              className={`text-[10.5px] leading-none whitespace-nowrap ${
                isActive ? 'font-bold text-[#6D4AFF]' : 'font-medium text-[#6E6785]'
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
