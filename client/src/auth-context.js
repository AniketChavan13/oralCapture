import { createContext } from 'react';

// logout is null on the login screen, so the Logout button only shows when signed in
export const AuthContext = createContext({ logout: null });
