'use client';

import { useEffect, useState } from 'react';
import { ref, onValue, set, remove, onDisconnect } from 'firebase/database';
import { rtdb } from '@/lib/firebase/client';

export function usePodcastPresence(podcastId: string, user: { uid: string; name: string; avatarUrl?: string } | null) {
  const [onlineMembers, setOnlineMembers] = useState<Array<{ uid: string; name: string; avatarUrl: string }>>([]);

  useEffect(() => {
    if (!podcastId || !user) return;

    const presenceRef = ref(rtdb, `presence/podcast/${podcastId}/${user.uid}`);
    const roomRef = ref(rtdb, `presence/podcast/${podcastId}`);

    const myPresenceData = {
      name: user.name,
      avatarUrl: user.avatarUrl || '',
      onlineAt: Date.now(),
    };

    set(presenceRef, myPresenceData);
    onDisconnect(presenceRef).remove();

    const unsubscribe = onValue(roomRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const membersList = Object.keys(data).map((uid) => ({
          uid,
          ...data[uid],
        }));
        setOnlineMembers(membersList);
      } else {
        setOnlineMembers([]);
      }
    });

    return () => {
      remove(presenceRef);
      unsubscribe();
    };
  }, [podcastId, user]);

  return onlineMembers;
}
