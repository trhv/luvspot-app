import { useEffect, useMemo, useState } from 'react';
import type { CoupleRoom } from '../types/models';
import {
  getPartnerInfo,
  subscribeToCoupleRoom,
} from '../services/coupleService';
import { useAuth } from './useAuth';

export interface UseCoupleResult {
  coupleRoom: CoupleRoom | null;
  partnerUid: string | null;
  partnerName: string | null;
  isPaired: boolean;
  isLoading: boolean;
  error: string | null;
}

export function useCouple(): UseCoupleResult {
  const { userProfile, isConfigured } = useAuth();
  const coupleId = userProfile?.coupleId ?? null;
  const currentUid = userProfile?.uid ?? null;

  const [coupleRoom, setCoupleRoom] = useState<CoupleRoom | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(
    Boolean(coupleId && isConfigured)
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!coupleId || !isConfigured) {
      setCoupleRoom(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    const unsubscribe = subscribeToCoupleRoom(
      coupleId,
      (room) => {
        setCoupleRoom(room);
        setIsLoading(false);
      },
      (err) => {
        setError(err.message || 'שגיאה בטעינת פרטי החיבור הזוגי.');
        setIsLoading(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [coupleId, isConfigured]);

  const partner = useMemo(() => {
    if (!coupleRoom || !currentUid) {
      return { partnerUid: null, partnerName: null };
    }
    return getPartnerInfo(coupleRoom, currentUid);
  }, [coupleRoom, currentUid]);

  return {
    coupleRoom,
    partnerUid: partner.partnerUid,
    partnerName: partner.partnerName,
    isPaired: Boolean(coupleRoom && coupleRoom.status === 'active' && partner.partnerUid),
    isLoading,
    error,
  };
}
