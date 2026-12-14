// Page background, soft colour circles and the plain top row shared by the events pages (from the prototype's HomeShell).
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import logo from '../../assets/playpass-logo-white.png';
import './home.css';

export const Logo = () => <img src={logo} alt="PlayPass" />;

const LIME = '74 92% 55%',
    TEAL = '190 55% 42%';
const ORBS = [
    { side: 'right', off: '-12rem', top: '-12rem', size: '26rem', tone: LIME, a: 0.11 },
    { side: 'left', off: '-12rem', top: '10rem', size: '24rem', tone: TEAL, a: 0.18 },
    { side: 'right', off: '-9rem', top: '42rem', size: '22rem', tone: LIME, a: 0.09 },
    { side: 'left', off: '-10rem', top: '68rem', size: '24rem', tone: TEAL, a: 0.16 },
    { side: 'right', off: '-10rem', top: '96rem', size: '22rem', tone: LIME, a: 0.1 },
    { side: 'left', off: '-8rem', top: '126rem', size: '22rem', tone: TEAL, a: 0.14 },
    { side: 'right', off: '-8rem', top: '156rem', size: '20rem', tone: LIME, a: 0.08 },
];

export function HomeShell({ back, signIn = true, children }: { back?: boolean | string; signIn?: boolean; children: ReactNode }) {
    return (
        <div className="pp-home">
            <div className="pp-orbs" aria-hidden="true">
                {ORBS.map((o, i) => (
                    <i key={i} className="pp-orb" style={{ top: o.top, [o.side]: o.off, width: o.size, height: o.size, background: `hsl(${o.tone} / ${o.a})` }} />
                ))}
            </div>
            <div className="pp-page">
                <header className="pp-bar">
                    {back && (
                        <Link to={typeof back === 'string' ? back : '/'} className="pp-round" aria-label={typeof back === 'string' ? 'Back' : 'Back to home'}>
                            <ChevronLeft size={20} strokeWidth={2.2} />
                        </Link>
                    )}
                    <Link to="/" className="pp-logo" aria-label="PlayPass home">
                        <Logo />
                    </Link>
                    {signIn && (
                        <Link to="/login" className="pp-signin">
                            Sign in
                        </Link>
                    )}
                </header>
                {children}
            </div>
        </div>
    );
}
