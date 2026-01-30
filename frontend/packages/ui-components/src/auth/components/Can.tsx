import React from 'react';
import { useRBAC } from '../RBACContext';

interface CanProps {
    resource: string;
    action: string;
    scope?: string;
    children: React.ReactNode;
    fallback?: React.ReactNode;
}

/**
 * A declarative component to guard UI elements based on RBAC permissions.
 * 
 * Usage:
 * <Can resource="vendors" action="delete">
 *   <Button>Delete</Button>
 * </Can>
 */
export function Can({ resource, action, scope, children, fallback = null }: CanProps) {
    const { can, hasScope } = useRBAC();

    const isAuthorized = scope
        ? hasScope(resource, action, scope)
        : can(resource, action);

    if (!isAuthorized) {
        return <>{fallback}</>;
    }

    return <>{children}</>;
}
