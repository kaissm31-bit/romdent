import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/mockApi';
import { Page, Doctor, ScanType, OrderPriority, CTScanGoal, OrthodonticsOption, Order, PaymentType, Role } from '../types';
import { TeethDiagram } from '../components/TeethDiagram';
import { isValidDDMMYYYY, convertDDMMYYYYtoYYYYMMDD, convertYYYYMMDDtoDDMMYYYY } from '../utils/dateUtils';
import { DateInput } from '../components/DateInput';

interface NewOrderPageProps {
    setPage: (page: Page) => void;
}

const scanTypeGroups = [
    { name: 'General Scans', types: [ScanType.PANORAMIC, ScanType.PERIAPICAL_SURVEY, ScanType.STATUS_PARAL_TECH] },
    { name: 'Periapical & Bite-wing', types: [ScanType.INDIVIDUAL_PERIAPICALS, ScanType.BITE_WINGS_X2, ScanType.BITE_WINGS_X4] },
    { name: 'Orthodontic & Cephalometric', types: [ScanType.ORTHODONTICS, ScanType.CPL_PA, ScanType.CPL_LAT] },
    { name: 'Advanced Imaging', types: [ScanType.CT, ScanType.TMJ] }
];

const ctScanGoals = Object.values(CTScanGoal);
const orthodonticsPackageOptions = Object.values(OrthodonticsOption);

