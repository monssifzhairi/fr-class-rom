export type UserRole = 'admin' | 'teacher' | 'student';
export type SubmissionStatus = 'submitted' | 'reviewed' | 'late';

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  role: UserRole;
  class_id: string | null;
  is_active: boolean;
  must_change_password: boolean;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClassRoom {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Assignment {
  id: string;
  class_id: string;
  title: string;
  description: string | null;
  deadline: string | null;
  max_file_size_mb: number;
  allowed_extensions: string[];
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Submission {
  id: string;
  assignment_id: string;
  student_id: string;
  status: SubmissionStatus;
  grade: number | null;
  submitted_at: string;
  updated_at: string;
}

export interface SubmissionFile {
  id: string;
  submission_id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string | null;
  file_extension: string | null;
  uploaded_at: string;
}

export interface Feedback {
  id: string;
  submission_id: string;
  teacher_id: string;
  comment: string | null;
  grade: number | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface AppSettings {
  max_file_size_mb: number;
  allowed_extensions: string[];
  upload_enabled: boolean;
  class_name: string;
}

export interface SubmissionWithDetails extends Submission {
  assignment?: Assignment;
  student?: Profile;
  files?: SubmissionFile[];
  feedback?: Feedback | null;
}
