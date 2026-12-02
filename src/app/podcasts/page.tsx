'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/lib/firebase/client';
import { collection, getDocs, orderBy, query, limit } from 'firebase/firestore';
import { PodcastCard } from '@/components/podcast/PodcastCard';
import { createPodcastEpisode } from '@/app/actions/podcast';

interface PodcastItem {
  id: string;
  title: string;
  category: string;
  status: 'waiting' | 'recording' | 'published';
  clipsCount: number;
  previewVideoUrl?: string;
  participantsSnapshot: Array<{ uid: string; name: string; avatarUrl: string }>;
  expiresAt?: any;
}
