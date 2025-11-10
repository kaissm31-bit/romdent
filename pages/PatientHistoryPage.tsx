import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/mockApi';
import { Order, OrderStatus, ScanType } from '../types';
import { formatDateToDDMMYYYY } from '../utils/dateUtils';

const getStatusColor = (status: OrderStatus) => {
    switch (status) {
        case OrderStatus.COMPLETED: return 'bg-green-100 text-green-800';
        case OrderStatus.PROCESSING: return 'bg-blue-100 text-blue-800';
        case OrderStatus.INCOMPLETE: return 'bg-yellow-100 text-yellow-800';
        default: return 'bg-gray-100 text-gray-800';
    }
};

export const PatientHistoryPage: React.FC<{
    patientId: string;
    patientName: string;
    onBack: () => void;
    onViewOrderDetails: (orderId: string) => void;
}> = ({ patientId, patientName, onBack, onViewOrderDetails }) => {
    const { user } = useAuth();
    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchHistory = async () => {
            if (!user || !patientId) return;
            setIsLoading(true);
            setError('');
            try {
                const patientOrders = await api.getOrdersByPatientId(user, patientId);
                setOrders(patientOrders.sort((a, b) => new Date(b.dateCreated).getTime() - new Date(a.dateCreated).getTime()));
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to fetch patient history.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchHistory();
    }, [user, patientId]);

    const displayScanTypes = (scanTypes: ScanType[]) => {
        const shortNames = scanTypes.map(st => st.split('(')[0].trim());
        if (shortNames.join(', ').length > 50) {
            return shortNames.slice(0, 2).join(', ') + '...';
        }
        return shortNames.join(', ');
    };

    if (isLoading) return <div className="p-8 text-center">Loading patient history...</div>;
    if (error) return <div className="p-8 text-center text-red-500">{error} <button onClick={onBack} className="text-blue-600 underline">Go Back</button></div>;

    return (
        <div className="p-6">
            <div className="max-w-7xl mx-auto">
                <button onClick={onBack} className="text-sm text-navy-600 hover:underline mb-2">&larr; Back to Order Details</button>
                <h1 className="text-3xl font-bold text-navy-800">Order History for {patientName}</h1>
                <p className="text-gray-500">Patient ID: {patientId}</p>

                <div className="mt-6 bg-white rounded-lg shadow-md overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order ID</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date Created</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Scan Type(s)</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {orders.length > 0 ? (
                                    orders.map(order => (
                                        <tr key={order.orderId} onClick={() => onViewOrderDetails(order.orderId)} className="hover:bg-gray-50 cursor-pointer">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.orderId.split('_')[1]}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDateToDDMMYYYY(order.dateCreated)}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500" title={order.scanType.map(st => st.split('(')[0].trim()).join(', ')}>
                                                {displayScanTypes(order.scanType)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(order.status)}`}>
                                                    {order.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={4} className="text-center py-10 text-gray-500">
                                            No past orders found for this patient.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};