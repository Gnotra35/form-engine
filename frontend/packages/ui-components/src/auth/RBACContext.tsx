import * as React from 'react';
import { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../utils/api';

interface RBACContextType {
    permissions: string[];
    can: (resource: string, action: string) => boolean;
    hasScope: (resource: string, action: string, scope: string) => boolean;
    isLoading: boolean;
    refresh: () => Promise<void>;
}

const RBACContext = createContext<RBACContextType | undefined>(undefined);

export function RBACProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth();
    const [permissions, setPermissions] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const fetchPermissions = async () => {
        if (!user) {
            setPermissions([]);
            return;
        }

        // Use permissions directly from the enriched user object if available
        if ('permissions' in user && Array.isArray((user as any).permissions)) {
            setPermissions((user as any).permissions);
        } else {
            // Fallback for older sessions or if permissions missing (should ideally not happen with new backend)
            setPermissions([]);
        }
    };

    useEffect(() => {
        fetchPermissions();
    }, [user]);

    const can = useMemo(() => (resource: string, action: string) => {
        if (!user) return false;
        // Super Admins bypass everything
        if (user.role.toUpperCase() === 'SUPER_ADMIN') return true;

        // Check if any permission starts with resource:action
        const targetPrefix = `${resource}:${action}:`;
        return permissions.some(p => p.startsWith(targetPrefix));
    }, [permissions, user]);

    const hasScope = useMemo(() => (resource: string, action: string, scope: string) => {
        if (!user) return false;
        if (user.role.toUpperCase() === 'SUPER_ADMIN') return true;

        const target = `${resource}:${action}:${scope}`;
        return permissions.includes(target);
    }, [permissions, user]);

    return (
        <RBACContext.Provider value={{ permissions, can, hasScope, isLoading, refresh: fetchPermissions }}>
            {children}
        </RBACContext.Provider>
    );
}

export function useRBAC() {
    const context = useContext(RBACContext);
    if (context === undefined) {
        throw new Error('useRBAC must be used within an RBACProvider');
    }
    return context;
}
