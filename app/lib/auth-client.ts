import { createAuthClient } from "better-auth/react"

const API_BASE_URL = "http://localhost:3000";

// Create auth client with dynamic tenant support
export const createOrgAuthClient = (orgId: string) => {
    return createAuthClient({
        baseURL: API_BASE_URL,
        fetchOptions: {
            headers: {
                "x-org-id": orgId,
            },
            credentials: "include", // Important for cross-origin cookies
        },
    });
};

// Default client (for session checks, etc.)
export const authClient = createAuthClient({
    baseURL: API_BASE_URL,
    fetchOptions: {
        headers: {
            "x-org-id": "default",
        },
        credentials: "include",
    },
});

export const { 
    signIn, 
    signUp, 
    signOut,
    useSession, 
    getSession,
    requestPasswordReset,
    resetPassword,
} = authClient;

const triggerSessionRefresh = () => {
    try {
        authClient.$store.notify("$sessionSignal");
    } catch (error) {
        console.error("[Auth Client] Failed to refresh session cache", error);
    }
};

// Helper to sign up with a specific tenant
export const signUpWithTenant = async (
    orgId: string, 
    data: { email: string; password: string; name: string }
) => {
    await setOrgCookie(orgId);
        const client = createOrgAuthClient(orgId);
    const response = await client.signUp.email(data);
    if (!response?.error) {
        triggerSessionRefresh();
    }
    return response;
};

// Helper to sign in with a specific tenant
export const signInWithTenant = async (
    orgId: string, 
    data: { email: string; password: string }
) => {
    await setOrgCookie(orgId);
    const client = createOrgAuthClient(orgId);
    const response = await client.signIn.email(data);
    if (!response?.error) {
        triggerSessionRefresh();
    }
    return response;
};

// Helper to set tenant cookie on the server
const setOrgCookie = async (orgId: string): Promise<boolean> => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/auth/set-org-cookie`, {
            method: 'GET',
            headers: {
                'x-org-id': orgId,
            },
            credentials: 'include', // Important to receive and store the cookie
        });
        
        if (!response.ok) {
            console.error('Failed to set tenant cookie');
            return false;
        }
        
        const data = await response.json();
        console.log('[Auth Client] Tenant cookie set:', data);
        return true;
    } catch (error) {
        console.error('Error setting tenant cookie:', error);
        return false;
    }
};

// Helper to sign in with Google for a specific tenant
export const signInWithGoogle = async (
    orgId: string,
    callbackPath: string = "/dashboard"
) => {
    // Step 1: Set the tenant cookie on the server FIRST
    // This cookie will be available during the OAuth callback
    const cookieSet = await setOrgCookie(orgId);
    
    if (!cookieSet) {
        throw new Error('Failed to initialize authentication. Please try again.');
    }
    
    // Step 2: Now initiate the OAuth flow
    // The cookie is already set, so it will be available on callback
    const client = createOrgAuthClient(orgId);
    const callbackURL = (() => {
        if (/^https?:\/\//i.test(callbackPath)) {
            return callbackPath;
        }
        if (typeof window !== "undefined") {
            return new URL(callbackPath, window.location.origin).toString();
        }
        // Fallback for non-browser environments
        return `http://localhost:5173${callbackPath}`;
    })();
    return client.signIn.social({
        provider: "google",
        callbackURL,
    });
};

// Helper to request password reset for a specific tenant
export const forgetPasswordWithTenant = async (
    orgId: string,
    email: string,
    redirectTo: string = "/reset-password"
) => {
    await setOrgCookie(orgId);
    const client = createOrgAuthClient(orgId);
    const callbackURL = (() => {
        if (/^https?:\/\//i.test(redirectTo)) {
            return redirectTo;
        }
        if (typeof window !== "undefined") {
            return new URL(redirectTo, window.location.origin).toString();
        }
        return `http://localhost:5173${redirectTo}`;
    })();
    return client.requestPasswordReset({
        email,
        redirectTo: callbackURL,
    });
};

// Helper to reset password with token for a specific tenant
export const resetPasswordWithTenant = async (
        orgId: string,
    token: string,
    newPassword: string
) => {
    await setOrgCookie(orgId);
    const client = createOrgAuthClient(orgId);
    return client.resetPassword({
        token,
        newPassword,
    });
};
