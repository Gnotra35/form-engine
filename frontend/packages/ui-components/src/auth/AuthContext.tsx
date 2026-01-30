import * as React from 'react';
// @ts-nocheck
import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

interface User {
    id: string;
    email: string;
    name: string;
    role: string;
    avatar?: string;
    // Enriched profile fields
    company_name?: string;
    first_name?: string;
    last_name?: string;
    phone?: string;
    address?: string;
    pricing_slab?: string;
    contact_person?: string;
    industry?: string;
    notes?: string;
}


interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (userData: User) => void;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    const refreshUser = async () => {
        try {
            const response = await api.get('/auth/me');
            setUser(response.data);
        } catch (error) {
            setUser(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Skip fetching user if we are on the login page to avoid refresh loops
        if (window.location.pathname === '/login') {
            setLoading(false);
            return;
        }
        refreshUser();
    }, []);

    const login = (userData: User) => {
        setUser(userData);
    };

    const logout = async () => {
        try {
            await api.post('/auth/logout');
        } finally {
            setUser(null);
            window.location.href = '/login';
        }
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}


