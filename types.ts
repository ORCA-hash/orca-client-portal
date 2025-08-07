
export enum Role {
  CLIENT = 'Client',
  ADMIN = 'Admin',
  SUPER_ADMIN = 'Super Admin',
}

export interface User {
  name: string;
  email: string;
  clientId: string;
  role: Role;
  onboardingStep: number;
  onboardingComplete: boolean;
  businessName: string;
  logo: string;
  startDate: string;
}

export interface Report {
  month: string; // YYYY-MM-DD format
  marketingSpend: number;
  leadsGenerated: number;
  costPerLead: number;
  sales: number;
  topCampaigns: string;
  weakestAudiences: string;
  clientId: string;
}

export enum InvoiceStatus {
  PAID = 'Paid',
  DUE = 'Due',
  OVERDUE = 'Overdue',
}

export interface Invoice {
  invoiceNumber: string;
  amount: number;
  status: InvoiceStatus;
  invoiceLink: string;
  dueDate: string;
  clientId: string;
}

export enum ProjectStatus {
  ACTIVE = 'Active',
  PAUSED = 'Paused',
  COMPLETED = 'Completed',
}

export interface Project {
  projectName: string;
  status: ProjectStatus;
  description: string;
  deadline: string;
  clientId: string;
}

export interface ChatMessage {
  id: string;
  message: string;
  sender: 'user' | 'agent' | string;
  timestamp: string;
  clientId: string;
  attachments?: any[];
}
