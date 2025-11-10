import { User, Role, Doctor, Order, OrderStatus, ScanType, OrderPriority, UploadedFile, DoctorRewards, CTScanGoal, OrthodonticsOption, PaymentType } from '../types';
import { REWARD_POINTS_MAP, REWARD_LEVELS } from '../constants';

// Helper function to simulate network delay
const simulateDelay = (ms = 500) => new Promise(res => setTimeout(res, ms));

// Helper to generate a random ID
const generateId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

// Helper to create dates in the past
const daysAgo = (days: number): Date => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date;
};

// Helper to create dates in the future
const daysFromNow = (days: number): Date => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date;
}

type UserWithPassword = User & { password?: string };

// --- MOCK DATA ---
const initialUsers: UserWithPassword[] = [
    { userId: 'user_admin', name: 'Admin User', email: 'admin@romdent.com', role: Role.ADMIN, isActive: true, password: 'admin' },
    { userId: 'user_secretary', name: 'Secretary User', email: 'secretary@romdent.com', role: Role.SECRETARY, isActive: true, password: 'secretary' },
    { userId: 'user_doctor_1', name: 'Dr. John Doe', email: 'doctor@romdent.com', role: Role.DOCTOR, doctorId: 'doc_1', isActive: true, password: 'doctor' },
    { userId: 'user_doctor_2', name: 'Dr. Jane Smith', email: 'jane.smith@clinic.com', role: Role.DOCTOR, doctorId: 'doc_2', isActive: true, password: 'password' },
    { userId: 'user_doctor_3', name: 'Dr. Emily White', email: 'emily.white@clinic.com', role: Role.DOCTOR, doctorId: 'doc_3', isActive: false, password: 'password' },
    { userId: 'user_doctor_4', name: 'Dr. Sarah Connor', email: 'sarah.connor@clinic.com', role: Role.DOCTOR, doctorId: 'doc_4', isActive: true, password: 'password' },
    { userId: 'user_doctor_5', name: 'Dr. Kyle Reese', email: 'kyle.reese@clinic.com', role: Role.DOCTOR, doctorId: 'doc_5', isActive: true, password: 'password' },
];

const initialDoctors: Doctor[] = [
    { doctorId: 'doc_1', name: 'Dr. John Doe', clinicName: 'Downtown Dental', phone: '050-1234567', email: 'doctor@romdent.com' },
    { doctorId: 'doc_2', name: 'Dr. Jane Smith', clinicName: 'Uptown Smiles', phone: '052-7654321', email: 'jane.smith@clinic.com' },
    { doctorId: 'doc_3', name: 'Dr. Emily White', phone: '054-1122334', email: 'emily.white@clinic.com', clinicPhone: '03-9876543' },
    { doctorId: 'doc_4', name: 'Dr. Sarah Connor', clinicName: 'Cyberdyne Dentistry', phone: '053-5558899', email: 'sarah.connor@clinic.com' },
    { doctorId: 'doc_5', name: 'Dr. Kyle Reese', clinicName: 'Future Forward Dental', phone: '054-4446677', email: 'kyle.reese@clinic.com' },
];

