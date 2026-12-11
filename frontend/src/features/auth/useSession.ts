import { useSyncExternalStore } from 'react';
import { sessionStore } from '../../api/session-store';

export const useSession = () => useSyncExternalStore(sessionStore.subscribe, sessionStore.get);
