/**
 * Settlement Modal
 * Shows optimized settlement plan for an event
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { X, TrendingDown, Sparkles } from 'lucide-react-native';
import { SettlementCard } from './SettlementCard';
import { getOptimizedSettlement } from '../services/settlement';

interface SettlementModalProps {
  visible: boolean;
  eventId: string;
  onClose: () => void;
}

export function SettlementModal({ visible, eventId, onClose }: SettlementModalProps) {
  const [loading, setLoading] = useState(false);
  const [settlement, setSettlement] = useState<any>(null);

  useEffect(() => {
    if (visible && eventId) {
      fetchSettlement();
    }
  }, [visible, eventId]);

  const fetchSettlement = async () => {
    try {
      setLoading(true);
      const data = await getOptimizedSettlement(eventId);
      setSettlement(data);
    } catch (error) {
      console.error('Error fetching settlement:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Smart Settlement</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <X size={24} color="#111827" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Optimizing settlement...</Text>
          </View>
        ) : settlement ? (
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Savings Banner */}
            {settlement.savedTransactions > 0 && (
              <View style={styles.savingsBanner}>
                <Sparkles size={32} color="#F59E0B" />
                <View style={styles.savingsContent}>
                  <Text style={styles.savingsTitle}>Optimized!</Text>
                  <Text style={styles.savingsText}>
                    Reduced from {settlement.originalTransactionCount} to{' '}
                    {settlement.optimizedTransactionCount} transactions
                  </Text>
                  <Text style={styles.savingsPercentage}>
                    Save {settlement.savingsPercentage}% of payments! 🎉
                  </Text>
                </View>
              </View>
            )}

            {/* Transactions */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Recommended Payments ({settlement.transactions.length})
              </Text>
              <Text style={styles.sectionSubtitle}>
                Complete these payments to settle all debts efficiently
              </Text>

              {settlement.transactions.length > 0 ? (
                settlement.transactions.map((transaction: any, index: number) => (
                  <SettlementCard
                    key={index}
                    from={transaction.from}
                    to={transaction.to}
                    amount={transaction.amount}
                    fromName={transaction.fromName}
                    toName={transaction.toName}
                  />
                ))
              ) : (
                <View style={styles.emptyContainer}>
                  <TrendingDown size={48} color="#D1D5DB" />
                  <Text style={styles.emptyTitle}>All Settled!</Text>
                  <Text style={styles.emptyText}>
                    Everyone has paid their share. No transactions needed.
                  </Text>
                </View>
              )}
            </View>

            {/* Info */}
            <View style={styles.infoBox}>
              <Text style={styles.infoTitle}>💡 How it works</Text>
              <Text style={styles.infoText}>
                Our smart algorithm calculates who owes whom and minimizes the number of
                transactions needed. This saves everyone time and hassle!
              </Text>
            </View>
          </ScrollView>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  closeButton: {
    padding: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  savingsBanner: {
    flexDirection: 'row',
    backgroundColor: '#FFFBEB',
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#FDE68A',
    gap: 16,
  },
  savingsContent: {
    flex: 1,
    gap: 4,
  },
  savingsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#92400E',
  },
  savingsText: {
    fontSize: 14,
    color: '#78350F',
    lineHeight: 20,
  },
  savingsPercentage: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F59E0B',
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 48,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  infoBox: {
    backgroundColor: '#EEF2FF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#4F46E5',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3730A3',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#4338CA',
    lineHeight: 20,
  },
});