const additionalOrders: Order[] = [
    { orderId: 'order_5', doctorId: 'doc_1', patientName: 'Diana Prince', patientId: '234567890', dob: '1988-03-24', scanType: [ScanType.CT], status: OrderStatus.COMPLETED, priority: OrderPriority.HIGH, dateCreated: daysAgo(2).toISOString(), dateCompleted: daysAgo(1).toISOString(), paymentType: PaymentType.CREDIT_CARD, paidByCredit: 650, ctDetails: { goals: [CTScanGoal.IMPLANT] } },
    { orderId: 'order_6', doctorId: 'doc_4', patientName: 'Bruce Wayne', patientId: '345678901', dob: '1975-04-17', scanType: [ScanType.PANORAMIC, ScanType.BITE_WINGS_X4], status: OrderStatus.PROCESSING, priority: OrderPriority.MEDIUM, dateCreated: daysAgo(3).toISOString(), dateCompleted: null, paymentType: PaymentType.CASH, paidInCash: 225, appointmentDate: daysFromNow(2).toISOString() },
    { orderId: 'order_7', doctorId: 'doc_2', patientName: 'Clark Kent', patientId: '456789012', dob: '1980-06-18', scanType: [ScanType.ORTHODONTICS], status: OrderStatus.COMPLETED, priority: OrderPriority.LOW, dateCreated: daysAgo(5).toISOString(), dateCompleted: daysAgo(4).toISOString(), paymentType: PaymentType.SPLIT, paidInCash: 400, paidByCredit: 400, orthodonticsDetails: { options: [OrthodonticsOption.ANALYSIS, OrthodonticsOption.PHOTOS, OrthodonticsOption.PANORAMIC] } },
    { orderId: 'order_8', doctorId: 'doc_5', patientName: 'Peter Parker', patientId: '567890123', dob: '2001-08-10', scanType: [ScanType.INDIVIDUAL_PERIAPICALS], status: OrderStatus.COMPLETED, priority: OrderPriority.MEDIUM, dateCreated: daysAgo(6).toISOString(), dateCompleted: daysAgo(6).toISOString(), paymentType: PaymentType.CASH, paidInCash: 60, periapicalDetails: { selectedTeeth: [14, 15] } },
    { orderId: 'order_9', doctorId: 'doc_1', patientName: 'Tony Stark', patientId: '678901234', dob: '1970-05-29', scanType: [ScanType.CT], status: OrderStatus.PROCESSING, priority: OrderPriority.HIGH, dateCreated: daysAgo(8).toISOString(), dateCompleted: null, paymentType: PaymentType.CREDIT_CARD, paidByCredit: 700, appointmentDate: daysFromNow(5).toISOString() },
    { orderId: 'order_10', doctorId: 'doc_2', patientName: 'Steve Rogers', patientId: '789012345', dob: '1918-07-04', scanType: [ScanType.PERIAPICAL_SURVEY], status: OrderStatus.COMPLETED, priority: OrderPriority.LOW, dateCreated: daysAgo(10).toISOString(), dateCompleted: daysAgo(9).toISOString(), paymentType: PaymentType.CREDIT_CARD, paidByCredit: 250 },
    { orderId: 'order_11', doctorId: 'doc_4', patientName: 'Natasha Romanoff', patientId: '890123456', dob: '1984-11-22', scanType: [ScanType.PANORAMIC], status: OrderStatus.INCOMPLETE, priority: OrderPriority.MEDIUM, dateCreated: daysAgo(12).toISOString(), dateCompleted: null },
    { orderId: 'order_12', externalDoctorName: 'Dr. Strange', patientName: 'Wanda Maximoff', patientId: '901234567', dob: '1989-02-15', scanType: [ScanType.CPL_LAT], status: OrderStatus.COMPLETED, priority: OrderPriority.HIGH, dateCreated: daysAgo(15).toISOString(), dateCompleted: daysAgo(14).toISOString(), paymentType: PaymentType.CASH, paidInCash: 180 },
    { orderId: 'order_13', doctorId: 'doc_5', patientName: 'Bruce Banner', patientId: '112233445', dob: '1969-12-18', scanType: [ScanType.TMJ], status: OrderStatus.COMPLETED, priority: OrderPriority.MEDIUM, dateCreated: daysAgo(18).toISOString(), dateCompleted: daysAgo(18).toISOString(), paymentType: PaymentType.CASH, paidInCash: 300 },
    { orderId: 'order_14', doctorId: 'doc_1', patientName: 'Clint Barton', patientId: '223344556', dob: '1971-01-07', scanType: [ScanType.STATUS_PARAL_TECH], status: OrderStatus.PROCESSING, priority: OrderPriority.LOW, dateCreated: daysAgo(20).toISOString(), dateCompleted: null, paymentType: PaymentType.CREDIT_CARD, paidByCredit: 280 },
    { orderId: 'order_15', doctorId: 'doc_2', patientName: 'Scott Lang', patientId: '334455667', dob: '1979-04-06', scanType: [ScanType.BITE_WINGS_X2], status: OrderStatus.COMPLETED, priority: OrderPriority.MEDIUM, dateCreated: daysAgo(22).toISOString(), dateCompleted: daysAgo(22).toISOString(), paymentType: PaymentType.CASH, paidInCash: 90 },
    { orderId: 'order_16', doctorId: 'doc_4', patientName: 'Hope van Dyne', patientId: '445566778', dob: '1981-09-21', scanType: [ScanType.CT], status: OrderStatus.COMPLETED, priority: OrderPriority.HIGH, dateCreated: daysAgo(25).toISOString(), dateCompleted: daysAgo(24).toISOString(), paymentType: PaymentType.CREDIT_CARD, paidByCredit: 550, ctDetails: { goals: [CTScanGoal.BONE_MEASUREMENT] } },
    { orderId: 'order_17', doctorId: 'doc_5', patientName: 'TChalla', patientId: '556677889', dob: '1980-11-29', scanType: [ScanType.ORTHODONTICS], status: OrderStatus.PROCESSING, priority: OrderPriority.MEDIUM, dateCreated: daysAgo(28).toISOString(), dateCompleted: null, paymentType: PaymentType.SPLIT, paidInCash: 500, paidByCredit: 400, appointmentDate: daysFromNow(10).toISOString() },
    { orderId: 'order_18', doctorId: 'doc_1', patientName: 'Carol Danvers', patientId: '667788990', dob: '1968-04-24', scanType: [ScanType.PANORAMIC], status: OrderStatus.COMPLETED, priority: OrderPriority.LOW, dateCreated: daysAgo(32).toISOString(), dateCompleted: daysAgo(31).toISOString(), paymentType: PaymentType.CASH, paidInCash: 150 },
    { orderId: 'order_19', doctorId: 'doc_4', patientName: 'Sam Wilson', patientId: '778899001', dob: '1978-09-23', scanType: [ScanType.PERIAPICAL_SURVEY], status: OrderStatus.COMPLETED, priority: OrderPriority.MEDIUM, dateCreated: daysAgo(35).toISOString(), dateCompleted: daysAgo(34).toISOString(), paymentType: PaymentType.CREDIT_CARD, paidByCredit: 250 },
    { orderId: 'order_20', doctorId: 'doc_2', patientName: 'Bucky Barnes', patientId: '889900112', dob: '1917-03-10', scanType: [ScanType.CT], status: OrderStatus.PROCESSING, priority: OrderPriority.HIGH, dateCreated: daysAgo(40).toISOString(), dateCompleted: null, paymentType: PaymentType.CREDIT_CARD, paidByCredit: 600, ctDetails: { goals: [CTScanGoal.MAXILARY_SINUS] } },
];


