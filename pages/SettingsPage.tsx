import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/mockApi';
import { User, Role, Doctor, Order, ScanType, OrderStatus, OrderPriority, PaymentType } from '../types';
import { AddIcon } from '../components/icons/IconComponents';
import { isValidDDMMYYYY, convertDDMMYYYYtoYYYYMMDD } from '../utils/dateUtils';

// AddStaffModal Component
const AddStaffModal: React.FC<{
    onClose: () => void;
    onStaffAdded: (user: User) => void;
}> = ({ onClose, onStaffAdded }) => {
    const { user } = useAuth();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState<Role.ADMIN | Role.SECRETARY>(Role.SECRETARY);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;
        
        setIsSubmitting(true);
        setError('');

        try {
            const newUser = await api.addStaffUser(user, { name, email, role });
            onStaffAdded(newUser);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not add staff user. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-lg">
                <h2 className="text-2xl font-bold text-navy-800 mb-6">Add New Staff Member</h2>
                <form onSubmit={handleSubmit}>
                    <div className="space-y-4">
                        <input type="text" placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} required className="w-full p-2 border border-gray-300 rounded-md" />
                        <input type="email" placeholder="Login Email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full p-2 border border-gray-300 rounded-md" />
                        <select value={role} onChange={e => setRole(e.target.value as Role.ADMIN | Role.SECRETARY)} required className="w-full p-2 border border-gray-300 rounded-md">
                            <option value={Role.SECRETARY}>Secretary</option>
                            <option value={Role.ADMIN}>Admin</option>
                        </select>
                    </div>
                    {error && <p className="text-red-500 text-sm mt-4">{error}</p>}
                    <div className="flex justify-end mt-6">
                        <button type="button" onClick={onClose} className="bg-gray-200 text-gray-700 py-2 px-4 rounded-md mr-3 hover:bg-gray-300">Cancel</button>
                        <button type="submit" disabled={isSubmitting} className="bg-navy-700 text-white py-2 px-6 rounded-md hover:bg-navy-800 disabled:bg-navy-400">
                            {isSubmitting ? 'Adding...' : 'Add User'}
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
    disabled?: boolean;
    onChange: (enabled: boolean) => void;
}> = ({ enabled, disabled = false, onChange }) => {
    return (
        <label className={`flex items-center ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
            <div className="relative">
                <input type="checkbox" className="sr-only" checked={enabled} onChange={() => !disabled && onChange(!enabled)} disabled={disabled} />
                <div className={`block w-14 h-8 rounded-full transition ${enabled ? 'bg-navy-600' : 'bg-gray-300'} ${disabled ? 'opacity-50' : ''}`}></div>
                <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${enabled ? 'transform translate-x-6' : ''}`}></div>
            </div>
            <div className={`ml-3 font-medium text-sm ${disabled ? 'text-gray-400' : 'text-gray-700'}`}>
                {enabled ? 'Active' : 'Disabled'}
            </div>
        </label>
    );
};


