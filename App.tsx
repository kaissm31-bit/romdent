import React, { useState, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import { LoginPage } from './pages/LoginPage';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardPage } from './pages/DashboardPage';
import { NewOrderPage } from './pages/NewOrderPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { RewardsPage } from './pages/RewardsPage';
import { DoctorsPage } from './pages/DoctorsPage';
import { SettingsPage } from './pages/SettingsPage';
import { OrderDetailsPage } from './pages/OrderDetailsPage';
import { PatientHistoryPage } from './pages/PatientHistoryPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { Page, Role } from './types';

const AppContent: React.FC = () => {
    const { user } = useAuth();
    const [currentPage, setCurrentPage] = useState<Page>('dashboard');
    const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
    const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
    const [selectedPatientName, setSelectedPatientName] = useState<string | null>(null);

    useEffect(() => {
        if (!user) return;
        
        // Prevent non-admins from accessing admin pages if they were on one before logging out/in
        const onAdminPage = currentPage === 'analytics' || currentPage === 'rewards' || currentPage === 'settings';
        if (user.role !== Role.ADMIN && onAdminPage) {
            setCurrentPage('dashboard');
        }
        
        // Prevent doctors from accessing secretary/admin pages
        const onStaffPage = currentPage === 'doctors' || currentPage === 'appointments';
        if (user.role === Role.DOCTOR && onStaffPage) {
            setCurrentPage('dashboard');
        }
    }, [user, currentPage]);

    const handleViewOrderDetails = (orderId: string) => {
        setSelectedOrderId(orderId);
        setCurrentPage('order_details');
    };

    const handleBackToDashboard = () => {
        setSelectedOrderId(null);
        setSelectedPatientId(null);
        setSelectedPatientName(null);
        setCurrentPage('dashboard');
    };

    const handleViewPatientHistory = (patientId: string, patientName: string) => {
        setSelectedPatientId(patientId);
        setSelectedPatientName(patientName);
        setCurrentPage('patient_history');
    };

    const handleBackToOrderDetails = () => {
        setSelectedPatientId(null);
        setSelectedPatientName(null);
        // selectedOrderId is still in state, so this will render the correct order details page
        setCurrentPage('order_details');
    };


    if (!user) {
        return <LoginPage />;
    }

    const renderPage = () => {
        switch (currentPage) {
            case 'patient_history':
                return (selectedPatientId && selectedPatientName) ? (
                    <PatientHistoryPage 
                        patientId={selectedPatientId} 
                        patientName={selectedPatientName}
                        onBack={handleBackToOrderDetails} 
                        onViewOrderDetails={handleViewOrderDetails} 
                    />
                ) : <DashboardPage onViewOrderDetails={handleViewOrderDetails} />;

            case 'order_details':
                return selectedOrderId ? (
                    <OrderDetailsPage 
                        orderId={selectedOrderId} 
                        onBack={handleBackToDashboard} 
                        onViewPatientHistory={handleViewPatientHistory}
                    />
                ) : <DashboardPage onViewOrderDetails={handleViewOrderDetails} />;
            
            case 'dashboard':
                return <DashboardPage onViewOrderDetails={handleViewOrderDetails} />;
            case 'new_order':
                return <NewOrderPage setPage={setCurrentPage} />;
            case 'doctors':
                return (user.role === Role.ADMIN || user.role === Role.SECRETARY) ? <DoctorsPage /> : <DashboardPage onViewOrderDetails={handleViewOrderDetails} />;
            case 'appointments':
                return (user.role === Role.ADMIN || user.role === Role.SECRETARY) ? <AppointmentsPage onViewOrderDetails={handleViewOrderDetails} /> : <DashboardPage onViewOrderDetails={handleViewOrderDetails} />;
            case 'analytics':
                 return user.role === Role.ADMIN ? <AnalyticsPage /> : <DashboardPage onViewOrderDetails={handleViewOrderDetails} />;
            case 'rewards':
                 return user.role === Role.ADMIN ? <RewardsPage /> : <DashboardPage onViewOrderDetails={handleViewOrderDetails} />;
            case 'settings':
                return user.role === Role.ADMIN ? <SettingsPage /> : <DashboardPage onViewOrderDetails={handleViewOrderDetails} />;
            default:
                return <DashboardPage onViewOrderDetails={handleViewOrderDetails} />;
        }
    }

    return (
        <div className="flex h-screen bg-navy-50">
            <Sidebar currentPage={currentPage} setPage={setCurrentPage} />
            <main className="flex-1 flex flex-col overflow-hidden">
                <Header page={currentPage}/>
                <div className="flex-1 overflow-y-auto">
                    {renderPage()}
                </div>
            </main>
        </div>
    );
};

const App = () => {
    return (
        <AuthProvider>
            <AppContent />
        </AuthProvider>
    );
};

export default App;