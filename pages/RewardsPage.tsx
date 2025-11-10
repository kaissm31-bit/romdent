
import React, { useState, useEffect } from 'react';
import { Doctor, DoctorRewards } from '../types';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/mockApi';
import { RewardIcon } from '../components/icons/IconComponents';

export const RewardsPage: React.FC = () => {
    const { user } = useAuth();
    const [rewards, setRewards] = useState<DoctorRewards[]>([]);
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            if (!user) return;
            setIsLoading(true);
            try {
                const [rewardsData, doctorsData] = await Promise.all([
                    api.getDoctorRewards(user),
                    api.getDoctors(user)
                ]);
                setRewards(rewardsData);
                setDoctors(doctorsData);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load rewards data.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [user]);

    const getDoctorName = (doctorId: string) => doctors.find(d => d.doctorId === doctorId)?.name || 'Unknown';

    const getLevelColor = (level: DoctorRewards['statusLevel']) => {
        switch (level) {
            case 'Platinum': return 'from-slate-500 to-slate-300 text-slate-800';
            case 'Gold': return 'from-yellow-400 to-yellow-200 text-yellow-800';
            case 'Silver': return 'from-gray-400 to-gray-200 text-gray-800';
            case 'Bronze': return 'from-orange-400 to-orange-200 text-orange-800';
            default: return 'bg-gray-200 text-gray-800';
        }
    };

    if (isLoading) {
        return <div className="text-center p-10">Loading rewards...</div>;
    }

    if (error) {
        return <div className="text-center p-10 text-red-500">{error}</div>;
    }

    const sortedRewards = [...rewards].sort((a, b) => b.totalPoints - a.totalPoints);

    return (
        <div className="p-6">
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-2xl font-bold text-navy-800 mb-6">Doctor Rewards Leaderboard</h2>
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rank</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Doctor</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Points</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status Level</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {sortedRewards.map((reward, index) => (
                                <tr key={reward.doctorId} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-lg font-bold text-navy-700">{index + 1}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{getDoctorName(reward.doctorId)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-semibold">{reward.totalPoints}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className={`px-4 py-2 inline-flex items-center text-sm leading-5 font-semibold rounded-full bg-gradient-to-br ${getLevelColor(reward.statusLevel)}`}>
                                            <RewardIcon className="w-4 h-4 mr-2"/>
                                            {reward.statusLevel}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};