const initialOrders: Order[] = [
    {
        orderId: 'order_1', doctorId: 'doc_1', patientName: 'Alice Johnson', patientId: '123456789', dob: '1990-05-15', phone: '050-1112223', scanType: [ScanType.PANORAMIC], status: OrderStatus.COMPLETED, priority: OrderPriority.MEDIUM, dateCreated: daysAgo(45).toISOString(), dateCompleted: daysAgo(45).toISOString(), paymentType: PaymentType.CASH, paidInCash: 150,
        appointmentDate: daysAgo(45).toISOString(),
        uploadedFiles: [
            { fileId: 'file_1', fileName: 'alice_pano.dicom', fileUrl: '#', scanType: ScanType.PANORAMIC },
            { fileId: 'file_2', fileName: 'referral_letter.pdf', fileUrl: '#', scanType: ScanType.PANORAMIC },
            { fileId: 'file_3', fileName: 'patient_photo.jpg', fileUrl: '#', scanType: ScanType.PANORAMIC },
        ]
    },
    {
        orderId: 'order_2', doctorId: 'doc_2', patientName: 'Bob Williams', patientId: '987654321', dob: '1985-11-20', scanType: [ScanType.CT], status: OrderStatus.PROCESSING, priority: OrderPriority.HIGH, dateCreated: daysAgo(1).toISOString(), dateCompleted: null, notes: 'Patient has a severe toothache in the lower right quadrant.',
        appointmentDate: daysFromNow(1).toISOString(),
        ctDetails: { goals: [CTScanGoal.IMPLANT, CTScanGoal.MARK_MAND_CANAL], selectedTeeth: [29, 30] }, paymentType: PaymentType.CREDIT_CARD, paidByCredit: 500
    },
    {
        orderId: 'order_3', externalDoctorName: 'Dr. Outside', patientName: 'Charlie Brown', patientId: '555666777', dob: '2005-02-10', scanType: [ScanType.ORTHODONTICS], status: OrderStatus.INCOMPLETE, priority: OrderPriority.LOW, dateCreated: daysAgo(0).toISOString(), dateCompleted: null,
        orthodonticsDetails: { options: [OrthodonticsOption.PANORAMIC, OrthodonticsOption.CEPHALOMETRIC_LAT, OrthodonticsOption.PHOTOS] }
    },
    {
        orderId: 'order_4', doctorId: 'doc_1', patientName: 'Bob Williams', patientId: '987654321', dob: '1985-11-20', scanType: [ScanType.BITE_WINGS_X2], status: OrderStatus.COMPLETED, priority: OrderPriority.LOW, dateCreated: daysAgo(60).toISOString(), dateCompleted: daysAgo(60).toISOString(), paymentType: PaymentType.CASH, paidInCash: 75
    },
    ...additionalOrders
];

