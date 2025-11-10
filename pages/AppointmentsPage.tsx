import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/mockApi';
import { Order, Doctor, ScanType } from '../types';
import { formatDateTimeToDDMMYYYYHHMM } from '../utils/dateUtils';
import { SearchIcon } from '../components/icons/IconComponents';

export const AppointmentsPage: React.FC<{ onViewOrderDetails: (orderId: string) => void }> = ({ onViewOrderDetails }) => {
    const { user } = useAuth();
    const [orders, setOrders] = useState<Order[]>([]);
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filter, setFilter] = useState<'upcoming' | 'past'>('upcoming');
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            if (!user) return;
            setIsLoading(true);
            try {
                const [allOrders, doctorsData] = await Promise.all([
                    api.getOrders(user),
                    api.getDoctors(user)
                ]);
                
                const ordersWithAppointments = allOrders.filter(o => !!o.appointmentDate);
                setOrders(ordersWithAppointments);
                setDoctors(doctorsData);

            } catch (error) {
                console.error("Failed to fetch appointments:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [user]);

    const getReferringDoctorName = (order: Order): string => {
        if (order.externalDoctorName) return `${order.externalDoctorName} (External)`;
        return doctors.find(d => d.doctorId === order.doctorId)?.name || 'Unknown';
    };
    
    const displayScanTypes = (scanTypes: ScanType[]) => {
        const shortNames = scanTypes.map(st => st.split('(')[0].trim());
        if(shortNames.length > 3) {
            return `${shortNames.slice(0, 3).join(', ')}...`;
        }
        return shortNames.join(', ');
    };

    const filteredAppointments = useMemo(() => {
        const now = new Date();
        return orders
            .filter(order => {
                const apptDate = new Date(order.appointmentDate!);
                if (filter === 'upcoming') {
                    return apptDate >= now;
                }
                return apptDate < now;
            })
            .filter(order => {
                const query = searchQuery.toLowerCase().trim();
                if (!query) return true;
                return (
                    order.patientName.toLowerCase().includes(query) ||
                    getReferringDoctorName(order).toLowerCase().includes(query)
                );
            })
            .sort((a, b) => {
                const dateA = new Date(a.appointmentDate!).getTime();
                const dateB = new Date(b.appointmentDate!).getTime();
                // For upcoming, sort ascending. For past, sort descending.
                return filter === 'upcoming' ? dateA - dateB : dateB - dateA;
            });
    }, [orders, filter, searchQuery, doctors]);

    if (isLoading) {
        return <div className="p-6 text-center">Loading appointments...</div>;
    }

    return (
        <div className="p-6">
             <div className="flex justify-between items-center mb-4">
                 <div className="flex items-center space-x-2">
                    <button onClick={() => setFilter('upcoming')} className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${filter === 'upcoming' ? 'bg-navy-700 text-white' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`}>Upcoming</button>
                    <button onClick={() => setFilter('past')} className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${filter === 'past' ? 'bg-navy-700 text-white' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`}>Past</button>
                 </div>
                 <div className="relative w-full max-w-sm">
                     <input
                        type="text"
                        placeholder="Search by patient or doctor..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full p-2 pl-10 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-navy-500 focus:border-navy-500"
                    />
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                        <SearchIcon className="w-5 h-5 text-gray-400" />
                    </div>
                </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                     <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Appointment Time</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Scan Type(s)</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Referring Doctor</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {filteredAppointments.length > 0 ? (
                                filteredAppointments.map(order => (
                                    <tr key={order.orderId} className="hover:bg-gray-50 cursor-pointer" onClick={() => onViewOrderDetails(order.orderId)}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{formatDateTimeToDDMMYYYYHHMM(order.appointmentDate)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{order.patientName}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500" title={order.scanType.map(st => st.split('(')[0].trim()).join(', ')}>{displayScanTypes(order.scanType)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getReferringDoctorName(order)}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={4} className="text-center py-10 text-gray-500">
                                        No {filter} appointments found.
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