export const NewOrderPage: React.FC<NewOrderPageProps> = ({ setPage }) => {
    const { user } = useAuth();
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [allOrders, setAllOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    // Form state
    const [patientName, setPatientName] = useState('');
    const [patientId, setPatientId] = useState('');
    const [dob, setDob] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [scanTypes, setScanTypes] = useState<ScanType[]>([]);
    const [priority, setPriority] = useState<OrderPriority>(OrderPriority.MEDIUM);
    const [notes, setNotes] = useState('');
    const [selectedDoctorId, setSelectedDoctorId] = useState('');
    const [isExternalDoctor, setIsExternalDoctor] = useState(false);
    const [externalDoctorName, setExternalDoctorName] = useState('');
    
    // Scan-specific details state
    const [periapicalTeeth, setPeriapicalTeeth] = useState<number[]>([]);
    const [ctTeeth, setCtTeeth] = useState<number[]>([]);
    const [ctGoals, setCtGoals] = useState<CTScanGoal[]>([]);
    const [sliceThickness, setSliceThickness] = useState('');
    const [orthoOptions, setOrthoOptions] = useState<OrthodonticsOption[]>([]);
    
    // Payment State
    const [paymentType, setPaymentType] = useState<PaymentType>(PaymentType.CASH);
    const [paidInCash, setPaidInCash] = useState<number | ''>('');
    const [paidByCredit, setPaidByCredit] = useState<number | ''>('');
    
    // Appointment State
    const [appointmentDate, setAppointmentDate] = useState('');
    const [appointmentTime, setAppointmentTime] = useState('');


    useEffect(() => {
        const fetchData = async () => {
            if (!user) return;
            setIsLoading(true);
            try {
                const [doctorsData, ordersData] = await Promise.all([
                    api.getDoctors(user),
                    api.getOrders(user) // Fetches all orders accessible by the current user
                ]);
                setDoctors(doctorsData);
                setAllOrders(ordersData);
            } catch (err) {
                setError("Could not fetch required data to create a new order.");
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [user]);
    
    const handlePatientIdBlur = () => {
        if (patientId.trim() === '') {
            return;
        }
        // Find the most recent order for this patient ID.
        // The mock API already returns orders sorted by date descending.
        const latestOrderForPatient = allOrders.find(order => order.patientId === patientId.trim());

        if (latestOrderForPatient) {
            setPatientName(latestOrderForPatient.patientName);
            setDob(convertYYYYMMDDtoDDMMYYYY(latestOrderForPatient.dob));
            setPhone(latestOrderForPatient.phone || '');
            setEmail(latestOrderForPatient.email || '');
        }
    };

    const handleScanTypeToggle = (toggledType: ScanType) => {
        setScanTypes(prev => {
            const newTypes = prev.includes(toggledType) ? prev.filter(st => st !== toggledType) : [...prev, toggledType];
            // Reset specific details if scan type is deselected
            if (!newTypes.includes(ScanType.CT)) { setCtGoals([]); setCtTeeth([]); setSliceThickness(''); }
            if (!newTypes.includes(ScanType.ORTHODONTICS)) { setOrthoOptions([]); }
            if (!newTypes.includes(ScanType.INDIVIDUAL_PERIAPICALS)) { setPeriapicalTeeth([]); }
            return newTypes;
        });
    };
    
    const handleCtGoalToggle = (toggledGoal: CTScanGoal) => {
        setCtGoals(prev => prev.includes(toggledGoal) ? prev.filter(g => g !== toggledGoal) : [...prev, toggledGoal]);
    };
    
    const handleOrthoOptionToggle = (toggledOption: OrthodonticsOption) => {
        setOrthoOptions(prev => prev.includes(toggledOption) ? prev.filter(o => o !== toggledOption) : [...prev, toggledOption]);
    };

    const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newEmail = e.target.value;
        setEmail(newEmail);
        if (newEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
            setErrors(prev => ({ ...prev, email: 'Invalid email format.' }));
        } else {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors.email;
                return newErrors;
            });
        }
    };
    
    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!patientName.trim()) newErrors.patientName = 'Patient name is required.';
        if (!patientId.trim()) newErrors.patientId = 'Patient ID is required.';
        
        if (!dob.trim()) {
            newErrors.dob = 'Date of birth is required.';
        } else if (!isValidDDMMYYYY(dob.trim())) {
            newErrors.dob = 'Please enter a valid date in DD/MM/YYYY format.';
        }
        
        if (scanTypes.length === 0) newErrors.scanTypes = 'At least one scan type must be selected.';

        if (user?.role !== Role.DOCTOR) {
            if (!isExternalDoctor && !selectedDoctorId) newErrors.doctor = 'Please select a referring doctor.';
            if (isExternalDoctor && !externalDoctorName.trim()) newErrors.doctor = "External doctor's name is required.";
        }

        if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            newErrors.email = 'Invalid email format.';
        }
        if (paidInCash !== '' && paidInCash < 0) newErrors.paidInCash = 'Amount cannot be negative.';
        if (paidByCredit !== '' && paidByCredit < 0) newErrors.paidByCredit = 'Amount cannot be negative.';


        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !validateForm()) {
            setError('Please correct the errors before submitting.');
            return;
        }

        setIsSubmitting(true);
        setError('');

        try {
            const dobForApi = convertDDMMYYYYtoYYYYMMDD(dob.trim());
            
            const totalPaid = (Number(paidInCash) || 0) + (Number(paidByCredit) || 0);

            let finalAppointmentDate: string | undefined = undefined;
            if (appointmentDate && appointmentTime) {
                finalAppointmentDate = new Date(`${appointmentDate}T${appointmentTime}`).toISOString();
            }

            const orderData: Omit<Order, 'orderId' | 'status' | 'dateCreated' | 'dateCompleted'> = {
                patientName, patientId, dob: dobForApi, phone, email, scanType: scanTypes, priority, notes,
                doctorId: user.role === Role.DOCTOR ? user.doctorId : (isExternalDoctor ? undefined : selectedDoctorId),
                externalDoctorName: user.role === Role.DOCTOR ? undefined : (isExternalDoctor ? externalDoctorName : undefined),
                paymentType: totalPaid > 0 ? paymentType : undefined,
                paidInCash: paidInCash ? Number(paidInCash) : undefined,
                paidByCredit: paidByCredit ? Number(paidByCredit) : undefined,
                appointmentDate: finalAppointmentDate,
                ctDetails: scanTypes.includes(ScanType.CT) ? { goals: ctGoals, sliceThickness: sliceThickness || undefined, selectedTeeth: ctTeeth.length > 0 ? ctTeeth : undefined } : undefined,
                orthodonticsDetails: scanTypes.includes(ScanType.ORTHODONTICS) ? { options: orthoOptions } : undefined,
                periapicalDetails: scanTypes.includes(ScanType.INDIVIDUAL_PERIAPICALS) && periapicalTeeth.length > 0 ? { selectedTeeth: periapicalTeeth } : undefined,
            };

            await api.createOrder(user, orderData);
            alert('Order created successfully!');
            setPage('dashboard');

        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to create order.');
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const totalPayment = (Number(paidInCash) || 0) + (Number(paidByCredit) || 0);

    if (isLoading) return <div className="p-6 text-center">Loading...</div>;

    return (
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-2xl font-bold text-navy-800 mb-4 border-b pb-3">Patient & Order Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Column 1 */}
                    <div className="space-y-4">
                        <div><label className="block text-sm font-medium text-gray-700">Patient Full Name *</label><input type="text" value={patientName} onChange={e => setPatientName(e.target.value)} required className={`mt-1 block w-full border rounded-md shadow-sm p-2 ${errors.patientName ? 'border-red-500' : 'border-gray-300'}`}/> {errors.patientName && <p className="text-red-500 text-xs mt-1">{errors.patientName}</p>}</div>
                        <div><label className="block text-sm font-medium text-gray-700">Patient ID *</label><input type="text" value={patientId} onChange={e => setPatientId(e.target.value)} onBlur={handlePatientIdBlur} required className={`mt-1 block w-full border rounded-md shadow-sm p-2 ${errors.patientId ? 'border-red-500' : 'border-gray-300'}`}/>{errors.patientId && <p className="text-red-500 text-xs mt-1">{errors.patientId}</p>}</div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Date of Birth *</label>
                            <DateInput value={dob} onChange={setDob} error={!!errors.dob} className="mt-1" />
                            {errors.dob && <p className="text-red-500 text-xs mt-1">{errors.dob}</p>}
                        </div>
                    </div>
                    {/* Column 2 */}
                    <div className="space-y-4">
                        <div><label className="block text-sm font-medium text-gray-700">Phone Number (Optional)</label><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"/></div>
                        <div><label className="block text-sm font-medium text-gray-700">Email Address (Optional)</label><input type="email" value={email} onChange={handleEmailChange} className={`mt-1 block w-full border rounded-md shadow-sm p-2 ${errors.email ? 'border-red-500' : 'border-gray-300'}`}/>{errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}</div>
                        <div><label className="block text-sm font-medium text-gray-700">Order Priority *</label><select value={priority} onChange={e => setPriority(e.target.value as OrderPriority)} required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"><option value={OrderPriority.LOW}>Low</option><option value={OrderPriority.MEDIUM}>Medium</option><option value={OrderPriority.HIGH}>High</option></select></div>
                    </div>
                    {/* Column 3: Referring Doctor (Conditional) */}
                    {user && user.role !== Role.DOCTOR ? (
                        <div className="space-y-4">
                            <div><label className="block text-sm font-medium text-gray-700">Referring Doctor *</label><select value={selectedDoctorId} onChange={e => setSelectedDoctorId(e.target.value)} required disabled={isExternalDoctor} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 disabled:bg-gray-200"><option value="">Select a doctor...</option>{doctors.map(d => <option key={d.doctorId} value={d.doctorId}>{d.name}</option>)}</select></div>
                            <div className="flex items-center"><input type="checkbox" id="external-doctor" checked={isExternalDoctor} onChange={e => setIsExternalDoctor(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-navy-600 focus:ring-navy-500"/><label htmlFor="external-doctor" className="ml-2 block text-sm text-gray-900">Referring doctor is not in this list</label></div>
                            {isExternalDoctor && <div><label className="block text-sm font-medium text-gray-700">External Doctor's Name *</label><input type="text" value={externalDoctorName} onChange={e => setExternalDoctorName(e.target.value)} required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"/></div>}
                            {errors.doctor && <p className="text-red-500 text-xs mt-1">{errors.doctor}</p>}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Referring Doctor</label>
                                <div className="mt-1 block w-full border border-gray-200 bg-gray-100 rounded-md shadow-sm p-2">
                                    <p className="text-sm text-gray-800">{user?.name}</p>
                                    <p className="text-xs text-gray-500">Your account is automatically linked to this order.</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
                 <div className="mt-6"><label className="block text-sm font-medium text-gray-700 mb-2">Notes (Optional)</label><textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="block w-full border border-gray-300 rounded-md shadow-sm p-2"></textarea></div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-2xl font-bold text-navy-800 mb-4 border-b pb-3">Scan Selection *</h2>
                {errors.scanTypes && <p className="text-red-500 text-sm mb-4">{errors.scanTypes}</p>}
                <div className="space-y-4">
                    {scanTypeGroups.map(group => (
                        <div key={group.name}>
                            <h3 className="text-md font-semibold text-gray-700 mb-2">{group.name}</h3>
                            <div className="flex flex-wrap gap-2">
                                {group.types.map(st => (
                                    <button type="button" key={st} onClick={() => handleScanTypeToggle(st)} className={`px-4 py-2 text-sm font-medium rounded-lg shadow-sm transition-colors ${scanTypes.includes(st) ? 'bg-navy-700 text-white' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`}>{st}</button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {user?.role !== Role.DOCTOR && (
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-2xl font-bold text-navy-800 mb-4 border-b pb-3">Payment Information</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Payment Type</label>
                            <select value={paymentType} onChange={e => setPaymentType(e.target.value as PaymentType)} className="mt-1 block w-full border border-gray-300 bg-white rounded-md shadow-sm p-2 focus:outline-none focus:ring-navy-500 focus:border-navy-500">
                                {Object.values(PaymentType).map(type => (
                                    <option key={type} value={type}>{type}</option>
                                ))}
                            </select>
                        </div>
                        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
                            {(paymentType === PaymentType.CASH || paymentType === PaymentType.SPLIT) && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Paid in Cash (₪)</label>
                                    <input type="number" placeholder="0" value={paidInCash} onChange={e => setPaidInCash(e.target.value === '' ? '' : Number(e.target.value))} min="0" className={`mt-1 block w-full border rounded-md shadow-sm p-2 ${errors.paidInCash ? 'border-red-500' : 'border-gray-300'}`}/>
                                    {errors.paidInCash && <p className="text-red-500 text-xs mt-1">{errors.paidInCash}</p>}
                                </div>
                            )}
                            {(paymentType === PaymentType.CREDIT_CARD || paymentType === PaymentType.SPLIT) && (
                                 <div>
                                    <label className="block text-sm font-medium text-gray-700">Paid by Credit (₪)</label>
                                    <input type="number" placeholder="0" value={paidByCredit} onChange={e => setPaidByCredit(e.target.value === '' ? '' : Number(e.target.value))} min="0" className={`mt-1 block w-full border rounded-md shadow-sm p-2 ${errors.paidByCredit ? 'border-red-500' : 'border-gray-300'}`}/>
                                    {errors.paidByCredit && <p className="text-red-500 text-xs mt-1">{errors.paidByCredit}</p>}
                                </div>
                            )}
                        </div>
                    </div>
                     <div className="mt-4 text-right">
                        <p className="text-lg font-semibold text-gray-800">
                            Total Paid: <span className="text-navy-700">{new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS' }).format(totalPayment)}</span>
                        </p>
                    </div>
                </div>
            )}
            
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-2xl font-bold text-navy-800 mb-4 border-b pb-3">Appointment Scheduling (Optional)</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Appointment Date</label>
                        <input type="date" value={appointmentDate} onChange={e => setAppointmentDate(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"/>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Appointment Time</label>
                        <input type="time" value={appointmentTime} onChange={e => setAppointmentTime(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"/>
                    </div>
                </div>
            </div>

            {scanTypes.length > 0 && (
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-2xl font-bold text-navy-800 mb-4 border-b pb-3">Scan Details</h2>
                    <div className="space-y-8">
                        {scanTypes
                          .sort((a, b) => Object.values(ScanType).indexOf(a) - Object.values(ScanType).indexOf(b))
                          .map(scanType => {
                            switch (scanType) {
                                case ScanType.INDIVIDUAL_PERIAPICALS:
                                    return <TeethDiagram key={scanType} selectedTeeth={periapicalTeeth} onSelectionChange={setPeriapicalTeeth} title={scanType} />
                                
                                case ScanType.CT:
                                    return (
                                        <div key={scanType} className="p-4 border rounded-lg bg-gray-50 space-y-4">
                                            <h3 className="text-lg font-semibold text-navy-700">{scanType}</h3>
                                            <div><label className="block text-sm font-medium text-gray-700">Slice Thickness (e.g., 0.25mm)</label><input type="text" value={sliceThickness} onChange={e => setSliceThickness(e.target.value)} className="mt-1 block w-full md:w-1/2 border border-gray-300 rounded-md shadow-sm p-2"/></div>
                                            <div>
                                                <h4 className="text-sm font-medium text-gray-700 mb-2">CT Scan Goals</h4>
                                                <div className="flex flex-wrap gap-2">{ctScanGoals.map(goal => (<button type="button" key={goal} onClick={() => handleCtGoalToggle(goal)} className={`px-3 py-1.5 text-sm rounded-md ${ctGoals.includes(goal) ? 'bg-blue-600 text-white' : 'bg-gray-200 hover:bg-gray-300'}`}>{goal}</button>))}</div>
                                            </div>
                                            <TeethDiagram selectedTeeth={ctTeeth} onSelectionChange={setCtTeeth} title="Select Associated Teeth (Optional)" />
                                        </div>
                                    );
                                
                                case ScanType.ORTHODONTICS:
                                    return (
                                        <div key={scanType} className="p-4 border rounded-lg bg-gray-50 space-y-4">
                                            <h3 className="text-lg font-semibold text-navy-700">{scanType}</h3>
                                            <div className="flex flex-wrap gap-2">{orthodonticsPackageOptions.map(opt => (<button type="button" key={opt} onClick={() => handleOrthoOptionToggle(opt)} className={`px-3 py-1.5 text-sm rounded-md ${orthoOptions.includes(opt) ? 'bg-blue-600 text-white' : 'bg-gray-200 hover:bg-gray-300'}`}>{opt}</button>))}</div>
                                        </div>
                                    );

                                default:
                                    return (
                                        <div key={scanType} className="p-4 border rounded-lg bg-gray-50">
                                            <h3 className="text-lg font-semibold text-navy-700">{scanType}</h3>
                                            <p className="text-sm text-gray-500 mt-2">No additional details are required for this scan type.</p>
                                        </div>
                                    );
                            }
                        })}
                    </div>
                </div>
            )}
            
            {error && <div className="p-3 text-sm text-red-700 bg-red-100 rounded-md text-center">{error}</div>}

            <div className="flex justify-end pt-4">
                <button type="button" onClick={() => setPage('dashboard')} className="bg-gray-200 text-gray-800 py-2 px-6 rounded-md mr-4 hover:bg-gray-300">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="bg-navy-700 text-white py-2 px-8 rounded-md hover:bg-navy-800 disabled:bg-navy-400 font-semibold">
                    {isSubmitting ? 'Creating Order...' : 'Create Order'}
                </button>
            </div>
        </form>
    );
};