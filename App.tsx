
import React, { useState, useEffect, createContext, useContext, useCallback, useMemo, useRef, forwardRef } from 'react';
import { HashRouter, Routes, Route, Link, NavLink, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { Role, User, Report, Invoice, InvoiceStatus, Project, ProjectStatus, ChatMessage } from './types';
import { getDashboardSummary, getAIAssistantResponseStream } from './services/geminiService';
import * as DUMMY_API from './services/mockApi';

declare const Papa: any; // From CDN

// --- CONTEXTS ---

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  impersonatedUser: User | null;
  login: (email: string, pass: string) => Promise<User>;
  logout: () => void;
  impersonate: (clientId: string) => void;
  stopImpersonating: () => void;
  updateUserOnboarding: (step: number, complete: boolean) => void;
  activeUser: User | null; // The user whose data is being viewed
}

const AuthContext = createContext<AuthContextType | null>(null);

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};

const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [impersonatedUser, setImpersonatedUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  useEffect(() => {
    const storedUser = sessionStorage.getItem('user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      setIsAuthenticated(true);
    }
  }, []);

  const login = async (email: string, pass: string) => {
    const loggedInUser = await DUMMY_API.login(email, pass);
    setUser(loggedInUser);
    setIsAuthenticated(true);
    sessionStorage.setItem('user', JSON.stringify(loggedInUser));
    return loggedInUser;
  };

  const logout = () => {
    setUser(null);
    setImpersonatedUser(null);
    setIsAuthenticated(false);
    sessionStorage.clear();
  };
  
  const impersonate = async (clientId: string) => {
      const clientToImpersonate = await DUMMY_API.getUserByClientId(clientId);
      if(clientToImpersonate) {
          setImpersonatedUser(clientToImpersonate);
      }
  };
  
  const stopImpersonating = () => {
      setImpersonatedUser(null);
  };
  
  const updateUserOnboarding = (step: number, complete: boolean) => {
      if(user) {
          const updatedUser = {...user, onboardingStep: step, onboardingComplete: complete };
          setUser(updatedUser);
          sessionStorage.setItem('user', JSON.stringify(updatedUser));
          DUMMY_API.updateUser(updatedUser);
      }
  };
  
  const activeUser = impersonatedUser || user;

  const value = { isAuthenticated, user, login, logout, impersonatedUser, impersonate, stopImpersonating, activeUser, updateUserOnboarding };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};


// --- ICONS ---

const Icon = ({ path, className = "w-6 h-6" }: { path: string, className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
);

const Spinner = ({ className = "w-5 h-5" }: { className?: string }) => (
    <Icon path="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0011.667 0l3.182-3.182m0-4.991v4.99" className={`${className} animate-spin`} />
);

const Icons = {
    dashboard: <Icon path="M3.75 3v11.25A2.25 2.25 0 006 16.5h12A2.25 2.25 0 0020.25 14.25V3.75M3.75 3h16.5M3.75 3v.008h.008V3H3.75zM8.25 3v.008h.008V3H8.25zm3.75 0v.008h.008V3h-.008zm3.75 0v.008h.008V3h-.008zM3.75 6v.008h.008V6H3.75zm3.75 0v.008h.008V6H7.5zm3.75 0v.008h.008V6h-.008zm3.75 0v.008h.008V6h-.008z" />,
    projects: <Icon path="M3.75 9.75h16.5m-16.5 4.5h16.5m-16.5 4.5h16.5m-16.5-1.5h16.5M3.75 6h16.5m-16.5 3.75h16.5" />,
    billing: <Icon path="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h6m-3-3.75l3 1.5m-3-1.5l-3 1.5m-6-4.5l3 1.5m-3-1.5l-3 1.5m12 5.25h3.375m-3.375 2.25h3.375M9 3.75h6m-6 3.75h6m-6 3.75h6m3-3.75h3m-3 3.75h3m-3 3.75h3M9 19.5v-2.25m3 2.25v-2.25m3 2.25v-2.25" />,
    chat: <Icon path="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m3.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />,
    assistant: <Icon path="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.553L16.25 21.75l-.648-1.197a4.5 4.5 0 01-3.09-3.09L11.25 18l1.197-.648a4.5 4.5 0 013.09-3.09L16.25 13.5l.648 1.197a4.5 4.5 0 013.09 3.09L21.75 18l-1.197.648a4.5 4.5 0 01-3.09 3.09z" />,
    admin: <Icon path="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m-3.742 2.72a9.094 9.094 0 01-3.742-.479 3 3 0 01-4.682-2.72M13.5 18.72a9.094 9.094 0 00-3.742-.479 3 3 0 00-4.682 2.72M12 12.75a4.5 4.5 0 100-9 4.5 4.5 0 000 9z" />,
    logout: <Icon path="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />,
    settings: <Icon path="M9.594 3.94c.09-.542.56-1.007 1.11-1.226a1.75 1.75 0 012.583 1.226c.275 1.513.275 3.023 0 4.536a1.75 1.75 0 01-2.583 1.226c-.55-.219-1.02-.684-1.11-1.226a41.107 41.107 0 010-4.536zM13.21 4.507a27.463 27.463 0 00-4.42 0 1.75 1.75 0 01-1.226 2.583c-1.513.275-3.023.275-4.536 0a1.75 1.75 0 01-1.226-2.583c.219-.55.684-1.02 1.226-1.11a27.463 27.463 0 004.42 0 1.75 1.75 0 011.226-2.583c1.513-.275 3.023-.275 4.536 0a1.75 1.75 0 011.226 2.583c-.219.55-.684 1.02-1.226 1.11z" />,
    chevronDown: <Icon path="M19.5 8.25l-7.5 7.5-7.5-7.5" />,
    upload: <Icon path="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />,
    eye: <Icon path="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z M12 15a3 3 0 100-6 3 3 0 000 6z" />,
    send: <Icon path="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />,
}


// --- UI COMPONENTS ---

const Card = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
    <div ref={ref} className={`bg-gray-900 border border-gray-700/50 rounded-lg shadow-md ${className}`} {...props} />
));

