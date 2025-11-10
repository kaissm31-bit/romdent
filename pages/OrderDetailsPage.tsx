import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/mockApi';
import { Order, Doctor, OrderStatus, OrderPriority, Role, ScanType, UploadedFile, CTScanGoal, OrthodonticsOption, PaymentType } from '../types';
import { FileIcon, AddIcon, EditIcon, TrashIcon, ImageIcon, PdfIcon, PhoneIcon, MailIcon } from '../components/icons/IconComponents';
import { TeethDiagram } from '../components/TeethDiagram';
import { notificationService } from '../services/notificationService';
import { smsService } from '../services/smsService';
import { formatDateToDDMMYYYY, formatDateTimeToDDMMYYYYHHMM, isValidDDMMYYYY, convertDDMMYYYYtoYYYYMMDD, convertYYYYMMDDtoDDMMYYYY } from '../utils/dateUtils';
import { DateInput } from '../components/DateInput';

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
        case OrderPriority.HIGH: return 'text-red-600';
        case OrderPriority.MEDIUM: return 'text-yellow-600';
        case OrderPriority.LOW: return 'text-green-600';
        default: return 'text-gray-600';
    }
};

const isImage = (fileName: string) => /\.(jpe?g|png|gif|bmp|webp|svg|tiff|ico)$/i.test(fileName);
const isDicom = (fileName: string) => /\.(dcm|dicom)$/i.test(fileName);

// Helper function to get an icon based on file type
const getFileIcon = (fileName: string): React.ReactElement => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    const iconProps = { className: "w-4 h-4 mr-3 flex-shrink-0 text-gray-500" };
    if (isImage(fileName)) {
        return <ImageIcon {...iconProps} />;
    }
    switch (extension) {
        case 'pdf':
            return <PdfIcon {...iconProps} />;
        case 'dcm':
        case 'dicom':
            return <FileIcon {...iconProps} />; // Could be a custom DicomIcon
        default:
            return <FileIcon {...iconProps} />;
    }
};

// Simple seeded "random" generator for file size simulation
const getSimulatedFileSize = (fileName: string): string => {
    let hash = 0;
    for (let i = 0; i < fileName.length; i++) {
        const char = fileName.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0; // Convert to 32bit integer
    }
    
    const extension = fileName.split('.').pop()?.toLowerCase();
    let sizeInKb = Math.abs(hash % 5000) + 50; // Base size 50KB to 5MB

    if (extension === 'dcm' || extension === 'dicom') {
        sizeInKb = Math.abs(hash % 25000) + 5000; // DICOM files are larger: 5MB to 30MB
    } else if (extension === 'pdf') {
         sizeInKb = Math.abs(hash % 4000) + 200; // PDFs: 200KB to 4.2MB
    }

    if (sizeInKb > 1024) {
        return `${(sizeInKb / 1024).toFixed(1)} MB`;
    }
    return `${Math.round(sizeInKb)} KB`;
};


const FilePreviewModal: React.FC<{ file: UploadedFile; onClose: () => void; patientName: string; }> = ({ file, onClose, patientName }) => {
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    const { fileName, scanType } = file;

    // Effect for non-image files to simulate loading
    useEffect(() => {
        if (!isImage(fileName)) {
            const timer = setTimeout(() => setIsLoading(false), 500);
            return () => clearTimeout(timer);
        }
    }, [fileName]);

    const renderContent = () => {
        if (hasError) {
            return <div className="text-red-600 bg-red-100 p-4 rounded-md">Failed to load image preview.</div>;
        }

        if (isImage(fileName)) {
            return (
                <img
                    src={`https://placehold.co/800x600?text=${encodeURIComponent(fileName)}`}
                    alt={`Preview of ${fileName}`}
                    className="max-w-full max-h-[70vh] object-contain"
                    onLoad={() => setIsLoading(false)}
                    onError={() => { setIsLoading(false); setHasError(true); }}
                    style={{ display: isLoading ? 'none' : 'block' }}
                />
            );
        }

        if (isDicom(fileName)) {
            return (
                <div className="w-full bg-black text-white rounded-lg p-4 flex flex-col items-center">
                    <div className="w-full text-left text-xs mb-2">
                        <p><span className="font-semibold text-gray-400">Patient:</span> {patientName}</p>
                        <p><span className="font-semibold text-gray-400">File:</span> {fileName}</p>
                        <p><span className="font-semibold text-gray-400">Scan Type:</span> {scanType}</p>
                    </div>
                    <div className="w-[512px] h-[512px] bg-gray-800 flex items-center justify-center border border-gray-600">
                        <p className="text-gray-500">DICOM Image Placeholder</p>
                    </div>
                </div>
            );
        }

        return <p>Preview is not available for this file type.</p>;
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-4xl" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center border-b pb-3 mb-4">
                    <h2 className="text-xl font-bold text-navy-800 truncate" title={fileName}>Preview: {fileName}</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl font-bold">&times;</button>
                </div>
                <div className="flex items-center justify-center min-h-[200px]">
                    {isLoading && (
                        <div className="flex flex-col items-center justify-center text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-700 mb-4"></div>
                            <p className="text-gray-600">Loading preview...</p>
                        </div>
                    )}
                    {/* Always render content for images to allow preloading. For others, only render when not loading */}
                    {isImage(fileName) ? renderContent() : !isLoading && renderContent()}
                </div>
            </div>
        </div>
    );
};