const initialDoctorRewards: DoctorRewards[] = [
    { doctorId: 'doc_1', totalPoints: 12, statusLevel: 'Bronze' },
    { doctorId: 'doc_2', totalPoints: 58, statusLevel: 'Gold' },
    { doctorId: 'doc_3', totalPoints: 3, statusLevel: 'Bronze' },
    { doctorId: 'doc_4', totalPoints: 0, statusLevel: 'Bronze' },
    { doctorId: 'doc_5', totalPoints: 0, statusLevel: 'Bronze' },
];

class MockApi {
    private users: UserWithPassword[] = [...initialUsers];
    private doctors: Doctor[] = [...initialDoctors];
    private orders: Order[] = [...initialOrders].sort((a,b) => new Date(b.dateCreated).getTime() - new Date(a.dateCreated).getTime());
    private doctorRewards: DoctorRewards[] = [...initialDoctorRewards];

    // --- Auth & Users ---
    async login(email: string, password: string): Promise<User | null> {
        await simulateDelay();
        const user = this.users.find(u => u.email.toLowerCase() === email.toLowerCase());

        if (user && user.password === password) {
            if (user.isActive) {
                const { password, ...userWithoutPassword } = user;
                return userWithoutPassword as User;
            }
            throw new Error("This user account has been disabled.");
        }
        
        if (user && user.password !== password) {
            throw new Error("Invalid credentials. Please check your password.");
        }

        return null;
    }

    async getUsers(currentUser: User): Promise<User[]> {
        await simulateDelay();
        if (currentUser.role !== Role.ADMIN) throw new Error("Unauthorized");
        return this.users.map(u => {
            const { password, ...userWithoutPassword } = u;
            return userWithoutPassword as User;
        });
    }

    async updateUserAccess(currentUser: User, userId: string, isActive: boolean): Promise<User> {
        await simulateDelay();
        if (currentUser.role !== Role.ADMIN) throw new Error("Unauthorized");
        if (currentUser.userId === userId) throw new Error("Admins cannot change their own access status.");
        const userIndex = this.users.findIndex(u => u.userId === userId);
        if (userIndex === -1) throw new Error("User not found.");
        this.users[userIndex].isActive = isActive;
        
        const { password, ...userWithoutPassword } = this.users[userIndex];
        return userWithoutPassword as User;
    }
    