const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger', isLoading?: boolean }> = ({ children, className, variant = 'primary', isLoading, ...props }) => {
    const baseClasses = "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-950 disabled:opacity-50 disabled:pointer-events-none";
    const variantClasses = {
        primary: 'bg-primary-500 text-white hover:bg-primary-600 focus:ring-primary-500',
        secondary: 'bg-gray-700 text-gray-100 hover:bg-gray-600 focus:ring-gray-500',
        danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-600',
    };
    return (
        <button className={`${baseClasses} ${variantClasses[variant]} ${className}`} {...props} disabled={isLoading || props.disabled}>
            {isLoading && <span className="mr-2"><Spinner /></span>}
            {children}
        </button>
    );
};

const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className, ...props }) => {
    return (
        <input
            className={`flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
            {...props}
        />
    );
};

const Logo: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`flex items-center gap-2 ${className}`}>
        <span className="text-2xl" role="img" aria-label="Orca">🐋</span>
        <span className="text-xl font-bold tracking-tighter text-white">Orca Media</span>
    </div>
);

const AnimatedCountUp: React.FC<{ value: number, duration?: number, formatter?: (n: number) => string }> = ({ value, duration = 1, formatter = (n) => n.toLocaleString() }) => {
    const [count, setCount] = useState(0);
    const ref = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const controls = new (window as any).Framer.animate(0, value, {
            duration,
            onUpdate: (latest) => {
                if(ref.current) {
                  setCount(Math.floor(latest));
                }
            }
        });
        return () => controls.stop();
    }, [value, duration]);

    return <span ref={ref}>{formatter(count)}</span>;
};

// --- LAYOUT COMPONENTS ---

const Sidebar: React.FC = () => {
    const { logout, user } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };
    
    const navItems = [
        { name: 'Dashboard', path: '/', icon: Icons.dashboard, roles: [Role.CLIENT, Role.ADMIN, Role.SUPER_ADMIN] },
        { name: 'Projects', path: '/projects', icon: Icons.projects, roles: [Role.CLIENT, Role.ADMIN, Role.SUPER_ADMIN] },
        { name: 'Billing', path: '/billing', icon: Icons.billing, roles: [Role.CLIENT, Role.ADMIN, Role.SUPER_ADMIN] },
        { name: 'Chat', path: '/chat', icon: Icons.chat, roles: [Role.CLIENT, Role.ADMIN, Role.SUPER_ADMIN] },
        { name: 'AI Assistant', path: '/assistant', icon: Icons.assistant, roles: [Role.CLIENT, Role.ADMIN, Role.SUPER_ADMIN] },
        { name: 'Admin', path: '/admin', icon: Icons.admin, roles: [Role.ADMIN, Role.SUPER_ADMIN] },
    ];
    
    return (
        <aside className="w-64 flex-shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col">
            <div className="h-16 flex items-center px-6 border-b border-gray-800">
                <Logo />
            </div>
            <nav className="flex-1 px-4 py-4">
                <ul className="space-y-2">
                    {navItems.filter(item => user?.role && item.roles.includes(user.role)).map((item) => (
                        <li key={item.name}>
                            <NavLink to={item.path} className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${ isActive ? 'bg-primary-500/10 text-primary-400' : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'}`}>
                                <span className="w-6 h-6">{item.icon}</span>
                                {item.name}
                            </NavLink>
                        </li>
                    ))}
                </ul>
            </nav>
            <div className="px-4 py-4 mt-auto border-t border-gray-800">
                <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-gray-400 hover:bg-gray-800 hover:text-gray-200">
                    <span className="w-6 h-6">{Icons.logout}</span>
                    Sign Out
                </button>
            </div>
        </aside>
    );
};

