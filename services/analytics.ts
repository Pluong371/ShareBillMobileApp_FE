/**
 * Analytics Service
 * API calls for spending analytics
 */

import api from './api';

/**
 * Get comprehensive analytics
 */
export const getAnalytics = async (params?: { startDate?: string; endDate?: string }) => {
  const response = await api.get('/analytics', { params });
  // Backend returns { success: true, analytics: {...} }
  return response.analytics;
};

/**
 * Get spending overview
 */
export const getSpendingOverview = async (params?: { startDate?: string; endDate?: string }) => {
  const response = await api.get('/analytics/overview', { params });
  // Backend returns { success: true, overview: {...} }
  return response.overview;
};

/**
 * Get category breakdown
 */
export const getCategoryBreakdown = async (params?: { startDate?: string; endDate?: string }) => {
  const response = await api.get('/analytics/categories', { params });
  // Backend returns { success: true, categories: {...} }
  return response.categories;
};

/**
 * Get spending trends
 */
export const getSpendingTrends = async (months = 6) => {
  const response = await api.get('/analytics/trends', { params: { months } });
  // Backend returns { success: true, trends: {...} }
  return response.trends;
};

/**
 * Get top spenders
 */
export const getTopSpenders = async (limit = 5) => {
  const response = await api.get('/analytics/top-spenders', { params: { limit } });
  // Backend returns { success: true, topSpenders: {...} }
  return response.topSpenders;
};
