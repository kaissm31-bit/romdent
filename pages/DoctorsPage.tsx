import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/mockApi';
import { Doctor, User, Role } from '../types';
import { AddIcon } from '../components/icons/IconComponents';
import { formatDateToDDMMYYYY, isValidDDMMYYYY, convertDDMMYYYYtoYYYYMMDD } from '../utils/dateUtils';
import { DateInput } from '../components/DateInput';

type DoctorWithUserStatus = Doctor & { user?: User };

// DoctorDetailsModal Component
const DoctorDetailsModal: React.FC<{
    doctor: DoctorWithUserStatus;
    onClose: () => void;
}> = ({ doctor, onClose }) => {
    
    const DetailItem: React.FC<{ label: string; value?: string | number }> = ({ label, value }) => (
        <div>
            <dt className="text-sm font-medium text-gray-500">{label}</dt>
            <dd className="mt-1 text-sm text-gray-900">{value || '--'}</dd>
        </div>
    );

    const userStatus = doctor.user ? (doctor.user.isActive ? 'Active' : 'Disabled') : 'No Login Account';
    const userStatusColor = doctor.user ? (doctor.user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800') : 'bg-yellow-100 text-yellow-800';

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl" onClick={e => e.stopPropagation()}>
                <div className="p-6 border-b">
                    <h2 className="text-2xl font-bold text-navy-800">{doctor.name}</h2>
                    <p className="text-md text-gray-600">{doctor.clinicName || 'No Clinic Information'}</p>
                </div>
                <div className="p-6">
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-6">
                        <DetailItem label="Doctor's Phone" value={doctor.phone} />
                        <DetailItem label="Clinic's Phone" value={doctor.clinicPhone} />
                        <DetailItem label="Primary Email (Login)" value={doctor.email} />
                        <DetailItem label="Secondary Email" value={doctor.secondaryEmail} />
                        <DetailItem label="Date of Birth" value={formatDateToDDMMYYYY(doctor.dob)} />
                        <DetailItem label="Number of Staff" value={doctor.staffCount} />
                        <div>
                           <dt className="text-sm font-medium text-gray-500">Assigned User Status</dt>
                           <dd className="mt-1 text-sm text-gray-900">
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${userStatusColor}`}>
                                    {userStatus}
                                </span>
                           </dd>
                        </div>
                    </dl>
                </div>
                <div className="bg-gray-50 px-6 py-3 flex justify-end">
                    <button type="button" onClick={onClose} className="bg-navy-700 text-white py-2 px-6 rounded-md hover:bg-navy-800">Close</button>
                </div>
            </div>
        </div>
    );
};

// AddDoctorModal Component
const AddDoctorModal: React.FC<{
    onClose: () => void;
    onDoctorAdded: (doctor: Doctor, user: User) => void;
}> = ({ onClose, onDoctorAdded }) => {
    const { user } = useAuth();
    const [name, setName] = useState('');
    const [clinicName, setClinicName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [clinicPhone, setClinicPhone] = useState('');
    const [secondaryEmail, setSecondaryEmail] = useState('');
    const [dob, setDob] = useState('');
    const [staffCount, setStaffCount] = useState<number | ''>('');

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    const validateField = (fieldName: string, value: string | number) => {
        let fieldError = '';
        switch (fieldName) {
            case 'name':
                if (!String(value).trim()) fieldError = "Doctor's name is required.";
                break;
            case 'phone':
                if (!String(value).trim()) fieldError = 'Phone number is required.';
                break;
            case 'email':
                if (!String(value).trim()) {
                    fieldError = 'Email is required.';
                } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) {
                    fieldError = 'Please enter a valid email address.';
                }
                break;
            case 'secondaryEmail':
                if (String(value).trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) {
                    fieldError = 'Please enter a valid email address.';
                }
                break;
            case 'staffCount':
                if (value && (isNaN(Number(value)) || Number(value) < 0)) {
                    fieldError = 'Staff count must be a positive number.';
                }
                break;
             case 'dob':
                if (String(value).trim() && !isValidDDMMYYYY(String(value).trim())) {
                    fieldError = 'Please enter a valid date in DD/MM/YYYY format.';
                }
                break;
            default:
                break;
        }
        setErrors(prev => ({ ...prev, [fieldName]: fieldError }));
        return !fieldError;
    }

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        validateField(name, value);
    };
    
    const validateForm = () => {
        const newErrors: Record<string, string> = {};
        if (!name.trim()) newErrors.name = "Doctor's name is required.";
        if (!phone.trim()) newErrors.phone = 'Phone number is required.';
        if (!email.trim()) {
            newErrors.email = 'Email is required.';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            newErrors.email = 'Please enter a valid email address.';
        }
        if (secondaryEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(secondaryEmail)) {
             newErrors.secondaryEmail = 'Please enter a valid secondary email address.';
        }
        if (staffCount && (isNaN(Number(staffCount)) || Number(staffCount) < 0)) {
            newErrors.staffCount = 'Staff count must be a positive number.';
        }
        if (dob.trim() && !isValidDDMMYYYY(dob.trim())) {
            newErrors.dob = 'Please enter a valid date in DD/MM/YYYY format.';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;
        
        setError('');
        
        if (!validateForm()) {
            return;
        }

        setIsSubmitting(true);
        try {
            const doctorData: Omit<Doctor, 'doctorId'> = {
                name,
                clinicName: clinicName.trim() || undefined,
                phone,
                email,
                clinicPhone: clinicPhone || undefined,
                secondaryEmail: secondaryEmail || undefined,
                dob: dob.trim() ? convertDDMMYYYYtoYYYYMMDD(dob.trim()) : undefined,
                staffCount: staffCount !== '' ? Number(staffCount) : undefined
            };
            const { doctor, user: newUser } = await api.addDoctor(user, doctorData);
            onDoctorAdded(doctor, newUser);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not add doctor. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-lg">
                <h2 className="text-2xl font-bold text-navy-800 mb-6">Add New Doctor</h2>
                <form onSubmit={handleSubmit} noValidate>
                    <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-4">
                        <h3 className="text-lg font-semibold text-navy-700 border-b pb-2">Primary Information</h3>
                        <div>
                            <input name="name" type="text" placeholder="Doctor's Full Name *" value={name} onChange={e => setName(e.target.value)} onBlur={handleBlur} required className={`w-full p-2 border rounded-md ${errors.name ? 'border-red-500' : 'border-gray-300'}`} />
                            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                        </div>
                         <div>
                            <input name="email" type="email" placeholder="Login Email *" value={email} onChange={e => setEmail(e.target.value)} onBlur={handleBlur} required className={`w-full p-2 border rounded-md ${errors.email ? 'border-red-500' : 'border-gray-300'}`} />
                            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                            <p className="text-xs text-gray-500 mt-2">
                                A user account with the 'Doctor' role will be automatically created using this email for login.
                            </p>
                        </div>
                        <div>
                            <input name="clinicName" type="text" placeholder="Clinic Name" value={clinicName} onChange={e => setClinicName(e.target.value)} onBlur={handleBlur} className={`w-full p-2 border rounded-md ${errors.clinicName ? 'border-red-500' : 'border-gray-300'}`} />
                            {errors.clinicName && <p className="text-red-500 text-xs mt-1">{errors.clinicName}</p>}
                        </div>
                        <div>
                            <input name="phone" type="tel" placeholder="Doctor's Phone Number *" value={phone} onChange={e => setPhone(e.target.value)} onBlur={handleBlur} required className={`w-full p-2 border rounded-md ${errors.phone ? 'border-red-500' : 'border-gray-300'}`} />
                            {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
                        </div>
                        <h3 className="text-lg font-semibold text-navy-700 border-b pb-2 pt-4">Additional Details (Optional)</h3>
                        <div>
                             <input name="clinicPhone" type="tel" placeholder="Clinic's Phone Number" value={clinicPhone} onChange={e => setClinicPhone(e.target.value)} onBlur={handleBlur} className="w-full p-2 border border-gray-300 rounded-md" />
                        </div>
                         <div>
                            <input name="secondaryEmail" type="email" placeholder="Secondary Email" value={secondaryEmail} onChange={e => setSecondaryEmail(e.target.value)} onBlur={handleBlur} className={`w-full p-2 border rounded-md ${errors.secondaryEmail ? 'border-red-500' : 'border-gray-300'}`} />
                            {errors.secondaryEmail && <p className="text-red-500 text-xs mt-1">{errors.secondaryEmail}</p>}
                        </div>
                        <div>
                            <DateInput name="dob" value={dob} onChange={setDob} onBlur={handleBlur} error={!!errors.dob} />
                            {errors.dob && <p className="text-red-500 text-xs mt-1">{errors.dob}</p>}
                        </div>
                         <div>
                            <input name="staffCount" type="number" min="0" placeholder="Number of Staff" value={staffCount} onChange={e => setStaffCount(e.target.value === '' ? '' : Number(e.target.value))} onBlur={handleBlur} className={`w-full p-2 border rounded-md ${errors.staffCount ? 'border-red-500' : 'border-gray-300'}`} />
                            {errors.staffCount && <p className="text-red-500 text-xs mt-1">{errors.staffCount}</p>}
                        </div>
                    </div>
                    {error && <p className="text-red-500 text-sm mt-4 text-center">{error}</p>}
                    <div className="flex justify-end mt-6">
                        <button type="button" onClick={onClose} className="bg-gray-200 text-gray-700 py-2 px-4 rounded-md mr-3 hover:bg-gray-300">Cancel</button>
                        <button type="submit" disabled={isSubmitting} className="bg-navy-700 text-white py-2 px-6 rounded-md hover:bg-navy-800 disabled:bg-navy-400">
                            {isSubmitting ? 'Adding...' : 'Add Doctor'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};


// ToggleSwitch Component
const ToggleSwitch: React.FC<{
    enabled: boolean;
    onChange: (enabled: boolean) => void;
}> = ({ enabled, onChange }) => {
    return (
        <label className="flex items-center cursor-pointer">
            <div className="relative">
                <input type="checkbox" className="sr-only" checked={enabled} onChange={() => onChange(!enabled)} />
                <div className={`block w-14 h-8 rounded-full transition ${enabled ? 'bg-navy-600' : 'bg-gray-300'}`}></div>
                <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${enabled ? 'transform translate-x-6' : ''}`}></div>
            </div>
            <div className="ml-3 text-gray-700 font-medium text-sm">
                {enabled ? 'Active' : 'Disabled'}
            </div>
        </label>
    );
};


