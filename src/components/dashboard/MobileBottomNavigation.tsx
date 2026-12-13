import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Menu, type LucideIcon } from 'lucide-react';
import { DASHBOARD_NAVIGATION, isNavItemActive, isMoreRouteActive } from '../../config/dashboardNavigation';

interface MobileBottomNavigationProps {
  isMoreOpen: boolean;
  onToggleMore: () => void;
}

export default function MobileBottomNavigation({ isMoreOpen, onToggleMore }: MobileBottomNavigationProps) {
  const location = useLocation();
  const primaryItems = DASHBOARD_NAVIGATION.filter(item => item.mobilePlacement === 'primary');
  const isMoreActive = isMoreRouteActive(location.pathname);

  return (
    <nav 
      className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#070707]/95 backdrop-blur-xl border-t border-white/[0.07] px-2 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]"
      aria-label="Primary dashboard navigation"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {primaryItems.map(item => {
          const isActive = isNavItemActive(location.pathname, item);
          const visibleLabel = item.shortLabel || item.label;

          return (
            <NavLink
              key={item.id}
              to={item.href}
              end={item.exact}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className="flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-1 transition-all group"
            >
              <item.icon 
                size={20} 
                className={`transition-colors ${isActive ? 'text-[#d5f602]' : 'text-white/42 group-hover:text-white/70'}`} 
              />
              <span 
                className={`text-[10px] font-medium tracking-tight mt-1 transition-colors ${
                  isActive ? 'text-white font-semibold' : 'text-white/42 group-hover:text-white/70'
                }`}
              >
                {visibleLabel}
              </span>
            </NavLink>
          );
        })}

        {/* More Button */}
        <button
          onClick={onToggleMore}
          aria-label="More navigation"
          aria-expanded={isMoreOpen}
          aria-controls="mobile-more-navigation"
          className="flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-1 transition-all group cursor-pointer"
        >
          <Menu 
            size={20} 
            className={`transition-colors ${isMoreActive || isMoreOpen ? 'text-[#d5f602]' : 'text-white/42 group-hover:text-white/70'}`} 
          />
          <span 
            className={`text-[10px] font-medium tracking-tight mt-1 transition-colors ${
              isMoreActive || isMoreOpen ? 'text-white font-semibold' : 'text-white/42 group-hover:text-white/70'
            }`}
          >
            More
          </span>
        </button>
      </div>
    </nav>
  );
}