const Header: React.FC = () => {
    const { user, impersonatedUser, stopImpersonating } = useAuth();
    if (!user) return null;
    
    return (
        <header className="h-16 flex items-center justify-between px-6 bg-gray-950/50 backdrop-blur-sm border-b border-gray-800">
            <div>
                 {impersonatedUser && (
                    <div className="flex items-center gap-4">
                        <div className="bg-yellow-500/20 text-yellow-300 px-3 py-1 rounded-md text-sm font-semibold flex items-center gap-2">
                            {Icons.eye}
                            <span>Viewing as {impersonatedUser.businessName}</span>
                        </div>
                        <Button variant="secondary" onClick={stopImpersonating}>Return to Admin</Button>
                    </div>
                )}
            </div>
            <div className="flex items-center gap-4">
                <span className="text-sm text-gray-400">Welcome, {user.name}</span>
                <img src={user.logo} alt="User Logo" className="w-8 h-8 rounded-full object-cover" />
            </div>
        </header>
    );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const location = useLocation();
    return (
        <div className="flex h-screen bg-gray-950">
            <Sidebar />
            <div className="flex-1 flex flex-col overflow-hidden">
                <Header />
                <main className="flex-1 overflow-y-auto">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={location.pathname}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.3 }}
                            className="p-6 md:p-8"
                        >
                            {children}
                        </motion.div>
                    </AnimatePresence>
                </main>
            </div>
        </div>
    );
};


// --- AUTH & ONBOARDING PAGES ---

const LoginPage: React.FC = () => {
    const [email, setEmail] = useState('client@test.com');
    const [password, setPassword] = useState('password');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const { login } = useAuth();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            const user = await login(email, password);
            if (user.onboardingComplete) {
                navigate('/');
            } else {
                navigate('/onboarding');
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-950">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}>
                <Card className="w-full max-w-md p-8 space-y-6">
                    <div className="text-center">
                        <Logo className="justify-center mb-4" />
                        <h1 className="text-2xl font-bold text-white">Client Portal Login</h1>
                        <p className="text-gray-400">Welcome back to Orca Media.</p>
                    </div>
                    
                    {error && <div className="bg-red-500/20 text-red-400 p-3 rounded-md text-sm">{error}</div>}

                    <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                            <label className="text-sm font-medium text-gray-300">Email</label>
                            <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" required />
                        </div>
                        <div>
                            <div className="flex justify-between items-baseline">
                               <label className="text-sm font-medium text-gray-300">Password</label>
                               <a href="#" className="text-sm text-primary-400 hover:underline">Forgot password?</a>
                            </div>
                            <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
                        </div>
                        <Button type="submit" className="w-full" isLoading={isLoading}>Sign In</Button>
                    </form>

                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-gray-700" />
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="bg-gray-900 px-2 text-gray-400">Or continue with</span>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                        <Button variant="secondary">Google</Button>
                        <Button variant="secondary">Microsoft</Button>
                    </div>

                    <p className="text-center text-xs text-gray-500">
                        Login with 'admin@test.com' or 'superadmin@test.com' for admin roles.
                    </p>
                </Card>
            </motion.div>
        </div>
    );
};

