import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { Patient } from '@/types/vas';

interface PatientSelectorBarProps {
  patients: Patient[];
  selectedPatientId: string | null;
  onSelect: (id: string) => void;
  showAllOption?: boolean;
  onSelectAll?: () => void;
}

export function PatientSelectorBar({
  patients,
  selectedPatientId,
  onSelect,
  showAllOption = false,
  onSelectAll,
}: PatientSelectorBarProps) {
  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {showAllOption && onSelectAll ? (
          <Pressable
            onPress={onSelectAll}
            style={[
              styles.chip,
              selectedPatientId === null ? styles.chipActive : styles.chipIdle,
            ]}
          >
            <Ionicons
              name="people-outline"
              size={14}
              color={selectedPatientId === null ? '#FFF' : Colors.textSecondary}
            />
            <Text
              style={[
                styles.chipText,
                selectedPatientId === null
                  ? styles.chipTextActive
                  : styles.chipTextIdle,
              ]}
            >
              Tất cả bệnh nhân
            </Text>
          </Pressable>
        ) : null}

        {patients.map((patient) => {
          const active = patient.id === selectedPatientId;
          return (
            <Pressable
              key={patient.id}
              onPress={() => onSelect(patient.id)}
              style={[styles.chip, active ? styles.chipActive : styles.chipIdle]}
            >
              <Ionicons
                name="person-circle-outline"
                size={15}
                color={active ? '#FFF' : Colors.primary}
              />
              <Text
                style={[
                  styles.chipText,
                  active ? styles.chipTextActive : styles.chipTextIdle,
                ]}
              >
                {patient.fullName}
              </Text>
              <Text
                style={[
                  styles.chipCode,
                  active ? styles.chipCodeActive : styles.chipCodeIdle,
                ]}
              >
                {patient.code}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.sm,
  },
  scrollContent: {
    gap: 8,
    paddingHorizontal: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipIdle: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  chipTextIdle: {
    color: Colors.text,
  },
  chipCode: {
    fontSize: 11,
    fontWeight: '600',
  },
  chipCodeActive: {
    color: '#CCFBF1',
  },
  chipCodeIdle: {
    color: Colors.textMuted,
  },
});
