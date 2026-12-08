import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { AppSettings, PainAssessment, Patient } from '@/types/vas';
import {
  DEFAULT_SETTINGS,
  loadInitialData,
  resetAllData,
  saveAssessments,
  savePatients,
  saveSettings,
} from '@/services/storageService';

interface AppContextValue {
  isLoading: boolean;
  patients: Patient[];
  assessments: PainAssessment[];
  selectedPatientId: string | null;
  settings: AppSettings;
  setSelectedPatientId: (id: string | null) => void;
  addPatient: (
    patient: Omit<Patient, 'id' | 'createdAt'>
  ) => Promise<Patient>;
  deletePatient: (id: string) => Promise<void>;
  addAssessment: (
    assessment: Omit<PainAssessment, 'id' | 'createdAt'>
  ) => Promise<PainAssessment>;
  deleteAssessment: (id: string) => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [assessments, setAssessments] = useState<PainAssessment[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(
    null
  );
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    let mounted = true;
    loadInitialData()
      .then((data) => {
        if (!mounted) return;
        setPatients(data.patients);
        setAssessments(data.assessments);
        setSettings(data.settings);
        setSelectedPatientId(data.patients[0]?.id ?? null);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const addPatient = useCallback(
    async (input: Omit<Patient, 'id' | 'createdAt'>): Promise<Patient> => {
      const next: Patient = {
        ...input,
        id: `pat-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const updated = [next, ...patients];
      setPatients(updated);
      setSelectedPatientId(next.id);
      await savePatients(updated);
      return next;
    },
    [patients]
  );

  const deletePatient = useCallback(
    async (id: string) => {
      const updatedPatients = patients.filter((p) => p.id !== id);
      setPatients(updatedPatients);
      if (selectedPatientId === id) {
        setSelectedPatientId(updatedPatients[0]?.id ?? null);
      }
      await savePatients(updatedPatients);
    },
    [patients, selectedPatientId]
  );

  const addAssessment = useCallback(
    async (
      input: Omit<PainAssessment, 'id' | 'createdAt'>
    ): Promise<PainAssessment> => {
      const next: PainAssessment = {
        ...input,
        id: `asm-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const updated = [next, ...assessments];
      setAssessments(updated);
      await saveAssessments(updated);
      return next;
    },
    [assessments]
  );

  const deleteAssessment = useCallback(
    async (id: string) => {
      const updated = assessments.filter((a) => a.id !== id);
      setAssessments(updated);
      await saveAssessments(updated);
    },
    [assessments]
  );

  const updateSettings = useCallback(
    async (partial: Partial<AppSettings>) => {
      const updated = { ...settings, ...partial };
      setSettings(updated);
      await saveSettings(updated);
    },
    [settings]
  );

  const resetDemoData = useCallback(async () => {
    const data = await resetAllData();
    setPatients(data.patients);
    setAssessments(data.assessments);
    setSettings(data.settings);
    setSelectedPatientId(data.patients[0]?.id ?? null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        isLoading,
        patients,
        assessments,
        selectedPatientId,
        settings,
        setSelectedPatientId,
        addPatient,
        deletePatient,
        addAssessment,
        deleteAssessment,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
