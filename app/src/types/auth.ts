// User roles for role-based access control
export type UserRole = 'admin' | 'staff' | 'student';

// Profile for mock/local auth
export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
  // Extended fields (demo)
  student_id?: string;
  staff_id?: string;
  admin_id?: string;
  phone?: string;
  department?: string;
  course?: string;
  designation?: string;
  year?: string;
  section?: string;
  face_encoding?: number[];
  office_latitude?: number;
  office_longitude?: number;
}

export interface AppointmentRequest {
  id: string;
  student_email: string;
  student_name: string;
  staff_email: string;
  requested_at: string;
  reason: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  updated_at: string;
}

// Registration data by role
export interface StudentRegisterData {
  fullName: string;
  studentId: string;
  email: string;
  password: string;
  phone: string;
  dob: string;
  department: string;
  course: string;
  year: string;
  section: string;
  batch: string;
}

export interface StaffRegisterData {
  fullName: string;
  staffId: string;
  email: string;
  password: string;
  phone: string;
  department: string;
  designation: string;
  subjects: string;
}

export interface AdminRegisterData {
  fullName: string;
  adminId: string;
  email: string;
  password: string;
  roleLevel: 'super_admin' | 'admin';
}
