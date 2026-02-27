import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  Platform,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useClasses } from '../../contexts/ClassesContext';
import type { AttendanceRecord } from '../../contexts/ClassesContext';
import { useAllStudents } from '../../hooks/useAllStudents';
import type { StudentEntry } from '../../hooks/useAllStudents';
import { fetchLiveLocations, isLiveLocationFresh, type LiveLocation } from '../../services/studentsBackend';
import { colors } from '../../theme/colors';

const n = (s: string | undefined) => (s ?? '').toString().trim().toLowerCase();
function sameClass(
  student: { department?: string; year?: string; section?: string },
  cls: { department?: string; year?: string; section?: string }
): boolean {
  return n(student.department) === n(cls.department) && n(student.year) === n(cls.year) && n(student.section) === n(cls.section);
}
function studentName(s: { full_name?: string | null; email?: string } | StudentEntry): string {
  const name = ('full_name' in s ? s.full_name : (s as StudentEntry).full_name) || '';
  const email = (s as { email?: string }).email || '';
  return (name && String(name).trim()) || email || 'Student';
}

type ClassDetailRoute = { ClassDetail: { classId: string; className: string } };

function openInGoogleMaps(latitude: number, longitude: number) {
  const url =
    Platform.OS === 'ios'
      ? `https://maps.apple.com/?q=${latitude},${longitude}`
      : `https://www.google.com/maps?q=${latitude},${longitude}`;
  Linking.canOpenURL(url)
    .then((supported) => {
      if (supported) Linking.openURL(url);
      else Linking.openURL(`https://www.google.com/maps?q=${latitude},${longitude}`);
    })
    .catch(() => Alert.alert('Error', 'Could not open maps.'));
}

/** One row: enrolled student + optional latest attendance (for location) */
interface StudentRowData {
  studentEmail: string;
  studentName: string;
  record: AttendanceRecord | null;
}