const OnboardingPage: React.FC = () => {
    const { activeUser, updateUserOnboarding } = useAuth();
    const [step, setStep] = useState(activeUser?.onboardingStep || 1);
    const navigate = useNavigate();

    const nextStep = () => {
        const newStep = step + 1;
        setStep(newStep);
        updateUserOnboarding(newStep, false);
    };

    const finishOnboarding = () => {
        updateUserOnboarding(6, true);
        navigate('/');
    };

    const onboardingSteps = [
        {
            title: 'Welcome! Here’s What to Expect',
            content: <div className="aspect-video bg-gray-800 rounded-lg flex items-center justify-center text-gray-500">Video Player Placeholder</div>
        },
        {
            title: 'Contract & First Invoice',
            content: <div className="aspect-video bg-gray-800 rounded-lg flex items-center justify-center text-gray-500">PDF Viewer / Video Placeholder</div>
        },
        {
            title: 'Ad Account Access',
            content: (
                <div className="prose prose-invert max-w-none text-gray-300">
                    <p>Please grant our agency access to your advertising accounts. Follow the instructions below for each platform.</p>
                    <h3 className="text-white">Facebook Business Manager</h3>
                    <ol>
                        <li>Go to Business Settings.</li>
                        <li>Under Users, click Partners.</li>
                        <li>Click Add and grant access to our Partner Business ID: <strong>1234567890</strong>.</li>
                    </ol>
                    <h3 className="text-white">Google Ads</h3>
                    <p>Please provide us with your 10-digit Google Ads account ID (e.g., 123-456-7890) and we will request access.</p>
                </div>
            )
        },
        {
            title: 'Tell Us About Your Audience',
            content: (
                <form className="space-y-4">
                    <div>
                        <label className="text-sm font-medium text-gray-300">Who is your ideal customer?</label>
                        <textarea className="w-full bg-gray-800 border-gray-700 rounded-md p-2 mt-1" rows={3}></textarea>
                    </div>
                    <div>
                        <label className="text-sm font-medium text-gray-300">What are your main products/services?</label>
                        <Input type="text" />
                    </div>
                </form>
            )
        },
        {
            title: 'Book Your Kick-off Call',
            content: <div className="w-full h-[600px] bg-gray-800 rounded-lg flex items-center justify-center text-gray-500">Calendly Embed Placeholder</div>
        },
        {
            title: 'Final Message',
            content: (
                <div>
                    <div className="aspect-video bg-gray-800 rounded-lg flex items-center justify-center text-gray-500 mb-4">Video Player Placeholder</div>
                    <p className="text-center text-gray-300">You're all set! We're excited to get started.</p>
                </div>
            )
        },
    ];

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-950">
            <Card className="w-full max-w-3xl">
                <div className="p-6 border-b border-gray-800">
                    <h1 className="text-2xl font-bold">Client Onboarding</h1>
                    <p className="text-gray-400">Complete these steps to get started.</p>
                </div>
                <div className="flex">
                    <div className="w-1/3 border-r border-gray-800 p-6">
                        <ul className="space-y-2">
                            {onboardingSteps.map((s, i) => (
                                <li key={i} className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${step === i + 1 ? 'bg-primary-500/10 text-primary-400' : 'text-gray-400'} ${step > i + 1 ? 'text-green-400' : ''}`}>
                                    Step {i + 1}: {s.title}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="w-2/3 p-8">
                        <h2 className="text-xl font-semibold mb-4">{onboardingSteps[step-1].title}</h2>
                        <div className="min-h-[300px] mb-6">{onboardingSteps[step-1].content}</div>
                        <div className="flex justify-end">
                            {step < 6 ? (
                                <Button onClick={nextStep}>Next Step</Button>
                            ) : (
                                <Button onClick={finishOnboarding} className="bg-green-600 hover:bg-green-700">Finish Onboarding</Button>
                            )}
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    );
};


// --- CORE APPLICATION PAGES ---

const KpiCard: React.FC<{ title: string; value: number; prefix?: string; suffix?: string; }> = ({ title, value, prefix = "", suffix = "" }) => {
    const formatter = (n: number) => `${prefix}${n.toLocaleString()}${suffix}`;
    return (
        <Card className="p-6">
            <h3 className="text-sm font-medium text-gray-400">{title}</h3>
            <div className="text-3xl font-bold text-white mt-2">
                <AnimatedCountUp value={value} formatter={formatter} />
            </div>
        </Card>
    );
};

const SalesChart: React.FC<{ data: Report[] }> = ({ data }) => {
    const chartData = data.map(r => ({
        name: new Date(r.month).toLocaleString('default', { month: 'short', year: '2-digit' }),
        "Marketing Spend": r.marketingSpend,
        "Sales": r.sales,
    }));
    
    return (
        <Card className="p-6 h-96">
            <h3 className="text-lg font-semibold mb-4">Sales vs. Marketing Spend</h3>
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
                    <XAxis dataKey="name" stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                    <YAxis yAxisId="left" stroke="#00A9FF" tick={{ fill: '#00A9FF' }} />
                    <YAxis yAxisId="right" orientation="right" stroke="#10b981" tick={{ fill: '#10b981' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1F1F26', border: '1px solid #3D3D45' }} />
                    <Legend />
                    <Line yAxisId="left" type="monotone" dataKey="Marketing Spend" stroke="#00A9FF" strokeWidth={2} dot={{r: 4}} activeDot={{ r: 8 }} />
                    <Line yAxisId="right" type="monotone" dataKey="Sales" stroke="#10b981" strokeWidth={2} />
                </LineChart>
            </ResponsiveContainer>
        </Card>
    );
};

const AiSummary: React.FC<{ reports: Report[] }> = ({ reports }) => {
    const [summary, setSummary] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchSummary = async () => {
            setIsLoading(true);
            try {
                const result = await getDashboardSummary(reports);
                setSummary(result);
            } catch (error) {
                setSummary('Could not generate AI summary.');
            } finally {
                setIsLoading(false);
            }
        };

        if (reports.length > 0) {
            fetchSummary();
        } else {
            setIsLoading(false);
            setSummary("Waiting on first data import to generate summary...");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reports]);

    const Icon = summary.startsWith('🔥') ? <span className="text-2xl mr-3">🔥</span> : summary.startsWith('⚠️') ? <span className="text-2xl mr-3">⚠️</span> : null;

    return (
        <Card className="p-6">
            <h3 className="text-lg font-semibold mb-2">AI Summary</h3>
            {isLoading ? (
                <div className="flex items-center gap-2 text-gray-400">
                    <Spinner /> Analyzing data...
                </div>
            ) : (
                <div className="flex items-start">
                    {Icon}
                    <p className="text-gray-300 leading-relaxed">{summary.replace(/^(🔥|⚠️)\s*/, '')}</p>
                </div>
            )}
        </Card>
    );
};


const DashboardPage: React.FC = () => {
    const { activeUser } = useAuth();
    const [reports, setReports] = useState<Report[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (activeUser) {
            setIsLoading(true);
            DUMMY_API.getReports(activeUser.clientId).then(data => {
                setReports(data);
                setIsLoading(false);
            });
        }
    }, [activeUser]);

    if (isLoading) {
        return <div className="flex items-center justify-center h-full"><Spinner className="w-8 h-8"/></div>;
    }
    
    if (reports.length === 0) {
        return (
            <Card className="text-center p-12">
                <h2 className="text-2xl font-bold">Welcome, {activeUser?.name}!</h2>
                <p className="text-gray-400 mt-2">Waiting on first data import...</p>
                <p className="text-gray-500 text-sm mt-1">Your dashboard will appear here once we've processed your first report.</p>
            </Card>
        );
    }
    
    const latestReport = reports[reports.length - 1];

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <KpiCard title="Marketing Spend (This Month)" value={latestReport.marketingSpend} prefix="$" />
                <KpiCard title="Leads Generated (This Month)" value={latestReport.leadsGenerated} />
                <KpiCard title="Sales (This Month)" value={latestReport.sales} prefix="$" />
                <KpiCard title="Cost Per Lead" value={latestReport.costPerLead} prefix="$" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <SalesChart data={reports} />
                </div>
                <div>
                    <AiSummary reports={reports} />
                </div>
            </div>
        </div>
    );
};

const ProjectsPage: React.FC = () => {
    const { activeUser } = useAuth();
    const [projects, setProjects] = useState<Project[]>([]);

    useEffect(() => {
        if(activeUser){
            DUMMY_API.getProjects(activeUser.clientId).then(setProjects);
        }
    }, [activeUser]);

    const statusColors: { [key in ProjectStatus]: string } = {
        [ProjectStatus.ACTIVE]: 'bg-green-500/20 text-green-400',
        [ProjectStatus.PAUSED]: 'bg-yellow-500/20 text-yellow-400',
        [ProjectStatus.COMPLETED]: 'bg-gray-500/20 text-gray-400',
    };

    return (
        <div>
            <h1 className="text-3xl font-bold mb-6">Projects</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map(p => (
                    <Card key={p.projectName} className="p-6 flex flex-col">
                        <div className="flex justify-between items-start">
                           <h2 className="text-xl font-semibold text-white">{p.projectName}</h2>
                           <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[p.status]}`}>{p.status}</span>
                        </div>
                        <p className="text-gray-400 mt-2 text-sm flex-grow">{p.description}</p>
                        <div className="mt-4 pt-4 border-t border-gray-800 text-sm text-gray-500">
                            Deadline: {new Date(p.deadline).toLocaleDateString()}
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    )
};

const BillingPage: React.FC = () => {
    const { activeUser, user } = useAuth();
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    
    useEffect(() => {
        if(activeUser){
            DUMMY_API.getInvoices(activeUser.clientId).then(setInvoices);
        }
    }, [activeUser]);

    const statusColors: { [key in InvoiceStatus]: string } = {
        [InvoiceStatus.PAID]: 'bg-green-500/20 text-green-400',
        [InvoiceStatus.DUE]: 'bg-yellow-500/20 text-yellow-400',
        [InvoiceStatus.OVERDUE]: 'bg-red-500/20 text-red-400',
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold">Billing & Invoices</h1>
                {user?.role !== Role.CLIENT && <Button>Upload New Invoice</Button>}
            </div>
            <Card>
                <table className="w-full text-left">
                    <thead className="border-b border-gray-800">
                        <tr>
                            <th className="p-4 text-sm font-semibold text-gray-400">Invoice #</th>
                            <th className="p-4 text-sm font-semibold text-gray-400">Amount</th>
                            <th className="p-4 text-sm font-semibold text-gray-400">Due Date</th>
                            <th className="p-4 text-sm font-semibold text-gray-400">Status</th>
                            <th className="p-4 text-sm font-semibold text-gray-400"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {invoices.map(inv => (
                            <tr key={inv.invoiceNumber} className="border-b border-gray-800 last:border-0">
                                <td className="p-4 text-gray-200">{inv.invoiceNumber}</td>
                                <td className="p-4 text-gray-200">${inv.amount.toLocaleString()}</td>
                                <td className="p-4 text-gray-300">{new Date(inv.dueDate).toLocaleDateString()}</td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[inv.status]}`}>{inv.status}</span>
                                </td>
                                <td className="p-4 text-right">
                                    <a href={inv.invoiceLink} target="_blank" rel="noreferrer">
                                        <Button variant="secondary">Download / Pay</Button>
                                    </a>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Card>
        </div>
    );
};

const ChatPage: React.FC = () => {
    const { activeUser, user } = useAuth();
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [clients, setClients] = useState<User[]>([]);
    const [selectedClient, setSelectedClient] = useState(activeUser?.clientId);
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if(user?.role === Role.ADMIN || user?.role === Role.SUPER_ADMIN) {
            DUMMY_API.getAllClients().then(setClients);
        }
    }, [user]);

    useEffect(() => {
        if(selectedClient){
            DUMMY_API.getChatMessages(selectedClient).then(setMessages);
        }
    }, [selectedClient]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if(!newMessage.trim() || !selectedClient) return;
        
        const msg: ChatMessage = {
            id: Date.now().toString(),
            message: newMessage,
            sender: user?.role === Role.CLIENT ? 'user' : 'agent',
            timestamp: new Date().toISOString(),
            clientId: selectedClient,
        };
        
        DUMMY_API.addChatMessage(msg);
        setMessages(prev => [...prev, msg]);
        setNewMessage('');
    };

    return (
        <div className="flex h-[calc(100vh-8rem)]">
            {(user?.role === Role.ADMIN || user?.role === Role.SUPER_ADMIN) && (
                <div className="w-1/4 border-r border-gray-800 pr-4">
                    <h2 className="text-xl font-semibold p-4 border-b border-gray-800">Client Chats</h2>
                    <ul>
                        {clients.map(c => (
                            <li key={c.clientId} onClick={() => setSelectedClient(c.clientId)}
                                className={`p-4 cursor-pointer border-l-4 ${selectedClient === c.clientId ? 'border-primary-500 bg-gray-800' : 'border-transparent hover:bg-gray-800/50'}`}>
                                {c.businessName}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            <div className="flex-1 flex flex-col">
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map(msg => (
                        <div key={msg.id} className={`flex items-end gap-2 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.sender !== 'user' && <img src={DUMMY_API.ORCA_LOGO} className="w-8 h-8 rounded-full" />}
                            <div className={`max-w-md p-3 rounded-lg ${msg.sender === 'user' ? 'bg-primary-500 text-white' : 'bg-gray-700 text-gray-200'}`}>
                                <p>{msg.message}</p>
                                <p className="text-xs opacity-70 mt-1">{new Date(msg.timestamp).toLocaleTimeString()}</p>
                            </div>
                            {msg.sender === 'user' && <img src={activeUser?.logo} className="w-8 h-8 rounded-full" />}
                        </div>
                    ))}
                    <div ref={messagesEndRef} />
                </div>
                <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-800 flex items-center gap-4">
                    <Input value={newMessage} onChange={e => setNewMessage(e.target.value)} placeholder="Type your message..." />
                    <Button type="submit">{Icons.send}</Button>
                </form>
            </div>
        </div>
    );
};