    async addStaffUser(currentUser: User, data: { name: string; email: string; role: Role.ADMIN | Role.SECRETARY }): Promise<User> {
        await simulateDelay();
        if (currentUser.role !== Role.ADMIN) throw new Error("Unauthorized");
        if (this.users.some(u => u.email.toLowerCase() === data.email.toLowerCase())) {
            throw new Error("A user with this email already exists.");
        }
        const newUser: UserWithPassword = {
            userId: generateId('user'),
            name: data.name,
            email: data.email,
            role: data.role,
            isActive: true,
            password: 'password' // Default password
        };
        this.users.push(newUser);

        const { password, ...userWithoutPassword } = newUser;
        return userWithoutPassword as User;
    }

    // --- Doctors ---
    async getDoctors(currentUser: User): Promise<Doctor[]> {
        await simulateDelay();
        // Assuming all logged-in users can see the doctor list
        return [...this.doctors];
    }
    
    async addDoctor(currentUser: User, doctorData: Omit<Doctor, 'doctorId'>): Promise<{ doctor: Doctor, user: User }> {
        await simulateDelay();
        if (currentUser.role !== Role.ADMIN && currentUser.role !== Role.SECRETARY) throw new Error("Unauthorized");

        if (this.users.some(u => u.email.toLowerCase() === doctorData.email.toLowerCase())) {
            throw new Error("A user (and likely a doctor) with this email already exists.");
        }

        const newDoctor: Doctor = {
            ...doctorData,
            doctorId: generateId('doc'),
        };
        this.doctors.push(newDoctor);

        const newUser: UserWithPassword = {
            userId: generateId('user'),
            name: newDoctor.name,
            email: newDoctor.email,
            role: Role.DOCTOR,
            doctorId: newDoctor.doctorId,
            isActive: true,
            password: 'password' // Default password
        };
        this.users.push(newUser);

        // Also add them to the rewards system
        this.doctorRewards.push({ doctorId: newDoctor.doctorId, totalPoints: 0, statusLevel: 'Bronze' });

        const { password, ...userWithoutPassword } = newUser;
        return { doctor: { ...newDoctor }, user: userWithoutPassword as User };
    }

    // --- Orders ---
    async getOrders(currentUser: User): Promise<Order[]> {
        await simulateDelay();
        if (currentUser.role === Role.DOCTOR) {
            return this.orders.filter(o => o.doctorId === currentUser.doctorId);
        }
        return [...this.orders];
    }

    async getOrdersByPatientId(currentUser: User, patientId: string): Promise<Order[]> {
        await simulateDelay();
        // Use getOrders to respect the current user's permissions (e.g., a doctor can only see their own patients)
        const accessibleOrders = await this.getOrders(currentUser);
        return accessibleOrders.filter(o => o.patientId === patientId);
    }

    async createOrder(currentUser: User, orderData: Omit<Order, 'orderId' | 'status' | 'dateCreated' | 'dateCompleted'>): Promise<Order> {
        await simulateDelay();
        const newOrder: Order = {
            ...orderData,
            orderId: generateId('order'),
            status: OrderStatus.INCOMPLETE,
            dateCreated: new Date().toISOString(),
            dateCompleted: null,
        };
        this.orders.unshift(newOrder); // Add to the top of the list
        return { ...newOrder };
    }
    
    async updateOrder(currentUser: User, orderId: string, payload: Partial<Omit<Order, 'orderId'>>): Promise<Order> {
        await simulateDelay();
        if (currentUser.role !== Role.ADMIN && currentUser.role !== Role.SECRETARY) throw new Error("Unauthorized");
        const orderIndex = this.orders.findIndex(o => o.orderId === orderId);
        if (orderIndex === -1) throw new Error("Order not found.");
        
        this.orders[orderIndex] = { ...this.orders[orderIndex], ...payload };
        return { ...this.orders[orderIndex] };
    }

