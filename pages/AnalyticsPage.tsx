import React, { useState, useEffect } from 'react';
import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, BarChart } from 'recharts';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/mockApi';
import { Doctor } from '../types';

// --- TYPE DEFINITIONS ---
interface KPIData {
    totalRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
    averageTurnaroundTimeHours: number;
    totalCashRevenue: number;
    totalCreditRevenue: number;
}
interface AnalyticsData {
    kpis: KPIData;
    revenueOverTime: { date: string; revenue: number }[];
    revenueByDoctor: { name: string; revenue: number }[];
    scansByType: { name: string; count: number }[];
    doctorPerformance: {
        doctorName: string;
        totalRevenue: number;
        totalScans: number;
        averageOrderValue: number;
    }[];
    revenueBreakdown: { name: string; value: number }[];
}

// --- CONSTANTS & HELPERS ---
const COLORS_SCAN_TYPE = ['#263d60', '#3a5a8a', '#668bb2', '#8da8c5', '#b3c5d9', '#d9e2ec'];
const COLORS_REVENUE = ['#3a5a8a', '#8da8c5'];

const formatCurrency = (value: number) => new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS', maximumFractionDigits: 0 }).format(value);
const formatDateForApi = (date: Date): string => date.toISOString().split('T')[0];

// --- SUB-COMPONENTS ---
const KPICard: React.FC<{ title: string; value: string; }> = ({ title, value }) => (
    <div className="bg-white p-6 rounded-lg shadow-md text-center transition-transform hover:scale-105">
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">{title}</h3>
        <p className="mt-1 text-3xl font-semibold text-navy-800">{value}</p>
    </div>
);

const DateFilter: React.FC<{
    onDateChange: (start: Date, end: Date) => void;
    initialStartDate: Date;
    initialEndDate: Date;
}> = ({ onDateChange, initialStartDate, initialEndDate }) => {
    const [activePreset, setActivePreset] = useState<'7d' | '30d' | 'month' | 'custom'>('30d');
    
    // Helper to format date for input[type=date] which expects YYYY-MM-DD
    const formatDateForInput = (date: Date): string => date.toISOString().split('T')[0];
    
    // Local state for the custom date inputs, initialized from props
    const [customStart, setCustomStart] = useState(formatDateForInput(initialStartDate));
    const [customEnd, setCustomEnd] = useState(formatDateForInput(initialEndDate));

    // Sync local state if parent state changes
    useEffect(() => {
        setCustomStart(formatDateForInput(initialStartDate));
        setCustomEnd(formatDateForInput(initialEndDate));
    }, [initialStartDate, initialEndDate]);

    const handlePreset = (preset: '7d' | '30d' | 'month') => {
        setActivePreset(preset);
        const end = new Date();
        let start = new Date();
        if (preset === '7d') {
            start.setDate(end.getDate() - 7);
        } else if (preset === '30d') {
            start.setDate(end.getDate() - 30);
        } else if (preset === 'month') {
            start = new Date(end.getFullYear(), end.getMonth(), 1);
        }
        onDateChange(start, end);
    };
    
    const handleApplyCustomRange = (e: React.FormEvent) => {
        e.preventDefault();
        if (customStart && customEnd) {
            // Using T00:00:00 ensures the date is parsed in the local timezone at midnight
            const startDate = new Date(customStart + 'T00:00:00');
            const endDate = new Date(customEnd + 'T00:00:00');

            if (startDate > endDate) {
                alert("Start date cannot be after end date.");
                return;
            }

            setActivePreset('custom');
            onDateChange(startDate, endDate);
        }
    }

    const presetButtonClass = (preset: string) => 
        `px-3 py-2 text-sm font-medium rounded-md transition-colors ${
            activePreset === preset ? 'bg-navy-700 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
        }`;

    return (
        <div className="bg-white p-4 rounded-lg shadow-md flex items-center justify-between flex-wrap gap-4 h-full">
            <div className="flex items-center space-x-2 flex-wrap gap-2">
                <button type="button" onClick={() => handlePreset('7d')} className={presetButtonClass('7d')}>Last 7 Days</button>
                <button type="button" onClick={() => handlePreset('30d')} className={presetButtonClass('30d')}>Last 30 Days</button>
                <button type="button" onClick={() => handlePreset('month')} className={presetButtonClass('month')}>This Month</button>
            </div>
            <form onSubmit={handleApplyCustomRange} className="flex items-center space-x-2 flex-wrap gap-2">
                 <input type="date" value={customStart} onChange={(e) => { setCustomStart(e.target.value); setActivePreset('custom'); }} className="p-2 border border-gray-300 rounded-md text-sm shadow-sm focus:ring-navy-500 focus:border-navy-500"/>
                 <span className="text-gray-500">to</span>
                 <input type="date" value={customEnd} onChange={(e) => { setCustomEnd(e.target.value); setActivePreset('custom'); }} className="p-2 border border-gray-300 rounded-md text-sm shadow-sm focus:ring-navy-500 focus:border-navy-500"/>
                 <button type="submit" className={presetButtonClass('custom')}>Apply</button>
            </form>
        </div>
    );
};


