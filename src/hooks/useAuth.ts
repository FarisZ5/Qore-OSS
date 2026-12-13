import { useContext } from 'react';
import { AuthContext } from '../contexts/AuthProvider';
import type { AuthContextType } from '../contexts/AuthProvider';

/**
 * Hook to access auth state and methods.
 * Must be used within an <AuthProvider>.
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an <AuthProvider>');
  }
  return context;
}