    async updateOrderStatus(currentUser: User, orderId: string, status: OrderStatus): Promise<Order> {
        await simulateDelay();
        if (currentUser.role !== Role.ADMIN && currentUser.role !== Role.SECRETARY) throw new Error("Unauthorized");
        
        const orderIndex = this.orders.findIndex(o => o.orderId === orderId);
        if (orderIndex === -1) throw new Error("Order not found.");

        const order = this.orders[orderIndex];
        const oldStatus = order.status;
        order.status = status;
        order.dateCompleted = status === OrderStatus.COMPLETED ? new Date().toISOString() : null;
        
        if (status === OrderStatus.COMPLETED && oldStatus !== OrderStatus.COMPLETED && order.doctorId) {
            this.updateDoctorRewards(order.doctorId, order.scanType);
        }

        return { ...order };
    }

    async deleteOrder(currentUser: User, orderId: string): Promise<void> {
        await simulateDelay();
        if (currentUser.role !== Role.ADMIN) throw new Error("Unauthorized: Only admins can delete orders.");
        
        const orderIndex = this.orders.findIndex(o => o.orderId === orderId);
        if (orderIndex === -1) throw new Error("Order not found.");
        
        this.orders.splice(orderIndex, 1);
        return; // Indicate success
    }

    async addFileToOrder(currentUser: User, orderId: string, fileData: Omit<UploadedFile, 'fileId'>): Promise<Order> {
        await simulateDelay(1000); // Simulate upload time
        if (currentUser.role !== Role.ADMIN && currentUser.role !== Role.SECRETARY) throw new Error("Unauthorized");

        const orderIndex = this.orders.findIndex(o => o.orderId === orderId);
        if (orderIndex === -1) throw new Error("Order not found.");

        const newFile: UploadedFile = {
            ...fileData,
            fileId: generateId('file')
        };

        if (!this.orders[orderIndex].uploadedFiles) {
            this.orders[orderIndex].uploadedFiles = [];
        }
        this.orders[orderIndex].uploadedFiles!.push(newFile);
        
        return { ...this.orders[orderIndex] };
    }

    async updateFileScanType(currentUser: User, orderId: string, fileId: string, newScanType: ScanType): Promise<Order> {
        await simulateDelay();
        if (currentUser.role !== Role.ADMIN && currentUser.role !== Role.SECRETARY) throw new Error("Unauthorized");
        const orderIndex = this.orders.findIndex(o => o.orderId === orderId);
        if (orderIndex === -1) throw new Error("Order not found.");
        const fileIndex = this.orders[orderIndex].uploadedFiles?.findIndex(f => f.fileId === fileId) ?? -1;
        if (fileIndex === -1) throw new Error("File not found in order.");

        this.orders[orderIndex].uploadedFiles![fileIndex].scanType = newScanType;
        return { ...this.orders[orderIndex] };
    }

    // --- Rewards & Analytics ---
    async getDoctorRewards(currentUser: User): Promise<DoctorRewards[]> {
        await simulateDelay();
        if (currentUser.role !== Role.ADMIN) throw new Error("Unauthorized");
        return [...this.doctorRewards];
    }
    
    private updateDoctorRewards(doctorId: string, scanTypes: ScanType[]) {
        const rewardIndex = this.doctorRewards.findIndex(r => r.doctorId === doctorId);
        if (rewardIndex === -1) return; // Should not happen for internal doctors

        const pointsToAdd = scanTypes.reduce((total, type) => total + (REWARD_POINTS_MAP[type] || 0), 0);
        const currentPoints = this.doctorRewards[rewardIndex].totalPoints;
        const newTotalPoints = currentPoints + pointsToAdd;

        let newLevel: DoctorRewards['statusLevel'] = 'Bronze';
        if (newTotalPoints >= REWARD_LEVELS.PLATINUM.points) newLevel = 'Platinum';
        else if (newTotalPoints >= REWARD_LEVELS.GOLD.points) newLevel = 'Gold';
        else if (newTotalPoints >= REWARD_LEVELS.SILVER.points) newLevel = 'Silver';
        
        this.doctorRewards[rewardIndex].totalPoints = newTotalPoints;
        this.doctorRewards[rewardIndex].statusLevel = newLevel;
    }
    