const DataImportSection: React.FC = () => {
    const { user } = useAuth();
    const [file, setFile] = useState<File | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [importResult, setImportResult] = useState<{ ordersAdded: number; doctorsAdded: number; errors: string[] } | null>(null);
    const [doctors, setDoctors] = useState<Doctor[]>([]);

    useEffect(() => {
        if (!user) return;
        api.getDoctors(user).then(setDoctors);
    }, [user]);

    const downloadTemplate = () => {
        const header = "dateCreated,patientName,patientId,dob(DD/MM/YYYY),scanTypes,status,priority,doctorName,doctorEmail,doctorPhone,paymentType,paidInCash,paidByCredit,notes\n";
        const exampleRow = "2023-10-26T10:00:00.000Z,John Smith,112233445,15/01/1980,\"C.T (סי.טי)|Panoramic X-ray (צילום פנורמי דיגיטלי)\",Completed,Medium,Dr. Newbie,new@clinic.com,050-9876543,Split,150,200,\"Patient is allergic to penicillin.\"\n";
        const blob = new Blob([header, exampleRow], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", "romdent_import_template.csv");
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFile(e.target.files[0]);
            setImportResult(null); // Reset result when new file is selected
        }
    };

    const handleImport = async () => {
        if (!file || !user) return;
        setIsImporting(true);
        setImportResult(null);

        const reader = new FileReader();
        reader.onload = async (event) => {
            const csvData = event.target?.result as string;
            const lines = csvData.split('\n').filter(line => line.trim() !== '');
            const header = lines[0].split(',').map(h => h.trim());
            const rows = lines.slice(1);

            const newOrders: Partial<Order>[] = [];
            const newDoctors: Partial<Doctor>[] = [];
            const importErrors: string[] = [];

            for (const [index, row] of rows.entries()) {
                const values = row.split(',');
                const rowData: Record<string, any> = header.reduce((obj, h, i) => {
                    obj[h] = values[i] ? values[i].trim().replace(/"/g, '') : '';
                    return obj;
                }, {} as Record<string, any>);
                
                // Validate DOB
                const dobFromCsv = rowData['dob(DD/MM/YYYY)'];
                let dobForApi = '';
                if (dobFromCsv) {
                    if (isValidDDMMYYYY(dobFromCsv)) {
                        dobForApi = convertDDMMYYYYtoYYYYMMDD(dobFromCsv);
                    } else {
                        importErrors.push(`Row ${index + 2}: Invalid DOB '${dobFromCsv}'. Skipping order for patient '${rowData.patientName || 'N/A'}'.`);
                        continue; // Skip this invalid row
                    }
                }

                // Process Doctor
                let doctorId: string | undefined;
                if (rowData.doctorEmail) {
                    const existingDoctor = doctors.find(d => d.email.toLowerCase() === rowData.doctorEmail.toLowerCase());
                    if (existingDoctor) {
                        doctorId = existingDoctor.doctorId;
                    } else if (!newDoctors.some(d => d.email?.toLowerCase() === rowData.doctorEmail.toLowerCase())) {
                       newDoctors.push({
                           name: rowData.doctorName,
                           email: rowData.doctorEmail,
                           phone: rowData.doctorPhone,
                       });
                    }
                }
                
                // Process Order
                const order: Partial<Order> = {
                    dateCreated: rowData.dateCreated,
                    patientName: rowData.patientName,
                    patientId: rowData.patientId,
                    dob: dobForApi,
                    scanType: rowData.scanTypes.split('|').filter((st: string) => Object.values(ScanType).includes(st as ScanType)) as ScanType[],
                    status: Object.values(OrderStatus).includes(rowData.status as OrderStatus) ? rowData.status : OrderStatus.INCOMPLETE,
                    priority: Object.values(OrderPriority).includes(rowData.priority as OrderPriority) ? rowData.priority : OrderPriority.MEDIUM,
                    doctorId: doctorId,
                    externalDoctorName: !doctorId ? rowData.doctorName : undefined,
                    paymentType: Object.values(PaymentType).includes(rowData.paymentType as PaymentType) ? rowData.paymentType : undefined,
                    paidInCash: rowData.paidInCash ? Number(rowData.paidInCash) : undefined,
                    paidByCredit: rowData.paidByCredit ? Number(rowData.paidByCredit) : undefined,
                    notes: rowData.notes
                };
                newOrders.push(order);
            }
            
            try {
                const result = await api.importData(user, { newOrders, newDoctors });
                result.errors = [...importErrors, ...result.errors]; // Prepend CSV validation errors
                setImportResult(result);
            } catch (e) {
                setImportResult({ ordersAdded: 0, doctorsAdded: 0, errors: [e instanceof Error ? e.message : 'An unknown error occurred.'] });
            }
            setIsImporting(false);
        };

        reader.readAsText(file);
    };

    return (
        <div className="bg-white rounded-lg shadow-md p-6 mt-8">
            <h2 className="text-xl font-bold text-navy-800 mb-4 pb-4 border-b">Data Import</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                <div>
                    <h3 className="font-semibold text-gray-800 mb-2">1. Download Template</h3>
                    <p className="text-sm text-gray-600 mb-4">
                        Download the CSV template to ensure your data is formatted correctly. Note the required `DD/MM/YYYY` format for dates of birth.
                    </p>
                    <button onClick={downloadTemplate} className="bg-navy-100 text-navy-700 font-semibold py-2 px-4 rounded-md hover:bg-navy-200 transition-colors">Download CSV Template</button>
                </div>
                <div>
                    <h3 className="font-semibold text-gray-800 mb-2">2. Upload & Import File</h3>
                     <p className="text-sm text-gray-600 mb-4">
                        Select your completed CSV file. The system will create new orders and add any new doctors. Rewards and analytics will be recalculated.
                    </p>
                    <div className="flex items-center space-x-2">
                        <input type="file" accept=".csv" onChange={handleFileChange} className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-navy-50 file:text-navy-700 hover:file:bg-navy-100"/>
                        <button onClick={handleImport} disabled={!file || isImporting} className="bg-navy-700 text-white font-semibold py-2 px-4 rounded-md hover:bg-navy-800 disabled:bg-navy-400">
                            {isImporting ? 'Importing...' : 'Import Data'}
                        </button>
                    </div>
                </div>
            </div>

            {isImporting && (
                <div className="mt-6 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-navy-700 mx-auto"></div>
                    <p className="mt-2 text-gray-600">Processing file, please wait...</p>
                </div>
            )}
            
            {importResult && (
                <div className="mt-6 p-4 rounded-lg bg-gray-50 border border-gray-200">
                    <h3 className="font-semibold text-lg text-gray-800 mb-2">Import Complete</h3>
                    <p className="text-green-600 font-medium">&#10004; Added {importResult.ordersAdded} new orders.</p>
                    <p className="text-green-600 font-medium">&#10004; Added {importResult.doctorsAdded} new doctors.</p>
                    {importResult.errors.length > 0 && (
                        <div className="mt-4">
                            <h4 className="font-semibold text-red-700">Errors & Warnings ({importResult.errors.length}):</h4>
                            <ul className="list-disc list-inside text-sm text-red-600 mt-2 max-h-40 overflow-y-auto bg-red-50 p-2 rounded-md">
                                {importResult.errors.map((err, i) => <li key={i}>{err}</li>)}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};


// Main SettingsPage Component
export const SettingsPage: React.FC = () => {
    const { user: currentUser } = useAuth();
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchUsers = async () => {
            if (!currentUser) return;
            setIsLoading(true);
            try {
                const usersData = await api.getUsers(currentUser);
                setAllUsers(usersData);
            } catch (error) {
                console.error("Failed to fetch users:", error);
                setError("Could not load user data. Please refresh the page.");
            } finally {
                setIsLoading(false);
            }
        };
        fetchUsers();
    }, [currentUser]);
    
    const staffUsers = useMemo<User[]>(() => {
        return allUsers.filter(u => u.role === Role.ADMIN || u.role === Role.SECRETARY);
    }, [allUsers]);

    const filteredStaffUsers = useMemo<User[]>(() => {
        if (!searchTerm) {
            return staffUsers;
        }
        const lowercasedFilter = searchTerm.toLowerCase();
        return staffUsers.filter(user =>
            user.name.toLowerCase().includes(lowercasedFilter) ||
            user.email.toLowerCase().includes(lowercasedFilter)
        );
    }, [searchTerm, staffUsers]);

    const handleAccessChange = async (userIdToUpdate: string, newStatus: boolean) => {
        if (!currentUser) return;
        setError('');

        const originalUsers = [...allUsers];
        setAllUsers(prev => prev.map(u => u.userId === userIdToUpdate ? {...u, isActive: newStatus} : u));

        try {
            await api.updateUserAccess(currentUser, userIdToUpdate, newStatus);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update user access. Please try again.");
            setAllUsers(originalUsers); // Revert on failure
        }
    };
    
    const handleStaffAdded = (newUser: User) => {
        setAllUsers(prev => [...prev, newUser]);
    };

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
        setError(''); // Clear error on new search
    };

    if (isLoading) {
        return <div className="p-6 text-center">Loading settings...</div>;
    }

    return (
        <div className="p-6">
            <div className="bg-white rounded-lg shadow-md p-6">
                 <div className="flex justify-between items-center mb-4 pb-4 border-b">
                    <h2 className="text-xl font-bold text-navy-800">Internal User Management</h2>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center bg-navy-700 text-white py-2 px-4 rounded-md hover:bg-navy-800"
                    >
                        <AddIcon className="w-5 h-5 mr-2" />
                        Add New Staff
                    </button>
                </div>

                <div className="mb-4">
                    <input
                        type="text"
                        placeholder="Search by name or email..."
                        value={searchTerm}
                        onChange={handleSearchChange}
                        className="w-full p-3 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-navy-500 focus:border-navy-500"
                    />
                </div>

                {error && <p className="text-red-500 text-sm mb-4 text-center p-2 bg-red-100 rounded-md">{error}</p>}
                
                <div className="overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                {['User', 'Role', 'Access Status'].map(header => (
                                    <th key={header} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        {header}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {filteredStaffUsers.map(staff => (
                                <tr key={staff.userId}>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900">{staff.name}</div>
                                        <div className="text-sm text-gray-500">{staff.email}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 capitalize">{staff.role}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <ToggleSwitch
                                            enabled={staff.isActive}
                                            disabled={staff.userId === currentUser?.userId}
                                            onChange={(newStatus) => handleAccessChange(staff.userId, newStatus)}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            <DataImportSection />
            {isModalOpen && <AddStaffModal onClose={() => setIsModalOpen(false)} onStaffAdded={handleStaffAdded} />}
        </div>
    );
};