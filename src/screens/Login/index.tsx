import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Phone, ArrowRight, ArrowLeft, User } from 'lucide-react';
import logo from '../../assets/playpass-logo-white.png';
import { useMutation } from '@tanstack/react-query';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import {
    userLogin,
    resendOtp,
    verifyOtp,
    updateUserName,
} from '../../api/adapters/auth';
import { setToken } from '../../utils/cookies.helpers';
import { toast } from 'sonner';
import { path } from '../../navigation/commanPaths';

const RESEND_COOLDOWN = 60;

const Login = () => {
    const [step, setStep] = useState<'phone' | 'otp' | 'name'>('phone');
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [resendTimer, setResendTimer] = useState(0);
    const navigate = useNavigate();
    const location = useLocation();
    const returnTo = (location.state as { from?: string } | null)?.from || path.home;

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('reason') === 'banned') {
            toast.error(
                'Your account has been banned. Please contact support.',
                { duration: 6000 },
            );
            // Clean the URL without reloading
            window.history.replaceState({}, '', window.location.pathname);
        }
    }, []);

    useEffect(() => {
        if (resendTimer <= 0) return;
        const interval = setInterval(() => {
            setResendTimer((prev) => prev - 1);
        }, 1000);
        return () => clearInterval(interval);
    }, [resendTimer]);

    const { mutate: login, isPending } = useMutation({
        mutationFn: (data: UserLogin) => userLogin(data),
        onSuccess: () => {
            setStep('otp');
            setOtp('');
            setResendTimer(RESEND_COOLDOWN);
            toast.success('OTP sent successfully!');
        },
        onError: (error) => {
            toast.error(error.message);
        },
    });

    const { mutate: verifyOtpMutation, isPending: isOtpPending } = useMutation({
        mutationFn: (data: VerifyOtp) => verifyOtp(data),
        onSuccess: async (data) => {
            setToken(data.data.token);
            if (data.data.isNewUser) {
                setStep('name');
            } else {
                toast.success('Login successful!');
                navigate(returnTo);
            }
        },
        onError: (error) => {
            toast.error(error.message);
        },
    });

    const { mutate: resendOtpMutation, isPending: isResendOtpPending } =
        useMutation({
            mutationFn: (data: ResendOtp) => resendOtp(data),
            onSuccess: () => {
                toast.success('OTP resent successfully!');
                setResendTimer(RESEND_COOLDOWN);
            },
            onError: (error) => {
                toast.error(error.message);
            },
        });

    const { mutate: submitName, isPending: isNamePending } = useMutation({
        mutationFn: (data: UpdateUserName) => updateUserName(data),
        onSuccess: () => {
            toast.success('Welcome to PlayPass!');
            navigate(returnTo);
        },
        onError: (error) => {
            toast.error(error.message);
        },
    });

    const handlePhoneSubmit = () => {
        if (!phone.trim()) return;
        login({ phone });
    };

    const handleOtpSubmit = () => {
        if (!otp.trim()) return;
        verifyOtpMutation({ phone, otp });
    };

    const handleResend = () => {
        if (resendTimer > 0 || isResendOtpPending) return;
        resendOtpMutation({ phone });
    };

    const handleNameSubmit = () => {
        if (!firstName.trim() || !lastName.trim()) return;
        submitName({ firstName: firstName.trim(), lastName: lastName.trim() });
    };

    const field = 'h-14 rounded-2xl border-input bg-secondary/50 text-base placeholder:text-muted-foreground/60';
    const primaryBtn = 'h-14 w-full rounded-2xl text-base font-bold';

    return (
        <div className="player-signin flex min-h-svh flex-col bg-background text-foreground">
            <header className="flex items-center justify-between px-5 py-5 sm:px-8">
                <Link to="/" aria-label="PlayPass home">
                    <img src={logo} alt="PlayPass" className="h-7 w-auto" />
                </Link>
                <Button asChild variant="outline" size="icon" className="h-11 w-11 rounded-full bg-secondary/50">
                    <Link to="/" aria-label="Back to home">
                        <ArrowLeft />
                    </Link>
                </Button>
            </header>

            <main className="flex flex-1 items-center justify-center px-5 pb-28 pt-8 sm:px-8">
                <div className="w-full max-w-[420px]">
                    <section className="player-signin-card p-6 sm:p-8" aria-labelledby="signin-title">
                        <div className="mb-8 flex items-center gap-2 text-sm font-medium text-muted-foreground">
                            <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                            Player sign in
                        </div>

                        {step === 'phone' ? (
                            <div key="phone" className="player-signin-step space-y-7">
                                <div>
                                    <h1 id="signin-title" className="text-4xl font-extrabold leading-tight">
                                        Welcome
                                    </h1>
                                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Enter your mobile number to get started</p>
                                </div>

                                <div className="space-y-4">
                                    <div className="relative">
                                        <Phone className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                                        <Input
                                            aria-label="Mobile number"
                                            placeholder="Your mobile number"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                            onKeyDown={(e) => e.key === 'Enter' && handlePhoneSubmit()}
                                            className={`${field} pl-12`}
                                            autoFocus
                                            type="tel"
                                            inputMode="numeric"
                                            autoComplete="tel-national"
                                        />
                                    </div>

                                    <Button onClick={handlePhoneSubmit} className={primaryBtn} disabled={!phone.trim() || isPending}>
                                        {isPending ? 'Sending…' : 'Send OTP'}
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                </div>

                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    By continuing, you agree to our Terms of Service and Privacy Policy.
                                </p>
                            </div>
                        ) : step === 'otp' ? (
                            <div key="otp" className="player-signin-step space-y-7">
                                <div>
                                    <Button
                                        variant="ghost"
                                        onClick={() => setStep('phone')}
                                        className="-ml-3 mb-5 gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                                    >
                                        <ArrowLeft className="h-4 w-4" />
                                        Change number
                                    </Button>
                                    <h1 id="signin-title" className="text-3xl font-extrabold leading-tight">
                                        Verify your number
                                    </h1>
                                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                                        We sent a 4-digit code to <span className="break-all font-medium text-foreground">{phone}</span>
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <Input
                                        placeholder="Enter OTP"
                                        aria-label="Verification code"
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                        onKeyDown={(e) => e.key === 'Enter' && handleOtpSubmit()}
                                        className={`${field} text-center text-xl font-semibold`}
                                        maxLength={4}
                                        autoFocus
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                    />

                                    <Button onClick={handleOtpSubmit} className={primaryBtn} disabled={!otp.trim() || isOtpPending}>
                                        {isOtpPending ? 'Verifying…' : 'Verify & Continue'}
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>

                                    <Button
                                        variant="ghost"
                                        className="h-auto min-h-11 w-full flex-wrap whitespace-normal text-center text-sm text-muted-foreground hover:text-primary"
                                        onClick={handleResend}
                                        disabled={resendTimer > 0 || isResendOtpPending}
                                    >
                                        {isResendOtpPending ? (
                                            'Resending…'
                                        ) : resendTimer > 0 ? (
                                            <>
                                                Resend code in{' '}
                                                <span className="font-medium text-primary">
                                                    {String(Math.floor(resendTimer / 60)).padStart(2, '0')}:{String(resendTimer % 60).padStart(2, '0')}
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                Didn't receive a code? <span className="font-medium text-primary">Resend</span>
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div key="name" className="player-signin-step space-y-7">
                                <div>
                                    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                                        <User className="h-6 w-6 text-primary" />
                                    </div>
                                    <h1 id="signin-title" className="text-3xl font-extrabold leading-tight">
                                        What's your name?
                                    </h1>
                                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">This is how hosts and other players will see you.</p>
                                </div>

                                <div className="space-y-4">
                                    <Input
                                        aria-label="First name"
                                        placeholder="First name"
                                        value={firstName}
                                        onChange={(e) => setFirstName(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleNameSubmit()}
                                        className={field}
                                        autoFocus
                                        maxLength={50}
                                    />
                                    <Input
                                        aria-label="Last name"
                                        placeholder="Last name"
                                        value={lastName}
                                        onChange={(e) => setLastName(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleNameSubmit()}
                                        className={field}
                                        maxLength={50}
                                    />
                                    <Button
                                        onClick={handleNameSubmit}
                                        className={primaryBtn}
                                        disabled={!firstName.trim() || !lastName.trim() || isNamePending}
                                    >
                                        {isNamePending ? 'Saving…' : 'Continue'}
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </section>
                </div>
            </main>
        </div>
    );
};

export default Login;
