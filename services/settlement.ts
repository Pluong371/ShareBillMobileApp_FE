/**
 * Settlement Service
 * API calls for smart settlement optimization
 */

import api from './api';

/**
 * Get optimized settlement for an event
 */
export const getOptimizedSettlement = async (eventId: string) => {
  const response = await api.get(`/settlement/${eventId}`);
  return response.data.data.settlement;
};

/**
 * Get settlement status for an event
 */
export const getSettlementStatus = async (eventId: string) => {
  const response = await api.get(`/settlement/${eventId}/status`);
  return response.data.data.status;
};

/**
 * Get settlement info for current user
 */
export const getUserSettlement = async (eventId: string) => {
  const response = await api.get(`/settlement/${eventId}/user`);
  return response.data.data.settlement;
};
