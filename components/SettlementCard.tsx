/**
 * Settlement Card Component
 * Displays a single settlement transaction suggestion
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ArrowRight, CheckCircle } from 'lucide-react-native';

interface SettlementCardProps {
  from: string;
  to: string;
  amount: number;
  fromName: string;
  toName: string;
  onMarkPaid?: () => void;
  isPaid?: boolean;
}

export function SettlementCard({
  from,
  to,
  amount,
  fromName,
  toName,
  onMarkPaid,
  isPaid = false,
}: SettlementCardProps) {
  return (
    <View style={[styles.container, isPaid && styles.paidContainer]}>
      <View style={styles.content}>
        <View style={styles.transactionRow}>
          <Text style={styles.fromName}>{fromName}</Text>
          <ArrowRight size={20} color="#6B7280" />
          <Text style={styles.toName}>{toName}</Text>
        </View>

        <Text style={styles.amount}>
          {amount.toLocaleString('vi-VN')} đ
        </Text>

        {isPaid ? (
          <View style={styles.paidBadge}>
            <CheckCircle size={16} color="#10B981" />
            <Text style={styles.paidText}>Paid</Text>
          </View>
        ) : (
          onMarkPaid && (
            <TouchableOpacity style={styles.markPaidButton} onPress={onMarkPaid}>
              <Text style={styles.markPaidText}>Mark as Paid</Text>
            </TouchableOpacity>
          )
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  paidContainer: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  content: {
    gap: 12,
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fromName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  toName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  amount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4F46E5',
  },
  markPaidButton: {
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  markPaidText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  paidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#D1FAE5',
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  paidText: {
    color: '#10B981',
    fontSize: 14,
    fontWeight: '600',
  },
});