const FileUploadModal: React.FC<{
    order: Order;
    onClose: () => void;
    onUploadSuccess: (updatedOrder: Order) => void;
}> = ({ order, onClose, onUploadSuccess }) => {
    const { user } = useAuth();
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [selectedScanType, setSelectedScanType] = useState<ScanType | ''>(order.scanType.length > 0 ? order.scanType[0] : '');
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !selectedFile || !selectedScanType) {
            setError('Please select a file and a scan type.');
            return;
        }

        setIsUploading(true);
        setError('');

        try {
            const updatedOrder = await api.addFileToOrder(user, order.orderId, {
                fileName: selectedFile.name,
                fileUrl: `mock-storage/${selectedFile.name}`, // Simulated URL
                scanType: selectedScanType,
            });
            onUploadSuccess(updatedOrder);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'File upload failed.');
        } finally {
            setIsUploading(false);
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-lg">
                <h2 className="text-2xl font-bold text-navy-800 mb-6">Add File to Order #{order.orderId}</h2>
                <form onSubmit={handleSubmit}>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Associate file with scan type:</label>
                             <select
                                value={selectedScanType}
                                onChange={e => setSelectedScanType(e.target.value as ScanType)}
                                required
                                className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-navy-500 focus:border-navy-500"
                            >
                                {order.scanType.map(st => <option key={st} value={st}>{st}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Select file:</label>
                            <input
                                type="file"
                                onChange={e => setSelectedFile(e.target.files ? e.target.files[0] : null)}
                                required
                                className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-navy-50 file:text-navy-700 hover:file:bg-navy-100"
                            />
                        </div>
                    </div>
                    {error && <p className="text-red-500 text-sm mt-4 text-center">{error}</p>}
                    <div className="flex justify-end mt-6">
                        <button type="button" onClick={onClose} className="bg-gray-200 text-gray-700 py-2 px-4 rounded-md mr-3 hover:bg-gray-300">Cancel</button>
                        <button type="submit" disabled={isUploading || !selectedFile || !selectedScanType} className="bg-navy-700 text-white py-2 px-6 rounded-md hover:bg-navy-800 disabled:bg-navy-400">
                            {isUploading ? 'Uploading...' : 'Upload File'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const scanTypeGroups = [ { name: 'General Scans', types: [ScanType.PANORAMIC, ScanType.PERIAPICAL_SURVEY, ScanType.STATUS_PARAL_TECH] }, { name: 'Periapical & Bite-wing', types: [ScanType.INDIVIDUAL_PERIAPICALS, ScanType.BITE_WINGS_X2, ScanType.BITE_WINGS_X4] }, { name: 'Orthodontic & Cephalometric', types: [ScanType.ORTHODONTICS, ScanType.CPL_PA, ScanType.CPL_LAT] }, { name: 'Advanced Imaging', types: [ScanType.CT, ScanType.TMJ] }];
const ctScanGoals = Object.values(CTScanGoal);
const orthodonticsPackageOptions = Object.values(OrthodonticsOption);


const EditOrderModal: React.FC<{
    order: Order;
    doctors: Doctor[];
    onClose: () => void;
    onUpdateSuccess: (updatedOrder: Order) => void;
}> = ({ order, doctors, onClose, onUpdateSuccess }) => {
    const { user } = useAuth();
    const [patientName, setPatientName] = useState(order.patientName);
    const [patientId, setPatientId] = useState(order.patientId);
    const [dob, setDob] = useState(convertYYYYMMDDtoDDMMYYYY(order.dob));
    const [phone, setPhone] = useState(order.phone || '');
    const [email, setEmail] = useState(order.email || '');
    const [scanTypes, setScanTypes] = useState<ScanType[]>(order.scanType);
    const [priority, setPriority] = useState<OrderPriority>(order.priority);
    const [notes, setNotes] = useState(order.notes || '');
    const [selectedDoctorId, setSelectedDoctorId] = useState(order.doctorId || '');
    const [isExternalDoctor, setIsExternalDoctor] = useState(!!order.externalDoctorName);
    const [externalDoctorName, setExternalDoctorName] = useState(order.externalDoctorName || '');
    const [periapicalTeeth, setPeriapicalTeeth] = useState<number[]>(order.periapicalDetails?.selectedTeeth || []);
    const [ctTeeth, setCtTeeth] = useState<number[]>(order.ctDetails?.selectedTeeth || []);
    const [ctGoals, setCtGoals] = useState<CTScanGoal[]>(order.ctDetails?.goals || []);
    const [sliceThickness, setSliceThickness] = useState(order.ctDetails?.sliceThickness || '');
    const [orthoOptions, setOrthoOptions] = useState<OrthodonticsOption[]>(order.orthodonticsDetails?.options || []);
    const [paymentType, setPaymentType] = useState<PaymentType>(order.paymentType || PaymentType.CASH);
    const [paidInCash, setPaidInCash] = useState<number | ''>(order.paidInCash ?? '');
    const [paidByCredit, setPaidByCredit] = useState<number | ''>(order.paidByCredit ?? '');
    const [appointmentDate, setAppointmentDate] = useState(order.appointmentDate ? order.appointmentDate.split('T')[0] : '');
    const [appointmentTime, setAppointmentTime] = useState(order.appointmentDate ? new Date(order.appointmentDate).toTimeString().substring(0, 5) : '');

    
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    
    const handleScanTypeToggle = (toggledType: ScanType) => {
        setScanTypes(prev => prev.includes(toggledType) ? prev.filter(st => st !== toggledType) : [...prev, toggledType]);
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

    const validateForm = () => {
        const newErrors: Record<string, string> = {};
        if (!patientName.trim()) newErrors.patientName = 'Patient name is required.';
        if (!patientId.trim()) newErrors.patientId = 'Patient ID is required.';
        if (!dob.trim()) {
            newErrors.dob = 'Date of birth is required.';
        } else if (!isValidDDMMYYYY(dob.trim())) {
            newErrors.dob = 'Please enter a valid date in DD/MM/YYYY format.';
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
        if (!user) return;
        
        setError('');
        if (!validateForm()) {
            setError('Please correct the errors before submitting.');
            return;
        }

        setIsSubmitting(true);

        try {
            const totalPaid = (Number(paidInCash) || 0) + (Number(paidByCredit) || 0);
            
            let finalAppointmentDate: string | undefined = undefined;
            if (appointmentDate && appointmentTime) {
                finalAppointmentDate = new Date(`${appointmentDate}T${appointmentTime}`).toISOString();
            }

            const orderPayload: Partial<Omit<Order, 'orderId'| 'dateCreated' | 'uploadedFiles'>> = {
                patientName, patientId, dob: convertDDMMYYYYtoYYYYMMDD(dob.trim()), phone, email, scanType: scanTypes, priority, notes,
                doctorId: isExternalDoctor ? undefined : selectedDoctorId,
                externalDoctorName: isExternalDoctor ? externalDoctorName : undefined,
                paymentType: totalPaid > 0 ? paymentType : undefined,
                paidInCash: paidInCash ? Number(paidInCash) : undefined,
                paidByCredit: paidByCredit ? Number(paidByCredit) : undefined,
                appointmentDate: finalAppointmentDate,
                ctDetails: scanTypes.includes(ScanType.CT) ? { goals: ctGoals, sliceThickness: sliceThickness || undefined, selectedTeeth: ctTeeth.length > 0 ? ctTeeth : undefined } : undefined,
                orthodonticsDetails: scanTypes.includes(ScanType.ORTHODONTICS) ? { options: orthoOptions } : undefined,
                periapicalDetails: scanTypes.includes(ScanType.INDIVIDUAL_PERIAPICALS) && periapicalTeeth.length > 0 ? { selectedTeeth: periapicalTeeth } : undefined,
            };

            const updatedOrder = await api.updateOrder(user, order.orderId, orderPayload);
            onUpdateSuccess(updatedOrder);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to update order.');
        } finally {
            setIsSubmitting(false);
        }
    };
    
    return (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit} className="flex flex-col h-full">
                    <div className="p-6 border-b">
                        <h2 className="text-2xl font-bold text-navy-800">Edit Order #{order.orderId}</h2>
                    </div>
                    <div className="p-6 flex-grow overflow-y-auto" style={{ maxHeight: '75vh' }}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold text-navy-700 border-b pb-2">Patient Information</h3>
                                <div><label className="block text-sm font-medium text-gray-700">Patient Full Name</label><input type="text" value={patientName} onChange={e => setPatientName(e.target.value)} required className={`mt-1 block w-full border rounded-md shadow-sm p-2 ${errors.patientName ? 'border-red-500' : 'border-gray-300'}`}/> {errors.patientName && <p className="text-red-500 text-xs mt-1">{errors.patientName}</p>}</div>
                                <div><label className="block text-sm font-medium text-gray-700">Patient ID</label><input type="text" value={patientId} onChange={e => setPatientId(e.target.value)} required className={`mt-1 block w-full border rounded-md shadow-sm p-2 ${errors.patientId ? 'border-red-500' : 'border-gray-300'}`}/>{errors.patientId && <p className="text-red-500 text-xs mt-1">{errors.patientId}</p>}</div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
                                    <DateInput value={dob} onChange={setDob} error={!!errors.dob} className="mt-1" />
                                    {errors.dob && <p className="text-red-500 text-xs mt-1">{errors.dob}</p>}
                                </div>
                                <div><label className="block text-sm font-medium text-gray-700">Phone Number (Optional)</label><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"/></div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Email Address (Optional)</label>
                                    <input type="email" value={email} onChange={handleEmailChange} className={`mt-1 block w-full border rounded-md shadow-sm p-2 ${errors.email ? 'border-red-500' : 'border-gray-300'}`}/>
                                    {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                                </div>
                            </div>
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold text-navy-700 border-b pb-2">Order & Payment Details</h3>
                                <div><label className="block text-sm font-medium text-gray-700">Referring Doctor</label><select value={selectedDoctorId} onChange={e => setSelectedDoctorId(e.target.value)} required disabled={isExternalDoctor} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 disabled:bg-gray-200"><option value="">Select a doctor...</option>{doctors.map(d => <option key={d.doctorId} value={d.doctorId}>{d.name}</option>)}</select></div>
                                <div className="flex items-center"><input type="checkbox" id="edit-external-doctor" checked={isExternalDoctor} onChange={e => setIsExternalDoctor(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-navy-600"/><label htmlFor="edit-external-doctor" className="ml-2 block text-sm text-gray-900">Referring doctor is not in this list</label></div>
                                {isExternalDoctor && <div><label className="block text-sm font-medium text-gray-700">External Doctor's Name</label><input type="text" value={externalDoctorName} onChange={e => setExternalDoctorName(e.target.value)} required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"/></div>}
                                
                                { user?.role !== Role.DOCTOR &&
                                  <>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Payment Type</label>
                                        <select value={paymentType} onChange={e => setPaymentType(e.target.value as PaymentType)} className="mt-1 block w-full border border-gray-300 bg-white rounded-md shadow-sm p-2 focus:outline-none focus:ring-navy-500 focus:border-navy-500">
                                            {Object.values(PaymentType).map(type => (<option key={type} value={type}>{type}</option>))}
                                        </select>
                                    </div>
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
                                  </>
                                }

                                <div><label className="block text-sm font-medium text-gray-700">Order Priority</label><select value={priority} onChange={e => setPriority(e.target.value as OrderPriority)} required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"><option value={OrderPriority.LOW}>Low</option><option value={OrderPriority.MEDIUM}>Medium</option><option value={OrderPriority.HIGH}>High</option></select></div>
                                
                                <div><label className="block text-sm font-medium text-gray-700">Appointment Date</label><input type="date" value={appointmentDate} onChange={e => setAppointmentDate(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"/></div>
                                <div><label className="block text-sm font-medium text-gray-700">Appointment Time</label><input type="time" value={appointmentTime} onChange={e => setAppointmentTime(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"/></div>

                                <div><label className="block text-sm font-medium text-gray-700 mb-2">Notes (Optional)</label><textarea value={notes} onChange={e => setNotes(e.target.value)} rows={1} className="block w-full border border-gray-300 rounded-md shadow-sm p-2"></textarea></div>
                            </div>
                        </div>
                        <div className="mt-6 pt-5 border-t">
                            <h3 className="text-lg font-semibold text-navy-700 mb-4">Select Scan Type(s)</h3>
                            <div className="space-y-4">
                                {scanTypeGroups.map(group => (<div key={group.name}><h4 className="text-md font-medium text-gray-600 mb-2">{group.name}</h4><div className="flex flex-wrap gap-2">{group.types.map(st => (<button type="button" key={st} onClick={() => handleScanTypeToggle(st)} className={`px-3 py-1.5 text-sm font-medium rounded-md shadow-sm ${scanTypes.includes(st) ? 'bg-navy-700 text-white' : 'bg-gray-200 hover:bg-gray-300'}`}>{st}</button>))}</div></div>))}
                            </div>
                        </div>
                    </div>
                    <div className="bg-gray-50 px-6 py-4 flex justify-between items-center">
                        <div className="text-red-500 text-sm">{error}</div>
                        <div className="ml-auto">
                            <button type="button" onClick={onClose} className="bg-gray-200 text-gray-700 py-2 px-4 rounded-md mr-3 hover:bg-gray-300">Cancel</button>
                            <button type="submit" disabled={isSubmitting} className="bg-navy-700 text-white py-2 px-6 rounded-md hover:bg-navy-800 disabled:bg-navy-400">{isSubmitting ? 'Saving...' : 'Save Changes'}</button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

const EditFileModal: React.FC<{
    order: Order;
    file: UploadedFile;
    onClose: () => void;
    onUpdateSuccess: (updatedOrder: Order) => void;
}> = ({ order, file, onClose, onUpdateSuccess }) => {
    const { user } = useAuth();
    const [selectedScanType, setSelectedScanType] = useState<ScanType>(file.scanType);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !selectedScanType) {
            setError('Please select a scan type.');
            return;
        }

        if (selectedScanType === file.scanType) {
            onClose(); // No change, just close
            return;
        }

        setIsSubmitting(true);
        setError('');

        try {
            const updatedOrder = await api.updateFileScanType(user, order.orderId, file.fileId, selectedScanType);
            onUpdateSuccess(updatedOrder);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'File update failed.');
        } finally {
            setIsSubmitting(false);
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-lg">
                <h2 className="text-2xl font-bold text-navy-800 mb-6">Edit File Scan Type</h2>
                <form onSubmit={handleSubmit}>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-500">File Name</label>
                            <p className="mt-1 text-sm text-gray-900 font-medium">{file.fileName}</p>
                        </div>
                        <div>
                            <label htmlFor="scan-type-select" className="block text-sm font-medium text-gray-700 mb-1">
                                Change associated scan type to:
                            </label>
                             <select
                                id="scan-type-select"
                                value={selectedScanType}
                                onChange={e => setSelectedScanType(e.target.value as ScanType)}
                                required
                                className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-navy-500 focus:border-navy-500"
                            >
                                {order.scanType.map(st => <option key={st} value={st}>{st}</option>)}
                            </select>
                        </div>
                    </div>
                    {error && <p className="text-red-500 text-sm mt-4 text-center">{error}</p>}
                    <div className="flex justify-end mt-6">
                        <button type="button" onClick={onClose} className="bg-gray-200 text-gray-700 py-2 px-4 rounded-md mr-3 hover:bg-gray-300">Cancel</button>
                        <button type="submit" disabled={isSubmitting} className="bg-navy-700 text-white py-2 px-6 rounded-md hover:bg-navy-800 disabled:bg-navy-400">
                            {isSubmitting ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const DeleteConfirmationModal: React.FC<{
    order: Order;
    onClose: () => void;
    onConfirm: () => Promise<void>;
}> = ({ order, onClose, onConfirm }) => {
    const [isDeleting, setIsDeleting] = useState(false);

    const handleConfirm = async () => {
        setIsDeleting(true);
        await onConfirm();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
                <h2 className="text-2xl font-bold text-red-700 mb-4">Confirm Deletion</h2>
                <p className="text-gray-700 mb-6">
                    Are you sure you want to permanently delete the order for{' '}
                    <span className="font-semibold">{order.patientName}</span> (ID: {order.orderId})?
                    This action cannot be undone.
                </p>
                <div className="flex justify-end mt-6 space-x-4">
                    <button 
                        type="button" 
                        onClick={onClose} 
                        disabled={isDeleting}
                        className="bg-gray-200 text-gray-800 py-2 px-6 rounded-md hover:bg-gray-300 disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button 
                        type="submit" 
                        onClick={handleConfirm}
                        disabled={isDeleting} 
                        className="bg-red-600 text-white py-2 px-6 rounded-md hover:bg-red-700 disabled:bg-red-400"
                    >
                        {isDeleting ? 'Deleting...' : 'Delete Order'}
                    </button>
                </div>
            </div>
        </div>
    );
};

const ActionDropdown: React.FC<{ 
    icon: React.ReactElement<{ className?: string }>, 
    options: { label: string, onClick: () => void, disabled?: boolean }[] 
}> = ({ icon, options }) => {
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [ref]);

    return (
        <div className="relative inline-block text-left" ref={ref}>
            <button type="button" onClick={() => setIsOpen(!isOpen)} className="p-1 rounded-full text-navy-600 hover:bg-gray-200 hover:text-navy-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500">
                {React.cloneElement(icon, { className: "w-5 h-5" })}
            </button>
            {isOpen && (
                <div className="origin-top-right absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20">
                    <div className="py-1" role="menu" aria-orientation="vertical">
                        {options.map(option => (
                            <button
                                key={option.label}
                                onClick={(e) => { e.preventDefault(); option.onClick(); setIsOpen(false); }}
                                className={`text-gray-700 block w-full text-left px-4 py-2 text-sm ${option.disabled ? 'text-gray-400 cursor-not-allowed' : 'hover:bg-gray-100'}`}
                                role="menuitem"
                                disabled={option.disabled}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export const OrderDetailsPage: React.FC<{ 
    orderId: string; 
    onBack: () => void;
    onViewPatientHistory: (patientId: string, patientName: string) => void; 
}> = ({ orderId, onBack, onViewPatientHistory }) => {
    const { user } = useAuth();
    const [order, setOrder] = useState<Order | null>(null);
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [fileUploadModalOpen, setFileUploadModalOpen] = useState(false);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editingFile, setEditingFile] = useState<UploadedFile | null>(null);
    const [previewingFile, setPreviewingFile] = useState<UploadedFile | null>(null);
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

    type ModalType = 'completion' | 'files' | 'appointment' | 'custom' | null;
    type CommType = 'sms' | 'email' | null;
    type CommTarget = 'patient' | 'doctor';
    const [modalConfig, setModalConfig] = useState<{ type: ModalType; comm: CommType; target: CommTarget | null }>({ type: null, comm: null, target: null });

    const closeModal = () => setModalConfig({ type: null, comm: null, target: null });
    const openModal = (type: ModalType, comm: CommType, target: CommTarget) => setModalConfig({ type, comm, target });

    useEffect(() => {
        const fetchData = async () => {
            if (!user) return;
            setIsLoading(true);
            setError('');
            try {
                const [ordersData, doctorsData] = await Promise.all([
                    api.getOrders(user),
                    api.getDoctors(user)
                ]);
                const foundOrder = ordersData.find(o => o.orderId === orderId);
                if (foundOrder) {
                    setOrder(foundOrder);
                    setDoctors(doctorsData);
                } else {
                    setError('Order not found.');
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to fetch order details.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [orderId, user]);

    const getReferringDoctorName = (order: Order): string => {
        if (order.externalDoctorName) return `${order.externalDoctorName} (External)`;
        if (order.doctorId) return doctors.find(d => d.doctorId === order.doctorId)?.name || 'Unknown Doctor';
        return 'N/A';
    };

    const filesByScanType = useMemo(() => {
        if (!order?.uploadedFiles) return {};
        return order.uploadedFiles.reduce((acc, file) => {
            (acc[file.scanType] = acc[file.scanType] || []).push(file);
            return acc;
        }, {} as Record<ScanType, UploadedFile[]>);
    }, [order]);
    
    const referringDoctor = useMemo(() => {
        if (!order?.doctorId) return null;
        return doctors.find(d => d.doctorId === order.doctorId);
    }, [order?.doctorId, doctors]);
    
    const canUpdate = user?.role === Role.ADMIN || user?.role === Role.SECRETARY;

    const handleStatusChange = async (newStatus: OrderStatus) => {
        if (!user || !canUpdate || !order) return;

        if (newStatus === OrderStatus.COMPLETED) {
            const uploadedScans = new Set(order.uploadedFiles?.map(f => f.scanType) || []);
            const requiredScans = order.scanType;
            const missingScans = requiredScans.filter(scan => !uploadedScans.has(scan));
            
            if (missingScans.length > 0) {
                alert(`Cannot complete order. Please upload files for the following scan types:\n- ${missingScans.join('\n- ')}`);
                return;
            }
        }

        setIsUpdatingStatus(true);
        const originalOrder = { ...order };
        setOrder(prevOrder => prevOrder ? { ...prevOrder, status: newStatus, dateCompleted: newStatus === OrderStatus.COMPLETED ? new Date().toISOString() : null } : null);

        try {
            const updatedOrder = await api.updateOrderStatus(user, order.orderId, newStatus);
            
            if (newStatus === OrderStatus.COMPLETED) {
                let alertMessage = 'Order completed.';
                const doctor = doctors.find(d => d.doctorId === updatedOrder.doctorId);
                if (doctor) {
                    try {
                        await notificationService.sendOrderCompletionEmail(doctor, updatedOrder);
                        alertMessage += ` A notification email has been sent to ${doctor.name}.`;
                    } catch (emailError) {
                        console.error("Failed to send notification email:", emailError);
                        alertMessage += ` Failed to send notification email to ${doctor.name}.`;
                    }
                }
                
                try {
                    const smsResult = await smsService.sendOrderCompletionSms(updatedOrder);
                    if (smsResult.success) {
                        alertMessage += ' An SMS has been sent to the patient.';
                    } else {
                        alertMessage += ` Could not send SMS to patient: ${smsResult.message}`;
                    }
                } catch (smsError) {
                    console.error("Failed to send SMS:", smsError);
                    alertMessage += ' Failed to send SMS to the patient.';
                }
                alert(alertMessage);
            }
            setOrder(updatedOrder);
        } catch (error) {
            console.error("Failed to update status:", error);
            setOrder(originalOrder);
            alert("Failed to update order status. Please try again.");
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    const handleUploadSuccess = async (updatedOrderWithNewFile: Order) => {
        const requiredScans = new Set(updatedOrderWithNewFile.scanType);
        const uploadedScans = new Set(updatedOrderWithNewFile.uploadedFiles?.map(f => f.scanType) || []);
        const allFilesUploaded = [...requiredScans].every(scan => uploadedScans.has(scan));

        if (allFilesUploaded && updatedOrderWithNewFile.status !== OrderStatus.COMPLETED && user) {
            try {
                const completedOrder = await api.updateOrderStatus(user, updatedOrderWithNewFile.orderId, OrderStatus.COMPLETED);
                
                let alertMessage = 'All required files have been uploaded. The order is now complete.';
                
                const doctor = doctors.find(d => d.doctorId === completedOrder.doctorId);
                if (doctor) {
                    await notificationService.sendOrderCompletionEmail(doctor, completedOrder);
                    alertMessage += ` A notification email has been sent to ${doctor.name}.`;
                }

                const smsResult = await smsService.sendOrderCompletionSms(completedOrder);
                if (smsResult.success) {
                    alertMessage += ' An SMS has been sent to the patient.';
                } else {
                    alertMessage += ` Patient SMS not sent: ${smsResult.message}`;
                }

                alert(`${alertMessage} Returning to the dashboard.`);
                onBack(); 
            } catch (statusUpdateError) {
                console.error("Failed to automatically update order status:", statusUpdateError);
                setOrder(updatedOrderWithNewFile);
                alert("File uploaded successfully, but failed to automatically complete the order. Please update the status manually.");
            }
        } else {
            setOrder(updatedOrderWithNewFile);
        }
    };

    const handleUpdateSuccess = (updatedOrder: Order) => {
        setOrder(updatedOrder);
    };

    const handleDeleteOrder = async () => {
        if (!user || !order) return;
        try {
            await api.deleteOrder(user, order.orderId);
            alert('Order successfully deleted.');
            onBack();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to delete order.');
            setIsDeleteConfirmOpen(false);
        }
    };
    
    // --- Notification Modal Components ---

    const ConfirmationModal: React.FC<{
        title: string;
        message: string;
        onConfirm: () => Promise<void>;
        onClose: () => void;
    }> = ({ title, message, onConfirm, onClose }) => {
        const [isSending, setIsSending] = useState(false);
        const handleConfirm = async () => {
            setIsSending(true);
            await onConfirm();
            setIsSending(false);
        };
        return (
            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
                    <h2 className="text-xl font-bold text-navy-800 mb-4">{title}</h2>
                    <div className="bg-gray-100 p-4 rounded-md border border-gray-200 mb-6">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{message}</p>
                    </div>
                    <div className="flex justify-end space-x-4">
                        <button onClick={onClose} disabled={isSending} className="bg-gray-200 text-gray-800 py-2 px-6 rounded-md hover:bg-gray-300 disabled:opacity-50">Cancel</button>
                        <button onClick={handleConfirm} disabled={isSending} className="bg-navy-700 text-white py-2 px-6 rounded-md hover:bg-navy-800 disabled:bg-navy-400">
                            {isSending ? 'Sending...' : 'Confirm & Send'}
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    const AppointmentModal: React.FC<{
        commType: 'sms' | 'email';
        onSend: (dateTime: string) => Promise<void>;
        onClose: () => void;
    }> = ({ commType, onSend, onClose }) => {
        const [date, setDate] = useState('');
        const [time, setTime] = useState('');
        const [isSending, setIsSending] = useState(false);
        const handleSend = async () => {
            if (!date || !time) { alert('Please select both a date and a time.'); return; }
            setIsSending(true);
            const formattedDate = new Date(date + 'T' + time).toLocaleString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
            await onSend(formattedDate);
            setIsSending(false);
        };
        return (
            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
                    <h2 className="text-xl font-bold text-navy-800 mb-4">Send Appointment Reminder via {commType.toUpperCase()}</h2>
                    <div className="space-y-4">
                        <div><label className="block text-sm font-medium text-gray-700">Appointment Date</label><input type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"/></div>
                        <div><label className="block text-sm font-medium text-gray-700">Appointment Time</label><input type="time" value={time} onChange={e => setTime(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"/></div>
                    </div>
                    <div className="flex justify-end space-x-4 mt-6">
                        <button onClick={onClose} disabled={isSending} className="bg-gray-200 text-gray-800 py-2 px-6 rounded-md hover:bg-gray-300 disabled:opacity-50">Cancel</button>
                        <button onClick={handleSend} disabled={isSending || !date || !time} className="bg-navy-700 text-white py-2 px-6 rounded-md hover:bg-navy-800 disabled:bg-navy-400">{isSending ? 'Sending...' : 'Send Reminder'}</button>
                    </div>
                </div>
            </div>
        );
    };

    const CustomMessageModal: React.FC<{
        commType: 'sms' | 'email';
        onSend: (subjectOrMessage: string, body?: string) => Promise<void>;
        onClose: () => void;
    }> = ({ commType, onSend, onClose }) => {
        const [subject, setSubject] = useState('');
        const [body, setBody] = useState('');
        const [isSending, setIsSending] = useState(false);
        const handleSend = async () => {
            if (commType === 'email' && (!subject.trim() || !body.trim())) { alert('Please provide a subject and a message body.'); return; }
            if (commType === 'sms' && !body.trim()) { alert('Please enter a message.'); return; }
            setIsSending(true);
            await onSend(subject, body);
            setIsSending(false);
        };
        return (
            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
                    <h2 className="text-xl font-bold text-navy-800 mb-4">Send Custom {commType === 'sms' ? 'SMS' : 'Email'}</h2>
                    <div className="space-y-4">
                        {commType === 'email' && (
                            <div><label className="block text-sm font-medium text-gray-700">Subject</label><input type="text" value={subject} onChange={e => setSubject(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"/></div>
                        )}
                        <div><label className="block text-sm font-medium text-gray-700">Message</label><textarea value={body} onChange={e => setBody(e.target.value)} rows={5} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"></textarea></div>
                    </div>
                    <div className="flex justify-end space-x-4 mt-6">
                        <button onClick={onClose} disabled={isSending} className="bg-gray-200 text-gray-800 py-2 px-6 rounded-md hover:bg-gray-300 disabled:opacity-50">Cancel</button>
                        <button onClick={handleSend} disabled={isSending} className="bg-navy-700 text-white py-2 px-6 rounded-md hover:bg-navy-800 disabled:bg-navy-400">{isSending ? 'Sending...' : 'Send Message'}</button>
                    </div>
                </div>
            </div>
        );
    };

    // --- Main Component Render ---
    if (isLoading) return <div className="p-8 text-center">Loading order details...</div>;
    if (error) return <div className="p-8 text-center text-red-500">{error} <button onClick={onBack} className="text-blue-600 underline">Go Back</button></div>;
    if (!order) return <div className="p-8 text-center">No order data available. <button onClick={onBack} className="text-blue-600 underline">Go Back</button></div>;
    
    const totalPaid = (order.paidInCash || 0) + (order.paidByCredit || 0);
    
    const smsOptions = [
        { label: 'Completion Notification', onClick: () => openModal('completion', 'sms', 'patient'), disabled: order.status !== OrderStatus.COMPLETED },
        { label: 'Send Files Link', onClick: () => openModal('files', 'sms', 'patient'), disabled: !order.uploadedFiles || order.uploadedFiles.length === 0 },
        { label: 'Appointment Reminder', onClick: () => openModal('appointment', 'sms', 'patient') },
        { label: 'Custom Message', onClick: () => openModal('custom', 'sms', 'patient') },
    ];

    const emailOptions = [
        { label: 'Completion Notification', onClick: () => openModal('completion', 'email', 'patient'), disabled: order.status !== OrderStatus.COMPLETED },
        { label: 'Send Files', onClick: () => openModal('files', 'email', 'patient'), disabled: !order.uploadedFiles || order.uploadedFiles.length === 0 },
        { label: 'Appointment Reminder', onClick: () => openModal('appointment', 'email', 'patient') },
        { label: 'Custom Message', onClick: () => openModal('custom', 'email', 'patient') },
    ];

    const doctorEmailOptions = [
        { label: 'Send Completion Notification', onClick: () => openModal('completion', 'email', 'doctor'), disabled: order.status !== OrderStatus.COMPLETED },
        { label: 'Send Files', onClick: () => openModal('files', 'email', 'doctor'), disabled: !order.uploadedFiles || order.uploadedFiles.length === 0 },
    ];
    
    // --- Render Logic for Modals ---
    const renderModal = () => {
        const { type, comm, target } = modalConfig;
        if (!type || !comm || !target) return null;

        const handleSendCompletion = async () => {
            try {
                if (comm === 'sms') { // SMS is only for patients
                    await smsService.sendOrderCompletionSms(order);
                } else if (comm === 'email') {
                    if (target === 'patient') {
                        await notificationService.sendOrderCompletionEmailToPatient(order);
                    } else if (target === 'doctor' && referringDoctor) {
                        await notificationService.sendOrderCompletionEmail(referringDoctor, order);
                    }
                }
                alert(`${comm.toUpperCase()} sent successfully to the ${target}!`);
                closeModal();
            } catch (e) { alert(`Failed to send ${comm}.`); }
        };

        const handleSendFiles = async () => {
            try {
                if (comm === 'sms') { // SMS is only for patients
                    await smsService.sendFilesLinkSms(order);
                } else if (comm === 'email') {
                    if (target === 'patient') {
                        await notificationService.sendFilesLinkEmail(order);
                    } else if (target === 'doctor' && referringDoctor) {
                        await notificationService.sendFilesLinkEmailToDoctor(referringDoctor, order);
                    }
                }
                alert(`Files ${comm.toUpperCase()} sent successfully to the ${target}!`);
                closeModal();
            } catch (e) { alert(`Failed to send ${comm}.`); }
        };
        
        const handleSendAppointment = async (dateTime: string) => {
            if (target !== 'patient') return;
            try {
                if (comm === 'sms') await smsService.sendAppointmentReminderSms(order, dateTime);
                else await notificationService.sendAppointmentReminderEmail(order, dateTime);
                alert(`${comm.toUpperCase()} sent successfully!`);
                closeModal();
            } catch(e) { alert(`Failed to send ${comm}.`); }
        };

        const handleSendCustom = async (subject: string, body?: string) => {
            if (target !== 'patient') return;
            try {
                if (comm === 'sms') await smsService.sendCustomSms(order, body || subject);
                else await notificationService.sendCustomEmail(order, subject, body || '');
                alert(`${comm.toUpperCase()} sent successfully!`);
                closeModal();
            } catch(e) { alert(`Failed to send ${comm}.`); }
        };

        if (type === 'completion' || type === 'files') {
            const isCompletion = type === 'completion';
            const title = `Confirm ${isCompletion ? 'Completion' : 'Files'} Notification via ${comm.toUpperCase()} to ${target}`;
            const recipientName = target === 'patient' ? order.patientName : (referringDoctor?.name || 'Doctor');
            let message = '';

            if (comm === 'sms' && target === 'patient') {
                 const mockDownloadLink = `https://romdent.clinic/d/${order.orderId.substring(0, 8)}`;
                 message = isCompletion 
                    ? `Good news from Romdent Clinic! Your imaging order for ${order.patientName} is complete. You can securely view and download your files here: ${mockDownloadLink}`
                    : `Here are the files for your recent scan at Romdent Clinic. You can securely download them here: ${mockDownloadLink}`;
            } else if (comm === 'email') {
                 if (target === 'patient') {
                    message = isCompletion
                        ? `Subject: [COMPLETED] Your Romdent Clinic Order for ${order.patientName}\n\nDear ${order.patientName},\n\nYour imaging order is now complete.`
                        : `Subject: Your Files from Romdent Clinic\n\nDear ${order.patientName},\n\nAs requested, here is a link to your files.`;
                 } else if (target === 'doctor') {
                    message = isCompletion
                        ? `Subject: [COMPLETED] Order #${order.orderId} for patient ${order.patientName}\n\nDear ${recipientName},\n\nWe are pleased to inform you that your order for patient "${order.patientName}" is now complete.`
                        : `Subject: Files for Patient: ${order.patientName} (Order #${order.orderId})\n\nDear ${recipientName},\n\nAs requested, here are the files for your patient, ${order.patientName}.`;
                 }
            }
            
            return <ConfirmationModal title={title} message={message} onConfirm={isCompletion ? handleSendCompletion : handleSendFiles} onClose={closeModal} />;
        }
        if (type === 'appointment' && target === 'patient') return <AppointmentModal commType={comm as 'sms' | 'email'} onSend={handleSendAppointment} onClose={closeModal} />;
        if (type === 'custom' && target === 'patient') return <CustomMessageModal commType={comm as 'sms' | 'email'} onSend={handleSendCustom} onClose={closeModal} />;
        return null;
    };


    return (
        <div className="p-6">
            <div className="max-w-7xl mx-auto">
                <div className="mb-6 flex justify-between items-start">
                    <div>
                         <button 
                            onClick={onBack} 
                            className="flex items-center bg-white text-navy-700 border border-gray-300 rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-gray-50 transition-colors shadow-sm mb-3"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                            </svg>
                            Back to Dashboard
                        </button>
                        <h1 className="text-3xl font-bold text-navy-800">
                            <button onClick={() => onViewPatientHistory(order.patientId, order.patientName)} className="hover:underline focus:outline-none">{order.patientName}</button>
                        </h1>
                        <p className="text-gray-500">Order ID: {order.orderId}</p>
                    </div>
                    {canUpdate && (
                         <div className="flex items-center space-x-2 flex-shrink-0 mt-2">
                            <button onClick={() => setEditModalOpen(true)} className="flex items-center bg-yellow-100 text-yellow-800 py-2 px-4 rounded-md hover:bg-yellow-200 transition-colors">
                                <EditIcon className="w-5 h-5 mr-2" />
                                Edit Order
                            </button>
                            {user?.role === Role.ADMIN && (
                                <button onClick={() => setIsDeleteConfirmOpen(true)} className="flex items-center bg-red-100 text-red-800 py-2 px-4 rounded-md hover:bg-red-200 transition-colors">
                                    <TrashIcon className="w-5 h-5 mr-2" />
                                    Delete Order
                                </button>
                            )}
                         </div>
                    )}
                </div>
                
                 <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                    <div className={`grid grid-cols-1 ${user?.role !== Role.DOCTOR ? 'md:grid-cols-2' : ''} gap-x-8`}>
                        <div className={`${user?.role === Role.DOCTOR ? 'col-span-2' : ''}`}>
                            <h2 className="text-xl font-semibold text-navy-700 mb-4 border-b pb-2">Patient & Order Summary</h2>
                            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
                                <div><dt className="font-medium text-gray-500">Patient ID</dt><dd className="text-gray-900">{order.patientId}</dd></div>
                                <div><dt className="font-medium text-gray-500">Date of Birth</dt><dd className="text-gray-900">{formatDateToDDMMYYYY(order.dob)}</dd></div>
                                <div>
                                    <dt className="font-medium text-gray-500">Phone</dt>
                                    <dd className="text-gray-900 flex items-center justify-between">
                                        <span>{order.phone || '--'}</span>
                                        {order.phone && canUpdate && <ActionDropdown icon={<PhoneIcon />} options={smsOptions} />}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="font-medium text-gray-500">Email</dt>
                                    <dd className="text-gray-900 flex items-center justify-between">
                                        <span>{order.email || '--'}</span>
                                        {order.email && canUpdate && <ActionDropdown icon={<MailIcon />} options={emailOptions} />}
                                    </dd>
                                </div>
                                <div><dt className="font-medium text-gray-500">Date Created</dt><dd className="text-gray-900">{formatDateToDDMMYYYY(order.dateCreated)}</dd></div>
                                <div><dt className="font-medium text-gray-500">Appointment</dt><dd className="text-gray-900 font-semibold">{formatDateTimeToDDMMYYYYHHMM(order.appointmentDate)}</dd></div>
                                <div>
                                    <dt className="font-medium text-gray-500">Status</dt>
                                    <dd>
                                        {canUpdate ? (
                                            <select
                                                value={order.status}
                                                onChange={(e) => handleStatusChange(e.target.value as OrderStatus)}
                                                disabled={isUpdatingStatus}
                                                className={`text-sm font-semibold rounded-md p-1 border-2 focus:outline-none focus:ring-2 focus:ring-navy-500 ${
                                                    order.status === OrderStatus.COMPLETED ? 'border-green-300 bg-green-100 text-green-800' :
                                                    order.status === OrderStatus.PROCESSING ? 'border-blue-300 bg-blue-100 text-blue-800' :
                                                    'border-yellow-300 bg-yellow-100 text-yellow-800'
                                                } disabled:opacity-70`}
                                            >
                                                <option value={OrderStatus.INCOMPLETE}>Incomplete</option>
                                                <option value={OrderStatus.PROCESSING}>Processing</option>
                                                <option value={OrderStatus.COMPLETED}>Completed</option>
                                            </select>
                                        ) : (
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(order.status)}`}>
                                                {order.status}
                                            </span>
                                        )}
                                        {isUpdatingStatus && <span className="ml-2 text-xs text-gray-500 animate-pulse">Updating...</span>}
                                    </dd>
                                </div>
                                <div><dt className="font-medium text-gray-500">Priority</dt><dd className={`font-bold ${getPriorityColor(order.priority)}`}>{order.priority}</dd></div>
                                {user?.role !== Role.DOCTOR && (
                                    <>
                                        <div><dt className="font-medium text-gray-500">Payment Type</dt><dd className="text-gray-900">{order.paymentType || '--'}</dd></div>
                                        <div><dt className="font-medium text-gray-500">Paid in Cash</dt><dd className="text-gray-900">{new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS' }).format(order.paidInCash || 0)}</dd></div>
                                        <div><dt className="font-medium text-gray-500">Paid by Credit</dt><dd className="text-gray-900">{new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS' }).format(order.paidByCredit || 0)}</dd></div>
                                        <div className="col-span-2"><dt className="font-medium text-gray-500">Total Paid</dt><dd className="text-gray-900 font-semibold text-base">{new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS' }).format(totalPaid)}</dd></div>
                                    </>
                                )}
                            </dl>
                        </div>
                        {user?.role !== Role.DOCTOR && (
                            <div className="mt-6 md:mt-0">
                                <h2 className="text-xl font-semibold text-navy-700 mb-4 border-b pb-2">Referring Doctor Details</h2>
                                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                                    <div className="sm:col-span-2"><dt className="font-medium text-gray-500">Name</dt><dd className="text-gray-900 font-semibold">{getReferringDoctorName(order)}</dd></div>
                                    {referringDoctor ? (
                                        <>
                                            <div><dt className="font-medium text-gray-500">Phone</dt><dd className="text-gray-900">{referringDoctor.phone}</dd></div>
                                            <div><dt className="font-medium text-gray-500">Clinic Phone</dt><dd className="text-gray-900">{referringDoctor.clinicPhone || '--'}</dd></div>
                                            <div className="sm:col-span-2">
                                                <dt className="font-medium text-gray-500">Email</dt>
                                                <dd className="text-gray-900 flex items-center justify-between">
                                                    <span>{referringDoctor.email}</span>
                                                    {referringDoctor.email && canUpdate && 
                                                        <ActionDropdown icon={<MailIcon />} options={doctorEmailOptions} />
                                                    }
                                                </dd>
                                            </div>
                                        </>
                                    ) : (
                                        <p className="text-gray-500 text-xs italic sm:col-span-2">No further contact details for external doctors.</p>
                                    )}
                                </dl>
                            </div>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white rounded-lg shadow-md p-6">
                            <h2 className="text-xl font-semibold text-navy-700 mb-4 border-b pb-2">Scan Details</h2>
                            <div className="space-y-6">
                                {order.scanType
                                    .sort((a, b) => Object.values(ScanType).indexOf(a) - Object.values(ScanType).indexOf(b))
                                    .map(scanType => (
                                        <div key={scanType} className="p-4 border rounded-lg bg-gray-50/50">
                                            <h3 className="text-lg font-semibold text-navy-700 mb-3">{scanType}</h3>
                                            {(() => {
                                                switch (scanType) {
                                                    case ScanType.ORTHODONTICS:
                                                        return order.orthodonticsDetails && order.orthodonticsDetails.options.length > 0 ? (
                                                            <ul className="list-disc list-inside text-gray-700 text-sm pl-2">
                                                                {order.orthodonticsDetails.options.map(opt => <li key={opt}>{opt}</li>)}
                                                            </ul>
                                                        ) : <p className="text-sm text-gray-500">No specific options were selected.</p>;

                                                    case ScanType.CT:
                                                        return order.ctDetails ? (
                                                            <div className="space-y-3">
                                                                {order.ctDetails.sliceThickness && <p className="text-sm"><span className="font-medium text-gray-600">Slice Thickness:</span> {order.ctDetails.sliceThickness}</p>}
                                                                {order.ctDetails.goals && order.ctDetails.goals.length > 0 && (
                                                                    <div>
                                                                        <h4 className="font-medium text-gray-600 text-sm">Goals:</h4>
                                                                        <ul className="list-disc list-inside text-gray-700 text-sm pl-5">
                                                                            {order.ctDetails.goals.map(goal => <li key={goal}>{goal}</li>)}
                                                                        </ul>
                                                                    </div>
                                                                )}
                                                                {order.ctDetails.selectedTeeth && order.ctDetails.selectedTeeth.length > 0 && (
                                                                    <div className="mt-4">
                                                                        <TeethDiagram selectedTeeth={order.ctDetails.selectedTeeth} readOnly title="Associated Teeth" />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : <p className="text-sm text-gray-500">No specific CT details were provided.</p>;

                                                    case ScanType.INDIVIDUAL_PERIAPICALS:
                                                        return order.periapicalDetails?.selectedTeeth && order.periapicalDetails.selectedTeeth.length > 0 ? (
                                                            <TeethDiagram selectedTeeth={order.periapicalDetails.selectedTeeth} readOnly title="Associated Teeth" />
                                                        ) : <p className="text-sm text-gray-500">No specific teeth were selected for this scan.</p>;

                                                    default:
                                                        return <p className="text-sm text-gray-500">No additional details are required for this scan type.</p>;
                                                }
                                            })()}
                                        </div>
                                    ))
                                }
                            </div>
                        </div>
                    </div>
                    <div className="space-y-6">
                         <div className="bg-white rounded-lg shadow-md p-6">
                            <h2 className="text-xl font-semibold text-navy-700 mb-4 border-b pb-2">Order Notes</h2>
                            <p className="text-sm text-gray-700 italic">{order.notes || 'No notes provided.'}</p>
                        </div>
                        <div className="bg-white rounded-lg shadow-md p-6">
                            <div className="flex justify-between items-center mb-4 border-b pb-2">
                                <h2 className="text-xl font-semibold text-navy-700">Attached Files</h2>
                                {canUpdate && (
                                    <button onClick={() => setFileUploadModalOpen(true)} className="flex items-center bg-navy-100 text-navy-700 py-1.5 px-3 rounded-md hover:bg-navy-200 transition-colors text-sm font-medium">
                                        <AddIcon className="w-4 h-4 mr-2" />
                                        Add File
                                    </button>
                                )}
                            </div>
                             {order.scanType.map(scan => (
                                <div key={scan} className="mb-3">
                                    <h3 className="font-semibold text-gray-800 text-sm">{scan.split('(')[0]}</h3>
                                    {(filesByScanType[scan] && filesByScanType[scan].length > 0) ? (
                                        <ul className="space-y-2 mt-1">
                                            {filesByScanType[scan].map(file => (
                                                <li key={file.fileId} className="flex items-center justify-between text-sm py-1 hover:bg-gray-50 rounded-md px-1">
                                                    <div className="flex items-center flex-grow truncate mr-4">
                                                        {getFileIcon(file.fileName)}
                                                        <a href={file.fileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline truncate" title={file.fileName}>
                                                            {file.fileName}
                                                        </a>
                                                    </div>
                                                    <div className="flex items-center space-x-4 ml-2 flex-shrink-0 text-xs">
                                                        <span className="text-gray-500 w-16 text-right font-mono">{getSimulatedFileSize(file.fileName)}</span>
                                                        {(isImage(file.fileName) || isDicom(file.fileName)) && (
                                                            <button onClick={() => setPreviewingFile(file)} className="text-gray-600 hover:text-navy-700 font-medium" title={`Preview ${file.fileName}`}>
                                                                Preview
                                                            </button>
                                                        )}
                                                        <a href={file.fileUrl} download={file.fileName} className="text-gray-600 hover:text-navy-700 font-medium" title={`Download ${file.fileName}`}>
                                                            Download
                                                        </a>
                                                        {canUpdate && (
                                                            <button 
                                                                onClick={() => setEditingFile(file)}
                                                                className="p-1 rounded-full hover:bg-gray-200"
                                                                aria-label={`Edit file ${file.fileName}`}
                                                                title="Edit file scan type"
                                                            >
                                                                <EditIcon className="w-3.5 h-3.5 text-gray-600"/>
                                                            </button>
                                                        )}
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-gray-500 text-xs italic pl-2 mt-1">No file uploaded for this scan.</p>
                                    )}
                                </div>
                             ))}
                             {(!order.uploadedFiles || order.uploadedFiles.length === 0) && (
                                <p className="text-gray-500 text-sm italic">No files have been uploaded for this order yet.</p>
                             )}
                        </div>
                    </div>
                </div>
            </div>
            
            {renderModal()}

             {fileUploadModalOpen && (
                <FileUploadModal
                    order={order}
                    onClose={() => setFileUploadModalOpen(false)}
                    onUploadSuccess={handleUploadSuccess}
                />
            )}

            {editModalOpen && (
                <EditOrderModal
                    order={order}
                    doctors={doctors}
                    onClose={() => setEditModalOpen(false)}
                    onUpdateSuccess={handleUpdateSuccess}
                />
            )}

            {editingFile && (
                <EditFileModal
                    order={order}
                    file={editingFile}
                    onClose={() => setEditingFile(null)}
                    onUpdateSuccess={handleUpdateSuccess}
                />
            )}

            {previewingFile && (
                <FilePreviewModal
                    file={previewingFile}
                    onClose={() => setPreviewingFile(null)}
                    patientName={order.patientName}
                />
            )}

            {isDeleteConfirmOpen && order && (
                <DeleteConfirmationModal
                    order={order}
                    onClose={() => setIsDeleteConfirmOpen(false)}
                    onConfirm={handleDeleteOrder}
                />
            )}
        </div>
    );
};