export default function ClassDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<ClassDetailRoute, 'ClassDetail'>>();
  const { classId, className } = route.params;
  const {
    getClass,
    getRosterForClass,
    getAttendanceForClass,
    addStudentToClass,
    getStudentReport,
    getStudentReportForRoster,
    setStudentReport,
    setStudentReportForRoster,
  } = useClasses();
  const { students: allStudents } = useAllStudents();

  const activeClass = getClass(classId);
  const roster = getRosterForClass(classId);
  const attendanceForClass = getAttendanceForClass(classId);

  const [liveLocations, setLiveLocations] = useState<Record<string, LiveLocation>>({});

  const students: StudentRowData[] = useMemo(() => {
    const byEmail = new Map<string, StudentRowData>();
    if (activeClass) {
      for (const s of allStudents) {
        const email = (s as { email: string }).email?.trim().toLowerCase();
        if (!email) continue;
        const dept = (s as { department?: string }).department;
        const year = (s as { year?: string }).year;
        const section = (s as { section?: string }).section;
        if (sameClass({ department: dept, year, section }, activeClass)) {
          byEmail.set(email, {
            studentEmail: email,
            studentName: studentName(s as any),
            record: null,
          });
        }
      }
    }
    for (const e of roster) {
      const email = e.studentEmail?.trim().toLowerCase();
      if (email && !byEmail.has(email)) {
        byEmail.set(email, {
          studentEmail: email,
          studentName: (e.studentName && String(e.studentName).trim()) || email || 'Student',
          record: null,
        });
      }
    }
    for (const r of attendanceForClass) {
      const email = r.studentEmail?.trim().toLowerCase();
      if (!email) continue;
      const latest = attendanceForClass
        .filter((x) => x.studentEmail?.trim().toLowerCase() === email)
        .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))[0];
      if (byEmail.has(email)) {
        byEmail.get(email)!.record = latest ?? null;
      } else {
        byEmail.set(email, {
          studentEmail: email,
          studentName: (r.studentName && String(r.studentName).trim()) || email || 'Student',
          record: latest ?? null,
        });
      }
    }
    return Array.from(byEmail.values()).sort((a, b) => a.studentName.localeCompare(b.studentName));
  }, [activeClass, allStudents, roster, attendanceForClass]);

  const studentEmails = useMemo(() => students.map((s) => s.studentEmail), [students]);
  useEffect(() => {
    if (studentEmails.length === 0) return;
    fetchLiveLocations(studentEmails).then(setLiveLocations);
    const t = setInterval(() => {
      fetchLiveLocations(studentEmails).then(setLiveLocations);
    }, 15000);
    return () => clearInterval(t);
  }, [studentEmails.join(',')]);

  const [reportModal, setReportModal] = useState<{
    studentEmail: string;
    studentName: string;
    recordId: string | null;
  } | null>(null);
  const [reportDraft, setReportDraft] = useState<string | null>(null);
  const [addStudentModal, setAddStudentModal] = useState(false);
  const [addEmail, setAddEmail] = useState('');
  const [addName, setAddName] = useState('');

  const handleSaveReport = () => {
    if (!reportModal) return;
    if (reportModal.recordId) {
      setStudentReport(reportModal.recordId, reportDraft ?? getStudentReport(reportModal.recordId) ?? '');
    } else {
      setStudentReportForRoster(classId, reportModal.studentEmail, reportDraft ?? getStudentReportForRoster(classId, reportModal.studentEmail) ?? '');
    }
    setReportModal(null);
    setReportDraft(null);
  };

  const handleAddStudent = () => {
    const email = addEmail.trim().toLowerCase();
    if (!email) {
      Alert.alert('Error', 'Enter student email');
      return;
    }
    addStudentToClass(classId, email, addName.trim() || email);
    setAddStudentModal(false);
    setAddEmail('');
    setAddName('');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{className}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Students ({students.length})</Text>
        <TouchableOpacity style={styles.addStudentBtn} onPress={() => setAddStudentModal(true)}>
          <Ionicons name="person-add" size={20} color="#fff" />
          <Text style={styles.addStudentBtnText}>Add student</Text>
        </TouchableOpacity>
      </View>
      {students.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="people-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyText}>No students in this class yet</Text>
          <Text style={styles.emptySubtext}>Add students manually or they will appear when they mark attendance</Text>
          <TouchableOpacity style={styles.addStudentBtnLarge} onPress={() => setAddStudentModal(true)}>
            <Ionicons name="person-add" size={22} color="#fff" />
            <Text style={styles.addStudentBtnText}>Add student</Text>
          </TouchableOpacity>
        </View>
      ) : (
        students.map((s) => {
          const live = liveLocations[s.studentEmail];
          const useLive = live && isLiveLocationFresh(live.updated_at);
          return (
            <StudentRow
              key={s.studentEmail}
              classId={classId}
              studentEmail={s.studentEmail}
              studentName={s.studentName}
              record={s.record}
              liveLocation={useLive ? { latitude: live.latitude, longitude: live.longitude } : null}
              onAddReport={() =>
                setReportModal({
                  studentEmail: s.studentEmail,
                  studentName: s.studentName,
                  recordId: s.record?.id ?? null,
                })
              }
            />
          );
        })
      )}

      <Modal visible={!!reportModal} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{reportModal ? `Report: ${reportModal.studentName}` : ''}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter report or note..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={4}
              value={
                reportModal
                  ? (reportDraft ??
                    (reportModal.recordId
                      ? getStudentReport(reportModal.recordId)
                      : getStudentReportForRoster(classId, reportModal.studentEmail)))
                  : ''
              }
              onChangeText={setReportDraft}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalBtnCancel}
                onPress={() => {
                  setReportModal(null);
                  setReportDraft(null);
                }}
              >
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalBtnSave} onPress={handleSaveReport}>
                <Text style={styles.modalBtnSaveText}>Save report</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={addStudentModal} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Add student to class</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Student email *"
              placeholderTextColor={colors.textMuted}
              value={addEmail}
              onChangeText={setAddEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextInput
              style={[styles.modalInput, { marginTop: 12 }]}
              placeholder="Student name (optional)"
              placeholderTextColor={colors.textMuted}
              value={addName}
              onChangeText={setAddName}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalBtnCancel} onPress={() => { setAddStudentModal(false); setAddEmail(''); setAddName(''); }}>
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalBtnSave} onPress={handleAddStudent}>
                <Text style={styles.modalBtnSaveText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

function StudentRow({
  classId,
  studentEmail,
  studentName,
  record,
  liveLocation,
  onAddReport,
}: {
  classId: string;
  studentEmail: string;
  studentName: string;
  record: AttendanceRecord | null;
  liveLocation: { latitude: number; longitude: number } | null;
  onAddReport: () => void;
}) {
  const { getStudentReport, getStudentReportForRoster } = useClasses();
  const fromRecord = record && typeof record.latitude === 'number' && typeof record.longitude === 'number';
  const hasLocation = fromRecord || liveLocation;
  const lat = liveLocation?.latitude ?? record?.latitude;
  const lng = liveLocation?.longitude ?? record?.longitude;
  const report = record ? getStudentReport(record.id) : getStudentReportForRoster(classId, studentEmail);
  const meta = record ? `${record.department} · Year ${record.year} · Sec ${record.section}` : studentEmail;

  const handlePressLocation = () => {
    if (typeof lat === 'number' && typeof lng === 'number') openInGoogleMaps(lat, lng);
  };

  return (
    <View style={styles.card}>
      <View style={styles.cardRow}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={22} color={colors.primary} />
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.studentName} numberOfLines={1}>{studentName || studentEmail || 'Student'}</Text>
          <Text style={styles.studentMeta}>{meta}</Text>
          {record && <Text style={styles.timestamp}>{record.timestamp}</Text>}
          <TouchableOpacity
            style={[styles.mapLink, !hasLocation && styles.mapLinkDisabled]}
            onPress={handlePressLocation}
            disabled={!hasLocation}
          >
            <Ionicons name="location" size={18} color={hasLocation ? colors.primary : colors.textMuted} />
            <Text style={[styles.mapLinkText, !hasLocation && styles.mapLinkTextDisabled]}>
              {hasLocation ? (liveLocation ? 'View live location on map' : 'View location on map') : 'Location not available'}
            </Text>
            {hasLocation && <Ionicons name="open-outline" size={16} color={colors.primary} />}
          </TouchableOpacity>
          <TouchableOpacity style={styles.reportLink} onPress={onAddReport}>
            <Ionicons name="document-text" size={18} color={colors.primary} />
            <Text style={styles.reportLinkText}>{report ? 'View / Edit report' : 'Add report'}</Text>
            {report ? <Text style={styles.reportPreview} numberOfLines={1}>{report}</Text> : null}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 56, paddingBottom: 100 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backBtn: { padding: 8, marginLeft: -8 },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '700', color: colors.text },
  headerSpacer: { width: 40 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  addStudentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  addStudentBtnText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  addStudentBtnLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginTop: 16,
  },
  emptyBox: { alignItems: 'center', paddingVertical: 48 },
  emptyText: { fontSize: 16, color: colors.textSecondary, marginTop: 12 },
  emptySubtext: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardRow: { flexDirection: 'row', alignItems: 'flex-start' },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  cardBody: { flex: 1 },
  studentName: { fontSize: 16, fontWeight: '600', color: colors.text },
  studentMeta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  timestamp: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
  mapLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingVertical: 8,
    paddingRight: 8,
    gap: 6,
  },
  mapLinkDisabled: { opacity: 0.7 },
  mapLinkText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  mapLinkTextDisabled: { fontSize: 12, color: colors.textMuted, fontWeight: '400' },
  reportLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingVertical: 6,
    gap: 6,
  },
  reportLinkText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  reportPreview: { fontSize: 12, color: colors.textMuted, marginLeft: 4, flex: 1 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modalBox: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 12 },
  modalInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    color: colors.text,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  modalButtons: { flexDirection: 'row', marginTop: 16, gap: 12 },
  modalBtnCancel: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12, backgroundColor: colors.border },
  modalBtnCancelText: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },
  modalBtnSave: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12, backgroundColor: colors.primary },
  modalBtnSaveText: { fontSize: 15, fontWeight: '600', color: '#fff' },
});
