// Pickleball Launchpad: the event landing template with interest in place of sign-ups.
import { EventLandingTemplate } from '../../../components/home-shell/EventLandingTemplate';
import { LaunchpadInterest } from './launchpad-interest';

export default function LaunchpadEvent() {
    return (
        <EventLandingTemplate
            back="/events"
            title="Pickleball Launchpad"
            kicker="Pickleball · Private event"
            open={false}
            statusLabel="Sign-ups not open yet"
            partners={[]}
            date={{ primary: 'Date', secondary: 'To be announced' }}
            place={{ primary: 'Venue', secondary: 'To be announced' }}
            aboutTitle="A private pickleball event."
            about="Mark yourself as interested while we get the next one ready."
            action={<LaunchpadInterest />}
        />
    );
}