    private recalculateAllRewards() {
        // Reset all points
        this.doctorRewards.forEach(r => r.totalPoints = 0);
        
        const completedOrders = this.orders.filter(o => o.status === OrderStatus.COMPLETED && o.doctorId);

        for (const order of completedOrders) {
            const pointsToAdd = order.scanType.reduce((total, type) => total + (REWARD_POINTS_MAP[type] || 0), 0);
            const rewardIndex = this.doctorRewards.findIndex(r => r.doctorId === order.doctorId);
            if (rewardIndex !== -1) {
                this.doctorRewards[rewardIndex].totalPoints += pointsToAdd;
            }
        }
        
        // Update levels
        this.doctorRewards.forEach(r => {
            if (r.totalPoints >= REWARD_LEVELS.PLATINUM.points) r.statusLevel = 'Platinum';
            else if (r.totalPoints >= REWARD_LEVELS.GOLD.points) r.statusLevel = 'Gold';
            else if (r.totalPoints >= REWARD_LEVELS.SILVER.points) r.statusLevel = 'Silver';
            else r.statusLevel = 'Bronze';
        });
    }

    async importData(currentUser: User, data: { newOrders: Partial<Order>[], newDoctors: Partial<Doctor>[] }): Promise<{ ordersAdded: number; doctorsAdded: number; errors: string[] }> {
        await simulateDelay(2000);
        if (currentUser.role !== Role.ADMIN) throw new Error("Unauthorized");

        let doctorsAdded = 0;
        let ordersAdded = 0;
        const errors: string[] = [];

        // Add new doctors first
        for (const docData of data.newDoctors) {
            if (!docData.email || !docData.name || !docData.phone) {
                errors.push(`Skipped new doctor due to missing required fields (name, email, phone): ${JSON.stringify(docData)}`);
                continue;
            }
            if (this.users.some(u => u.email.toLowerCase() === docData.email!.toLowerCase())) {
                errors.push(`Skipped new doctor with existing email: ${docData.email}`);
                continue;
            }
            try {
                await this.addDoctor(currentUser, docData as Omit<Doctor, 'doctorId'>);
                doctorsAdded++;
            } catch (e) {
                errors.push(`Error adding doctor ${docData.name}: ${e instanceof Error ? e.message : 'Unknown error'}`);
            }
        }
        
        // Add new orders
        for (const orderData of data.newOrders) {
             try {
                const newOrder: Order = {
                    orderId: generateId('order'),
                    status: OrderStatus.INCOMPLETE,
                    dateCompleted: null,
                    ...orderData,
                } as Order;
                
                // If status is completed, set completed date
                if(newOrder.status === OrderStatus.COMPLETED && !newOrder.dateCompleted) {
                    newOrder.dateCompleted = newOrder.dateCreated;
                }

                this.orders.unshift(newOrder);
                ordersAdded++;
            } catch (e) {
                errors.push(`Error adding order for patient ${orderData.patientName}: ${e instanceof Error ? e.message : 'Unknown error'}`);
            }
        }
        
        // Finally, recalculate all rewards
        this.recalculateAllRewards();

        // Re-sort orders by date
        this.orders.sort((a,b) => new Date(b.dateCreated).getTime() - new Date(a.dateCreated).getTime());

        return { doctorsAdded, ordersAdded, errors };
    }

