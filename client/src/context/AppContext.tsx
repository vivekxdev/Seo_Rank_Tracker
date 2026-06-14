
import type { AxiosInstance } from 'axios';
import axios from 'axios';
import { createContext, useEffect, useCallback, useState, type ReactNode } from 'react';

interface User {
    id: string;
    name: string;
    email: string;
    plan: string;
    analysisCount?: number;
}
interface AppContextType {
    user: User | null;
    token: string | null;
    loading: boolean;
    api: AxiosInstance;
    login: (email: string, password: string) => Promise<{success: boolean; message: string}>;
    register: (name: string, email: string, password: string) => Promise<{success: boolean; message: string}>;
    logout: () => void;
}

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children:  ReactNode }) {
    // Provider implementation

    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
    const [loading, setLoading] = useState<boolean>(!!localStorage.getItem('token'));

    // Axios instance with base URL and auth header
    const api = axios.create({
        baseURL: BACKEND_URL,
    });

    // Update axios headers when token changes
    api.interceptors.request.use(config => {
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    });

    const loadUser = useCallback(async () => {
        if (!token) {
            return;
        }

        try {
            const { data } = await api.get('/api/auth/profile');
            if (data.success) {
                setUser(data.user);
            }
        } catch (error) {
            // If the token is invalid or expired the server may return 401/400.
            // Treat those as expected auth failures (clear local token silently).
            // Only log unexpected errors.
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const err: any = error;
            const status = err?.response?.status;
            if (status && (status === 401 || status === 400)) {
                setUser(null);
                setToken(null);
                localStorage.removeItem('token');
            } else {
                console.error('Failed to load user:', error);
                setUser(null);
                setToken(null);
                localStorage.removeItem('token');
            }
        } finally {
            setLoading(false);
        }
    }, [api, token]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void loadUser();
        }, 0);

        return () => clearTimeout(timer);
    }, [loadUser]);

    const login = async (email: string, password: string) => {
        try {
            const res = await axios.post(`${BACKEND_URL}/api/auth/login`, { email, password });
            if (res.data.success) {
                setToken(res.data.token);
                setUser(res.data.user);
                localStorage.setItem('token', res.data.token);
                return { success: true, message: 'Login successful' };
            }
            return { success: false, message: res.data.message || 'Login failed' };
        } catch (error) {
            console.error('Login failed:', error);
            return { success: false, message: 'An error occurred during login' };
        } 
    };

    const register = async (name: string, email: string, password: string) => {
        try {
            const res = await axios.post(`${BACKEND_URL}/api/auth/register`, { name, email, password });
            if (res.data.success) {
                setToken(res.data.token);
                setUser(res.data.user);
                localStorage.setItem('token', res.data.token);
                return { success: true, message: 'Registration successful' };
            }
            return { success: false, message: res.data.message || 'Registration failed' };
        } catch (error) {
            console.error('Registration failed:', error);
            return { success: false, message: 'An error occurred during registration' };
        }
    };
     const logout = () => {
        setUser(null);
        setToken(null);
        localStorage.removeItem('token');
    }

    const value: AppContextType = { user, token, loading, api, login, register, logout };

    return <AppContext.Provider value={value}>
        {children}
    </AppContext.Provider>
}

export { AppContext };