
import { Role, User, Report, Invoice, InvoiceStatus, Project, ProjectStatus, ChatMessage } from '../types';

declare const Papa: any; // from cdn

export const ORCA_LOGO = 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 100 100%27%3E%3Ctext y=%27.9em%27 font-size=%2790%27%3E%25F0%259F%2590%258B%3C/text%3E%3C/svg%3E';

let users: User[] = [
    { name: 'John Doe', email: 'client@test.com', clientId: 'orc-001', role: Role.CLIENT, onboardingStep: 1, onboardingComplete: false, businessName: 'Sunshine Roofing', logo: 'https://picsum.photos/seed/orc-001/100/100', startDate: '2023-01-15' },
    { name: 'Jane Smith', email: 'client2@test.com', clientId: 'orc-002', role: Role.CLIENT, onboardingStep: 6, onboardingComplete: true, businessName: 'Bloom Florists', logo: 'https://picsum.photos/seed/orc-002/100/100', startDate: '2023-03-01' },
    { name: 'Admin User', email: 'admin@test.com', clientId: 'internal-admin', role: Role.ADMIN, onboardingStep: 6, onboardingComplete: true, businessName: 'Orca Media', logo: ORCA_LOGO, startDate: '2022-01-01' },
    { name: 'Super Admin', email: 'superadmin@test.com', clientId: 'internal-super', role: Role.SUPER_ADMIN, onboardingStep: 6, onboardingComplete: true, businessName: 'Orca Media', logo: ORCA_LOGO, startDate: '2022-01-01' },
];

let reports: Report[] = [
    { month: '2024-05-01', marketingSpend: 5000, leadsGenerated: 100, costPerLead: 50, sales: 25000, topCampaigns: 'Spring Promo - Google Ads', weakestAudiences: '18-24 Males', clientId: 'orc-002' },
    { month: '2024-06-01', marketingSpend: 5500, leadsGenerated: 120, costPerLead: 45.83, sales: 30000, topCampaigns: 'Spring Promo - Google Ads', weakestAudiences: '18-24 Males', clientId: 'orc-002' },
    { month: '2024-07-01', marketingSpend: 4800, leadsGenerated: 113, costPerLead: 42.50, sales: 31250, topCampaigns: 'Summer Sale - Facebook Ads', weakestAudiences: 'Young Professionals', clientId: 'orc-002' },
];

let invoices: Invoice[] = [
    { invoiceNumber: 'INV-2024-005', amount: 5500, status: InvoiceStatus.PAID, invoiceLink: '#', dueDate: '2024-06-01', clientId: 'orc-002' },
    { invoiceNumber: 'INV-2024-006', amount: 4800, status: InvoiceStatus.DUE, invoiceLink: '#', dueDate: '2024-07-01', clientId: 'orc-002' },
    { invoiceNumber: 'INV-2024-007', amount: 5200, status: InvoiceStatus.OVERDUE, invoiceLink: '#', dueDate: '2024-08-01', clientId: 'orc-002' },
];

let projects: Project[] = [
    { projectName: 'Q3 Campaign Launch', status: ProjectStatus.ACTIVE, description: 'Launch new video ad campaigns across Facebook and TikTok.', deadline: '2024-09-01', clientId: 'orc-002' },
    { projectName: 'Website SEO Audit', status: ProjectStatus.COMPLETED, description: 'Full technical and on-page SEO audit.', deadline: '2024-06-30', clientId: 'orc-002' },
    { projectName: 'New Landing Pages', status: ProjectStatus.PAUSED, description: 'A/B testing new landing page designs for lead capture.', deadline: '2024-09-15', clientId: 'orc-002' },
    { projectName: 'Q3 Campaign Launch', status: ProjectStatus.ACTIVE, description: 'Launch new video ad campaigns across Facebook and TikTok.', deadline: '2024-09-01', clientId: 'orc-001' },
];

let chatMessages: ChatMessage[] = [
    { id: '1', message: 'Hi there! Just checking in on this month\'s performance.', sender: 'user', timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(), clientId: 'orc-002' },
    { id: '2', message: 'Hey! Things are looking great. Your CPL dropped significantly. I\'ll send over the full report shortly.', sender: 'agent', timestamp: new Date(Date.now() - 1000 * 60 * 4).toISOString(), clientId: 'orc-002' },
];

const simulateDelay = (ms: number) => new Promise(res => setTimeout(res, ms));

export const login = async (email: string, pass: string): Promise<User> => {
    await simulateDelay(500);
    const user = users.find(u => u.email === email);
    if (user && pass === 'password') { // Simplified auth
        return user;
    }
    throw new Error('Invalid email or password.');
};

export const updateUser = async (user: User): Promise<User> => {
    await simulateDelay(200);
    users = users.map(u => u.clientId === user.clientId ? user : u);
    return user;
};


export const getReports = async (clientId: string): Promise<Report[]> => {
    await simulateDelay(500);
    return reports.filter(r => r.clientId === clientId).sort((a,b) => new Date(a.month).getTime() - new Date(b.month).getTime());
};

export const getAllReports = async (): Promise<Report[]> => {
    await simulateDelay(500);
    return reports;
}

export const getInvoices = async (clientId: string): Promise<Invoice[]> => {
    await simulateDelay(300);
    return invoices.filter(i => i.clientId === clientId);
};

export const getProjects = async (clientId: string): Promise<Project[]> => {
    await simulateDelay(400);
    return projects.filter(p => p.clientId === clientId);
};

export const getChatMessages = async (clientId: string): Promise<ChatMessage[]> => {
    await simulateDelay(200);
    return chatMessages.filter(m => m.clientId === clientId);
};

export const addChatMessage = (message: ChatMessage) => {
    chatMessages.push(message);
};

export const getAllClients = async (): Promise<User[]> => {
    await simulateDelay(300);
    return users.filter(u => u.role === Role.CLIENT);
};

export const getUserByClientId = async (clientId: string): Promise<User | undefined> => {
    await simulateDelay(100);
    return users.find(u => u.clientId === clientId);
}

export const uploadCsv = (clientId: string, file: File): Promise<void> => {
    return new Promise((resolve, reject) => {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            dynamicTyping: true,
            complete: (results: any) => {
                try {
                    const newReports: Report[] = results.data.map((row: any) => ({
                        clientId: clientId,
                        month: row.Month,
                        marketingSpend: Number(row['Marketing Spend']),
                        leadsGenerated: Number(row['Leads Generated']),
                        costPerLead: Number(row['Cost Per Lead']),
                        sales: Number(row.Sales),
                        topCampaigns: row['Top Campaigns'],
                        weakestAudiences: row['Weakest Audiences'],
                    }));

                    newReports.forEach(newReport => {
                        const existingIndex = reports.findIndex(r => r.clientId === clientId && r.month === newReport.month);
                        if(existingIndex > -1) {
                            reports[existingIndex] = newReport; // Update
                        } else {
                            reports.push(newReport); // Insert
                        }
                    });

                    resolve();
                } catch(e: any) {
                    reject(new Error("CSV format is incorrect."));
                }
            },
            error: (err: any) => {
                reject(err);
            }
        });
    });
};
