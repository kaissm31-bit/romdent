import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { Page, Role } from '../types';
import { DashboardIcon, AddIcon, DoctorIcon, AnalyticsIcon, RewardIcon, SettingsIcon, LogoutIcon, CalendarIcon } from './icons/IconComponents';

interface SidebarProps {
  currentPage: Page;
  setPage: (page: Page) => void;
}

const NavItem: React.FC<{
  icon: React.ReactElement<React.SVGProps<SVGSVGElement>>;
  label: string;
  isActive: boolean;
  onClick: () => void;
}> = ({ icon, label, isActive, onClick }) => (
  <li
    onClick={onClick}
    className={`flex items-center p-3 my-1 rounded-lg cursor-pointer transition-colors ${
      isActive
        ? 'bg-navy-700 text-white'
        : 'text-navy-100 hover:bg-navy-600 hover:text-white'
    }`}
  >
    {React.cloneElement(icon, { className: 'w-6 h-6 mr-3' })}
    <span className="font-medium">{label}</span>
  </li>
);

export const Sidebar: React.FC<SidebarProps> = ({ currentPage, setPage }) => {
  const { user, logout } = useAuth();

  if (!user) return null;

  const isAdmin = user.role === Role.ADMIN;
  const isSecretary = user.role === Role.SECRETARY;

  return (
    <aside className="w-64 bg-navy-800 text-white flex flex-col h-screen p-4">
      <div className="text-2xl font-bold text-center py-4 border-b border-navy-600">
        Romdent
      </div>
      <nav className="flex-grow mt-6">
        <ul>
          <NavItem icon={<DashboardIcon />} label="Orders Dashboard" isActive={currentPage === 'dashboard'} onClick={() => setPage('dashboard')} />
          <NavItem icon={<AddIcon />} label="New Order" isActive={currentPage === 'new_order'} onClick={() => setPage('new_order')} />
          {(isAdmin || isSecretary) && (
            <>
              <NavItem icon={<DoctorIcon />} label="Doctors" isActive={currentPage === 'doctors'} onClick={() => setPage('doctors')} />
              <NavItem icon={<CalendarIcon />} label="Appointments" isActive={currentPage === 'appointments'} onClick={() => setPage('appointments')} />
            </>
          )}
          {isAdmin && (
            <>
              <NavItem icon={<AnalyticsIcon />} label="Analytics" isActive={currentPage === 'analytics'} onClick={() => setPage('analytics')} />
              <NavItem icon={<RewardIcon />} label="Reward System" isActive={currentPage === 'rewards'} onClick={() => setPage('rewards')} />
              <NavItem icon={<SettingsIcon />} label="Settings" isActive={currentPage === 'settings'} onClick={() => setPage('settings')} />
            </>
          )}
        </ul>
      </nav>
      <div className="mt-auto">
         <div 
          onClick={logout}
          className="flex items-center p-3 my-1 rounded-lg cursor-pointer transition-colors text-navy-100 hover:bg-red-500 hover:text-white">
          <LogoutIcon className="w-6 h-6 mr-3" />
          <span className="font-medium">Logout</span>
        </div>
      </div>
    </aside>
  );
};