// Main DoctorsPage Component
export const DoctorsPage: React.FC = () => {
    const { user } = useAuth();
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState<DoctorWithUserStatus | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            if (!user) return;
            setIsLoading(true);
            setError(''); // Reset error on new fetch
            try {
                const results = await Promise.allSettled([
                    api.getDoctors(user),
                    user.role === Role.ADMIN ? api.getUsers(user) : Promise.resolve([] as User[])
                ]);

                const [doctorsResult, usersResult] = results;
                const errorMessages: string[] = [];

                if (doctorsResult.status === 'fulfilled') {
                    setDoctors(doctorsResult.value);
                } else {
                    console.error("Failed to fetch doctors:", doctorsResult.reason);
                    errorMessages.push("Could not load doctor data.");
                }

                if (usersResult.status === 'fulfilled') {
                    setUsers(usersResult.value);
                } else {
                    console.error("Failed to fetch users:", usersResult.reason);
                    errorMessages.push("Could not load user access statuses.");
                }

                if (errorMessages.length > 0) {
                    setError(errorMessages.join(' '));
                }

            } catch (e) {
                console.error("An unexpected error occurred during data fetching:", e);
                setError("An unexpected error occurred. Please refresh the page.");
            }
            finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [user]);
    
    const doctorsWithStatus = useMemo<DoctorWithUserStatus[]>(() => {
        return doctors.map(doc => ({
            ...doc,
            user: users.find(u => u.doctorId === doc.doctorId)
        })).sort((a,b) => a.name.localeCompare(b.name));
    }, [doctors, users]);

    const filteredDoctors = useMemo(() => {
        if (!searchTerm) {
            return doctorsWithStatus;
        }
        const lowercasedFilter = searchTerm.toLowerCase();
        return doctorsWithStatus.filter(doc => 
            doc.name.toLowerCase().includes(lowercasedFilter) ||
            (doc.clinicName || '').toLowerCase().includes(lowercasedFilter) ||
            doc.email.toLowerCase().includes(lowercasedFilter)
        );
    }, [searchTerm, doctorsWithStatus]);


    const handleAccessChange = async (userId: string, newStatus: boolean) => {
        if (!user) return;
        setError('');

        const originalUsers = [...users];
        setUsers(prev => prev.map(u => u.userId === userId ? {...u, isActive: newStatus} : u));
        if (selectedDoctor && selectedDoctor.user?.userId === userId) {
            setSelectedDoctor(prev => prev ? {...prev, user: {...prev.user!, isActive: newStatus}} : null)
        }

        try {
            await api.updateUserAccess(user, userId, newStatus);
        } catch (err) {
            console.error("Failed to update user access:", err);
            setError(err instanceof Error ? err.message : 'Failed to update user access. Please try again.');
            setUsers(originalUsers); // Revert on failure
        }
    };
    
    const handleDoctorAdded = (newDoctor: Doctor, newUser: User) => {
        setDoctors(prev => [...prev, newDoctor]);
        setUsers(prev => [...prev, newUser]);
    };
    
    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
        setError(''); // Clear error on new search
    };

    if (isLoading) {
        return <div className="p-6 text-center">Loading doctors...</div>;
    }

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-navy-800">Doctor Management</h1>
                <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="flex items-center bg-navy-700 text-white py-2 px-4 rounded-md hover:bg-navy-800"
                >
                    <AddIcon className="w-5 h-5 mr-2" />
                    Add New Doctor
                </button>
            </div>

            <div className="mb-4">
                <input
                    type="text"
                    placeholder="Search by name, clinic, or email..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    className="w-full p-3 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-navy-500 focus:border-navy-500"
                />
            </div>
            
            {error && <p className="text-red-500 text-sm mb-4 text-center p-2 bg-red-100 rounded-md">{error}</p>}

            <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                {['Doctor', 'Clinic', 'Contact', 'Access Status'].map(header => (
                                    <th key={header} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        {header}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {filteredDoctors.map(doc => (
                                <tr key={doc.doctorId} onClick={() => setSelectedDoctor(doc)} className="hover:bg-gray-50 cursor-pointer">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900">{doc.name}</div>
                                        <div className="text-sm text-gray-500">{doc.email}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{doc.clinicName || '--'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{doc.phone}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {user?.role === Role.ADMIN && doc.user ? (
                                            <div onClick={e => e.stopPropagation()}>
                                                <ToggleSwitch
                                                    enabled={doc.user.isActive}
                                                    onChange={(newStatus) => handleAccessChange(doc.user!.userId, newStatus)}
                                                />
                                            </div>
                                        ) : (
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${doc.user?.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                                {doc.user ? (doc.user.isActive ? 'Active' : 'Disabled') : 'No Login'}
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {isAddModalOpen && <AddDoctorModal onClose={() => setIsAddModalOpen(false)} onDoctorAdded={handleDoctorAdded} />}
            {selectedDoctor && <DoctorDetailsModal doctor={selectedDoctor} onClose={() => setSelectedDoctor(null)} />}
        </div>
    );
};
