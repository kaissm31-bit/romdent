import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { Page } from '../types';

interface HeaderProps {
    page: Page;
}

const getPageTitle = (page: Page) => {
    switch (page) {
        case 'dashboard': return 'Orders Dashboard';
        case 'new_order': return 'Create New Order';
        case 'doctors': return 'Manage Doctors';
        case 'analytics': return 'Performance Analytics';
        case 'rewards': return 'Doctor Reward System';
        case 'settings': return 'System Settings';
        case 'order_details': return 'Order Details';
        case 'patient_history': return 'Patient Order History';
        case 'appointments': return 'Appointments Schedule';
        default: return 'Dashboard';
    }
}

export const Header: React.FC<HeaderProps> = ({ page }) => {
  const { user } = useAuth();

  return (
    <header className="bg-white shadow-sm p-4 flex justify-between items-center">
      <h1 className="text-2xl font-bold text-navy-800">{getPageTitle(page)}</h1>
      {user && (
        <div className="flex items-center">
          <div className="text-right">
            <p className="font-semibold text-navy-900">{user.name}</p>
            <p className="text-sm text-gray-500 capitalize">{user.role}</p>
          </div>
        </div>
      )}
    </header>
  );
};