// --- MAIN COMPONENT ---
export const AnalyticsPage: React.FC = () => {
    const { user } = useAuth();
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedDoctorId, setSelectedDoctorId] = useState<string>('all');
    
    // Default to last 30 days
    const today = new Date();
    const thirtyDaysAgo = new Date(new Date().setDate(today.getDate() - 30));
    const [startDate, setStartDate] = useState<Date>(thirtyDaysAgo);
    const [endDate, setEndDate] = useState<Date>(today);

    useEffect(() => {
        const fetchData = async () => {
            if (!user) return;
            setIsLoading(true);
            try {
                const [analyticsData, doctorsData] = await Promise.all([
                    api.getAnalyticsData(
                        user,
                        formatDateForApi(startDate),
                        formatDateForApi(endDate),
                        selectedDoctorId === 'all' ? undefined : selectedDoctorId
                    ),
                    api.getDoctors(user)
                ]);
                setData(analyticsData);
                setDoctors(doctorsData.sort((a,b) => a.name.localeCompare(b.name)));
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load analytics data.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [user, startDate, endDate, selectedDoctorId]);

    if (isLoading) {
        return <div className="text-center p-10">Loading analytics...</div>;
    }

    if (error) {
        return <div className="text-center p-10 text-red-500">{error}</div>;
    }
    
    if (!data) {
        return <div className="text-center p-10">No data available for the selected period.</div>;
    }

    return (
        <div className="p-6 space-y-8">
            <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1">
                    <DateFilter 
                        onDateChange={(start, end) => { setStartDate(start); setEndDate(end); }} 
                        initialStartDate={startDate}
                        initialEndDate={endDate}
                    />
                </div>
                <div className="bg-white p-4 rounded-lg shadow-md flex items-center justify-start md:justify-end">
                    <label htmlFor="doctor-select" className="text-sm font-medium text-gray-700 mr-2 shrink-0">Filter by Doctor:</label>
                    <select
                        id="doctor-select"
                        value={selectedDoctorId}
                        onChange={(e) => setSelectedDoctorId(e.target.value)}
                        className="block w-full md:w-auto max-w-xs p-2 text-sm border border-gray-300 rounded-md shadow-sm focus:ring-navy-500 focus:border-navy-500"
                    >
                        <option value="all">All Doctors</option>
                        {doctors.map(doctor => (
                            <option key={doctor.doctorId} value={doctor.doctorId}>
                                {doctor.name}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <KPICard title="Total Revenue" value={formatCurrency(data.kpis.totalRevenue)} />
                <KPICard title="Cash Revenue" value={formatCurrency(data.kpis.totalCashRevenue)} />
                <KPICard title="Credit Card Revenue" value={formatCurrency(data.kpis.totalCreditRevenue)} />
                <KPICard title="Total Orders" value={data.kpis.totalOrders.toLocaleString()} />
                <KPICard title="Avg. Order Value" value={formatCurrency(data.kpis.averageOrderValue)} />
                <KPICard title="Avg. Turnaround" value={`${data.kpis.averageTurnaroundTimeHours} hrs`} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h3 className="text-lg font-semibold text-navy-800 mb-4">Revenue Breakdown</h3>
                     <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            {/* FIX: The label function was trying to find the value from the array using an undefined `name` variable.
                                The correct `value` is passed directly to the label function by recharts.
                                Updated the function to destructure `value` and use it. */}
                             <Pie data={data.revenueBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} labelLine={false} label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, payload }) => {
                                if (percent === 0) return null;
                                const radius = innerRadius + (outerRadius - innerRadius) * 1.3;
                                const x = cx + radius * Math.cos(-midAngle * Math.PI / 180);
                                const y = cy + radius * Math.sin(-midAngle * Math.PI / 180);
                                return <text x={x} y={y} fill="#4a5568" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central">{`${(percent * 100).toFixed(0)}% (${formatCurrency(payload.value)})`}</text>;
                            }}>
                                {data.revenueBreakdown.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS_REVENUE[index % COLORS_REVENUE.length]} />)}
                            </Pie>
                            <Tooltip formatter={(value: number) => formatCurrency(value)}/>
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h3 className="text-lg font-semibold text-navy-800 mb-4">Scan Type Distribution</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie data={data.scansByType} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={100} labelLine={false} label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                                if (percent < 0.05) return null;
                                const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                                const x = cx + radius * Math.cos(-midAngle * Math.PI / 180);
                                const y = cy + radius * Math.sin(-midAngle * Math.PI / 180);
                                return <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central">{`${(percent * 100).toFixed(0)}%`}</text>;
                            }}>
                                {data.scansByType.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS_SCAN_TYPE[index % COLORS_SCAN_TYPE.length]} />)}
                            </Pie>
                            <Tooltip formatter={(value: number, name: string) => [`${value} scans`, name]}/>
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-lg font-semibold text-navy-800 mb-4">Daily Revenue Trend</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <ComposedChart data={data.revenueOverTime}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" tick={{fontSize: 12}} tickFormatter={(tick) => new Date(tick).toLocaleDateString('en-GB', {day: '2-digit', month: 'short'})} />
                        <YAxis tickFormatter={(value) => `₪${value/1000}k`} />
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                        <Legend />
                        <Bar dataKey="revenue" fill="#668bb2" name="Daily Revenue" />
                        <Line type="monotone" dataKey="revenue" stroke="#263d60" strokeWidth={2} name="Trend" dot={false} />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-lg font-semibold text-navy-800 mb-4">Revenue by Doctor</h3>
                <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={data.revenueByDoctor.slice(0, 15)} layout="vertical" margin={{ top: 5, right: 30, left: 100, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" tickFormatter={(value) => `₪${value/1000}k`} />
                        <YAxis type="category" dataKey="name" width={150} tick={{fontSize: 12}} />
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                        <Legend />
                        <Bar dataKey="revenue" fill="#3a5a8a" name="Total Revenue" />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            <div className="bg-white rounded-lg shadow-md">
                <h3 className="text-lg font-semibold text-navy-800 mb-4 p-6 border-b">Doctor Performance Breakdown</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Doctor</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total Revenue</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total Orders</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Avg. Order Value</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {data.doctorPerformance.map(doc => (
                                <tr key={doc.doctorName} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{doc.doctorName}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-gray-700 font-semibold">{formatCurrency(doc.totalRevenue)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-gray-700">{doc.totalScans}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-gray-700">{formatCurrency(doc.averageOrderValue)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};