    async getAnalyticsData(currentUser: User, startDateStr?: string, endDateStr?: string, doctorId?: string): Promise<any> {
        await simulateDelay();
        if (currentUser.role !== Role.ADMIN) throw new Error("Unauthorized");

        const startDate = startDateStr ? new Date(startDateStr) : null;
        const endDate = endDateStr ? new Date(endDateStr) : null;

        // Set hours to include the whole day in the range
        if (startDate) startDate.setUTCHours(0, 0, 0, 0);
        if (endDate) endDate.setUTCHours(23, 59, 59, 999);
        
        const allOrders = this.orders;
        
        let dateFilteredOrders = (!startDate || !endDate) ? allOrders : allOrders.filter(order => {
            const orderDate = new Date(order.dateCreated);
            return orderDate >= startDate && orderDate <= endDate;
        });
        
        let filteredOrders = dateFilteredOrders;
        if (doctorId) {
            filteredOrders = dateFilteredOrders.filter(order => order.doctorId === doctorId);
        }


        // --- KPIs ---
        const totalCashRevenue = filteredOrders.reduce((sum, order) => sum + (order.paidInCash || 0), 0);
        const totalCreditRevenue = filteredOrders.reduce((sum, order) => sum + (order.paidByCredit || 0), 0);
        const totalRevenue = totalCashRevenue + totalCreditRevenue;
        const totalOrders = filteredOrders.length;
        const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

        const completedOrders = filteredOrders.filter(o => o.status === OrderStatus.COMPLETED && o.dateCompleted);
        const totalTurnaroundMillis = completedOrders.reduce((sum, order) => {
            const created = new Date(order.dateCreated).getTime();
            const completed = new Date(order.dateCompleted!).getTime();
            return sum + (completed - created);
        }, 0);
        const averageTurnaroundHours = completedOrders.length > 0 ? (totalTurnaroundMillis / completedOrders.length) / (1000 * 60 * 60) : 0;

        const kpis = {
            totalRevenue,
            totalOrders,
            averageOrderValue,
            averageTurnaroundTimeHours: parseFloat(averageTurnaroundHours.toFixed(1)),
            totalCashRevenue,
            totalCreditRevenue,
        };

        // --- Chart Data ---
        // Revenue Over Time
        const revenueByDate = new Map<string, number>();
        filteredOrders.forEach(order => {
            const date = order.dateCreated.split('T')[0]; // YYYY-MM-DD
            const currentRevenue = revenueByDate.get(date) || 0;
            const orderTotal = (order.paidInCash || 0) + (order.paidByCredit || 0);
            revenueByDate.set(date, currentRevenue + orderTotal);
        });
        const revenueOverTime = Array.from(revenueByDate.entries())
            .map(([date, revenue]) => ({ date, revenue }))
            .sort((a, b) => a.date.localeCompare(b.date));

        // Scans by Type
        const scansByTypeMap = new Map<string, number>();
        filteredOrders.forEach(order => {
            order.scanType.forEach(type => {
                const shortName = type.split('(')[0].trim();
                scansByTypeMap.set(shortName, (scansByTypeMap.get(shortName) || 0) + 1);
            });
        });
        const scansByType = Array.from(scansByTypeMap.entries()).map(([name, count]) => ({ name, count }));

        // Revenue & Scans by Doctor (for chart and table)
        const doctorMetricsMap = new Map<string, { revenue: number, scans: number }>();
        filteredOrders.forEach(order => {
            const doctorName = order.doctorId ? (this.doctors.find(d => d.doctorId === order.doctorId)?.name || 'Unknown') : (order.externalDoctorName || 'External');
            const currentMetrics = doctorMetricsMap.get(doctorName) || { revenue: 0, scans: 0 };
            currentMetrics.revenue += (order.paidInCash || 0) + (order.paidByCredit || 0);
            currentMetrics.scans += 1; // Count orders, not individual scans for AOV
            doctorMetricsMap.set(doctorName, currentMetrics);
        });
        
        const revenueByDoctor = Array.from(doctorMetricsMap.entries())
            .map(([name, { revenue }]) => ({ name, revenue }))
            .sort((a,b) => b.revenue - a.revenue);

        const doctorPerformance = Array.from(doctorMetricsMap.entries())
            .map(([doctorName, { revenue, scans }]) => ({
                doctorName,
                totalRevenue: revenue,
                totalScans: scans,
                averageOrderValue: scans > 0 ? revenue / scans : 0
            }))
            .sort((a,b) => b.totalRevenue - a.totalRevenue);
            
        const revenueBreakdown = [
            { name: 'Cash', value: totalCashRevenue },
            { name: 'Credit Card', value: totalCreditRevenue },
        ];

        return { kpis, revenueOverTime, revenueByDoctor, scansByType, doctorPerformance, revenueBreakdown };
    }
}

export const api = new MockApi();