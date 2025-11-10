import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/mockApi';
import { Order, Doctor, OrderStatus, OrderPriority, Role, ScanType } from '../types';
import { formatDateToDDMMYYYY, formatDateTimeToDDMMYYYYHHMM } from '../utils/dateUtils';
import { SearchIcon } from '../components/icons/IconComponents';

const getStatusColor = (status: OrderStatus) => {
    switch (status) {
        case OrderStatus.COMPLETED: return 'bg-green-100 text-green-800';
        case OrderStatus.PROCESSING: return 'bg-blue-100 text-blue-800';
        case OrderStatus.INCOMPLETE: return 'bg-yellow-100 text-yellow-800';
        default: return 'bg-gray-100 text-gray-800';
    }
};

const getPriorityColor = (priority: OrderPriority) => {
    switch (priority) {
        case OrderPriority.HIGH: return 'text-red-600 font-semibold';
        case OrderPriority.MEDIUM: return 'text-yellow-600 font-semibold';
        case OrderPriority.LOW: return 'text-green-600 font-semibold';
        default: return 'text-gray-600';
    }
};

const OrderRow: React.FC<{ 
    order: Order, 
    doctorName: string, 
    onViewDetails: (orderId: string) => void,
}> = ({ order, doctorName, onViewDetails }) => {

    const displayScanTypes = (scanTypes: ScanType[]) => {
        const shortNames = scanTypes.map(st => st.split('(')[0].trim());
        return shortNames.join(', ');
    }

    return (
        <tr className="hover:bg-gray-50 cursor-pointer" onClick={() => onViewDetails(order.orderId)}>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDateToDDMMYYYY(order.dateCreated)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.patientName}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500" title={displayScanTypes(order.scanType)}>{displayScanTypes(order.scanType)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{doctorName}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDateTimeToDDMMYYYYHHMM(order.appointmentDate)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm">
                <span className={getPriorityColor(order.priority)}>{order.priority}</span>
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm">
                 <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(order.status)}`}>
                    {order.status}
                </span>
            </td>
        </tr>
    );
};

export const DashboardPage: React.FC<{ onViewOrderDetails: (orderId: string) => void }> = ({ onViewOrderDetails }) => {
    const { user } = useAuth();
    const [orders, setOrders] = useState<Order[]>([]);
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showAllOrders, setShowAllOrders] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            if (!user) return;
            setIsLoading(true);
            try {
                const [ordersData, doctorsData] = await Promise.all([
                    api.getOrders(user),
                    api.getDoctors(user)
                ]);
                setOrders(ordersData);
                setDoctors(doctorsData);
            } catch (error) {
                console.error("Failed to fetch data:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [user]);

    const getReferringDoctorName = (order: Order): string => {
        if (order.externalDoctorName) {
            return `${order.externalDoctorName} (External)`;
        }
        if (order.doctorId) {
            return doctors.find(d => d.doctorId === order.doctorId)?.name || 'Unknown Doctor';
        }
        return 'N/A';
    };
    
    const filteredOrders = useMemo(() => {
        return orders
            .filter(order => {
                if (showAllOrders) {
                    return true;
                }
                return order.status === OrderStatus.INCOMPLETE || order.status === OrderStatus.PROCESSING;
            })
            .filter(order => {
                const query = searchQuery.toLowerCase().trim();
                if (!query) return true;
                return (
                    order.patientName.toLowerCase().includes(query) ||
                    order.patientId.includes(query) ||
                    (order.phone && order.phone.includes(query)) ||
                    getReferringDoctorName(order).toLowerCase().includes(query)
                );
            });
    }, [orders, showAllOrders, searchQuery, doctors]);

    if (isLoading) {
        return <div className="p-6 text-center">Loading orders...</div>;
    }

    return (
        <div className="p-6">
             <div className="flex justify-between items-center mb-4">
                <div className="flex items-center w-full max-w-lg">
                     <input
                        type="text"
                        placeholder="Search by patient name, ID, phone, or doctor..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full p-3 border border-r-0 border-gray-300 rounded-l-lg shadow-sm focus:ring-2 focus:ring-navy-500 focus:border-navy-500"
                    />
                    <button
                        type="button"
                        className="bg-navy-700 text-white p-3 rounded-r-lg hover:bg-navy-800 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-navy-500"
                        aria-label="Search"
                    >
                        <SearchIcon className="w-5 h-5" />
                    </button>
                </div>
                <button
                    onClick={() => setShowAllOrders(!showAllOrders)}
                    className="bg-navy-100 text-navy-700 font-semibold py-2 px-4 rounded-md hover:bg-navy-200 transition-colors"
                >
                    {showAllOrders ? 'Show Active Orders Only' : 'View Full Order History'}
                </button>
            </div>
            
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                     <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date Created</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Scan Type(s)</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Doctor</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Appointment</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {filteredOrders.length > 0 ? (
                                filteredOrders.map(order => (
                                    <OrderRow
                                        key={order.orderId}
                                        order={order}
                                        doctorName={getReferringDoctorName(order)}
                                        onViewDetails={onViewOrderDetails}
                                    />
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={7} className="text-center py-10 text-gray-500">
                                        No {showAllOrders ? '' : 'active'} orders found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};