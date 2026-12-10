import { Navigate } from 'react-router-dom';
import { getToken } from './cookies.helpers';
import { path } from '../../src/navigation/commanPaths';

// Wraps the /login route — if already logged in, "Sign in" opens the player's profile
export const AuthWrapper = ({ children }: WrapperProps) => {
    return getToken() ? <Navigate to={path.profile} replace /> : children;
};

// Wraps pages that truly require a logged-in user (My Bookings, Profile, Wallets)
// Guests are sent to /login, NOT bounced away from the public home page
export const ProtectedComponentWrapper = ({ children }: WrapperProps) => {
    return getToken() ? children : <Navigate to={path.login} replace />;
};
