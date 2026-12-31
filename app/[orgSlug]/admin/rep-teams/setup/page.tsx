import RepTeamsSetup from '@/components/admin/kit/club/RepTeamsSetup';

/**
 * Rep teams › SETUP (Club seats Stage 5, Session 5B, ask 3). The Rep teams layout has already decided, on the server, that the
 * reader opens Rep teams; everyone who does may READ these two settings, and only the owner and admins get the pencil (the
 * route refuses anyone else's save).
 */
export default function RepTeamsSetupTab() {
  return <RepTeamsSetup />;
}