const AIAssistantPage: React.FC = () => {
    const { activeUser } = useAuth();
    const [history, setHistory] = useState<{ query: string, response: string }[]>([]);
    const [query, setQuery] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [streamingResponse, setStreamingResponse] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const handleQuery = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim() || !activeUser) return;
        
        setIsLoading(true);
        const currentQuery = query;
        setQuery('');
        setStreamingResponse('');
        setHistory(prev => [...prev, { query: currentQuery, response: '' }]);

        try {
            const reports = await DUMMY_API.getReports(activeUser.clientId);
            const stream = await getAIAssistantResponseStream(currentQuery, reports);
            
            let fullResponse = "";
            for await (const chunk of stream) {
                fullResponse += chunk.text;
                setStreamingResponse(fullResponse);
            }

            setHistory(prev => {
                const newHistory = [...prev];
                newHistory[newHistory.length - 1].response = fullResponse;
                return newHistory;
            });

        } catch (error) {
             setHistory(prev => {
                const newHistory = [...prev];
                newHistory[newHistory.length - 1].response = "Sorry, I couldn't get a response right now.";
                return newHistory;
            });
        } finally {
            setIsLoading(false);
            setStreamingResponse('');
        }
    };

     useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [history, streamingResponse]);
    
    return (
        <div className="flex flex-col h-[calc(100vh-8rem)]">
            <div className="text-center mb-6">
                <h1 className="text-3xl font-bold">AI Assistant</h1>
                <p className="text-gray-400">Ask questions about your marketing performance.</p>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {history.map((item, index) => (
                    <React.Fragment key={index}>
                        <div className="flex justify-end">
                            <div className="bg-primary-500 text-white p-3 rounded-lg max-w-2xl">{item.query}</div>
                        </div>
                        <div className="flex justify-start">
                            <div className="bg-gray-700 text-gray-200 p-3 rounded-lg max-w-2xl prose prose-invert">
                                {item.response ? <p>{item.response}</p> : <div className="flex items-center gap-2"><Spinner /> Orca AI is thinking...</div>}
                            </div>
                        </div>
                    </React.Fragment>
                ))}
                {streamingResponse && (
                    <div className="flex justify-start">
                        <div className="bg-gray-700 text-gray-200 p-3 rounded-lg max-w-2xl prose prose-invert">
                           {streamingResponse}
                           <span className="inline-block w-2 h-4 bg-gray-200 animate-pulse ml-1" />
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <form onSubmit={handleQuery} className="p-4 border-t border-gray-800 flex items-center gap-4">
                <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="e.g., How's my CPL trending?" disabled={isLoading} />
                <Button type="submit" isLoading={isLoading}>Ask Orca AI</Button>
            </form>
        </div>
    );
};

const CsvUploader: React.FC<{ client: User; onUpload: () => void; }> = ({ client, onUpload }) => {
    const [file, setFile] = useState<File | null>(null);
    const [previewData, setPreviewData] = useState<any[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [message, setMessage] = useState('');

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            setFile(selectedFile);
            Papa.parse(selectedFile, {
                header: true,
                skipEmptyLines: true,
                preview: 5,
                complete: (results: any) => {
                    setPreviewData(results.data);
                }
            });
        }
    };

    const handleImport = async () => {
        if (!file) return;
        setIsUploading(true);
        setMessage('');
        try {
            await DUMMY_API.uploadCsv(client.clientId, file);
            setMessage('Successfully imported data!');
            setTimeout(() => {
                setMessage('');
                setFile(null);
                setPreviewData([]);
                onUpload();
            }, 2000);
        } catch (error: any) {
            setMessage(`Upload failed: ${error.message}`);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <Card className="p-6 mt-4">
            <h3 className="font-semibold">Upload Report for {client.businessName}</h3>
            <div className="mt-4">
                <Input type="file" accept=".csv" onChange={handleFileChange} />
            </div>
            {previewData.length > 0 && (
                <div className="mt-4">
                    <h4 className="text-sm font-medium text-gray-400">Preview:</h4>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm mt-2">
                           <thead className="bg-gray-800">
                               <tr>{Object.keys(previewData[0]).map(k => <th key={k} className="p-2">{k}</th>)}</tr>
                           </thead>
                           <tbody className="divide-y divide-gray-800">
                               {previewData.map((row, i) => <tr key={i}>{Object.values(row).map((v: any, j) => <td key={j} className="p-2 whitespace-nowrap">{v}</td>)}</tr>)}
                           </tbody>
                        </table>
                    </div>
                    <Button onClick={handleImport} isLoading={isUploading} className="mt-4">Import Data</Button>
                    {message && <p className="mt-2 text-sm text-green-400">{message}</p>}
                </div>
            )}
        </Card>
    );
};

const AdminPage: React.FC = () => {
    const { impersonate } = useAuth();
    const [clients, setClients] = useState<User[]>([]);
    const [allReports, setAllReports] = useState<Report[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [uploadClient, setUploadClient] = useState<User | null>(null);

    const refreshData = () => {
        DUMMY_API.getAllClients().then(setClients);
        DUMMY_API.getAllReports().then(setAllReports);
        setUploadClient(null);
    }
    
    useEffect(() => {
        refreshData();
    }, []);

    const filteredClients = clients.filter(c => c.businessName.toLowerCase().includes(searchTerm.toLowerCase()));

    const totalSpend = allReports.reduce((sum, r) => sum + r.marketingSpend, 0);
    const totalLeads = allReports.reduce((sum, r) => sum + r.leadsGenerated, 0);
    const avgCpl = totalLeads > 0 ? totalSpend / totalLeads : 0;
    
    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-bold">Admin God Mode</h1>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <KpiCard title="All Clients Ad Spend" value={totalSpend} prefix="$" />
                <KpiCard title="All Clients Total Leads" value={totalLeads} />
                <KpiCard title="Avg. Cost Per Lead" value={avgCpl} prefix="$" />
                <KpiCard title="Active Clients" value={clients.length} />
            </div>

            <Card className="p-6">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold">All Clients</h2>
                    <Input placeholder="Search clients..." className="w-64" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="border-b border-gray-800">
                            <tr>
                                <th className="p-4 text-sm font-semibold text-gray-400">Client</th>
                                <th className="p-4 text-sm font-semibold text-gray-400">Start Date</th>
                                <th className="p-4 text-sm font-semibold text-gray-400">Role</th>
                                <th className="p-4 text-sm font-semibold text-gray-400 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredClients.map(client => (
                                <tr key={client.clientId} className="border-b border-gray-800 last:border-0">
                                    <td className="p-4 flex items-center gap-3">
                                        <img src={client.logo} alt={client.businessName} className="w-8 h-8 rounded-full object-cover" />
                                        <div>
                                            <div className="font-medium text-white">{client.businessName}</div>
                                            <div className="text-sm text-gray-400">{client.email}</div>
                                        </div>
                                    </td>
                                    <td className="p-4 text-gray-300">{new Date(client.startDate).toLocaleDateString()}</td>
                                    <td className="p-4 text-gray-300">{client.role}</td>
                                    <td className="p-4 text-right">
                                        <div className="flex gap-2 justify-end">
                                            <Button variant="secondary" onClick={() => impersonate(client.clientId)}>{Icons.eye}</Button>
                                            <Button variant="secondary" onClick={() => setUploadClient(client)}>{Icons.upload}</Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            {uploadClient && <CsvUploader client={uploadClient} onUpload={refreshData} />}
        </div>
    );
};


// --- ROUTING ---

const ProtectedRoute: React.FC<{ children: React.ReactNode, roles?: Role[] }> = ({ children, roles }) => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  if (!user?.onboardingComplete && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  if (user?.onboardingComplete && location.pathname === '/onboarding') {
    return <Navigate to="/" replace />;
  }
  
  if (roles && user?.role && !roles.includes(user.role)) {
      return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const AppRoutes = () => {
    return (
        <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />
            
            <Route path="/" element={<ProtectedRoute><Layout><DashboardPage /></Layout></ProtectedRoute>} />
            <Route path="/projects" element={<ProtectedRoute><Layout><ProjectsPage /></Layout></ProtectedRoute>} />
            <Route path="/billing" element={<ProtectedRoute><Layout><BillingPage /></Layout></ProtectedRoute>} />
            <Route path="/chat" element={<ProtectedRoute><Layout><ChatPage /></Layout></ProtectedRoute>} />
            <Route path="/assistant" element={<ProtectedRoute><Layout><AIAssistantPage /></Layout></ProtectedRoute>} />
            <Route path="/admin" element={
                <ProtectedRoute roles={[Role.ADMIN, Role.SUPER_ADMIN]}>
                    <Layout><AdminPage /></Layout>
                </ProtectedRoute>
            } />
            
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
};

export default function App() {
  return (
    <AuthProvider>
        <HashRouter>
            <AppRoutes />
        </HashRouter>
    </AuthProvider>
  );
}