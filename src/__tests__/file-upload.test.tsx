// @vitest-environment jsdom
import { useState } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, render, fireEvent, screen, waitFor } from '@testing-library/react';
import { FileUpload, type SubmissionTarget } from '../components/FileUpload';
import type { Assignment } from '../lib/types';

const uploadMock = vi.fn();
const insertMock = vi.fn();
const removeMock = vi.fn();
const countEqMock = vi.fn();
const deleteEqUserMock = vi.fn();

vi.mock('../lib/upload', () => ({
  uploadFileWithProgress: (...args: unknown[]) => uploadMock(...args),
}));

vi.mock('../lib/supabase', () => ({
  STORAGE_BUCKET: 'submissions',
  supabase: {
    from: (table: string) => {
      if (table === 'submission_files') {
        return {
          insert: (...args: unknown[]) => insertMock(...args),
          select: () => ({ eq: (...args: unknown[]) => countEqMock(...args) }),
        };
      }
      if (table === 'submissions') {
        return {
          delete: () => ({
            eq: () => ({ eq: (...args: unknown[]) => deleteEqUserMock(...args) }),
          }),
        };
      }
      return {};
    },
    storage: {
      from: () => ({ remove: (...args: unknown[]) => removeMock(...args) }),
    },
  },
}));

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'student-1' } }),
}));

vi.mock('../contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

const assignment: Assignment = {
  id: 'assignment-1',
  class_id: 'class-1',
  title: 'Exposé',
  description: null,
  deadline: null,
  max_file_size_mb: 50,
  allowed_extensions: ['pdf'],
  is_active: true,
  created_by: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

function makeFile(name = 'expose.pdf') {
  return new File(['contenu'], name, { type: 'application/pdf', lastModified: 123 });
}

function addFile(file: File) {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
}

function Harness({
  ensureSubmissionId,
  onComplete,
  onError,
}: {
  ensureSubmissionId: () => Promise<SubmissionTarget | null>;
  onComplete: (result: { uploaded: number; failed: number }) => void;
  onError: (msg: string) => void;
}) {
  const [key] = useState(0);
  return (
    <FileUpload
      key={key}
      assignment={assignment}
      ensureSubmissionId={ensureSubmissionId}
      onComplete={onComplete}
      onError={onError}
    />
  );
}

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  vi.clearAllMocks();
  uploadMock.mockImplementation(async (_file, _path, onProgress) => {
    onProgress(100);
    return { error: null };
  });
  insertMock.mockResolvedValue({ error: null });
  removeMock.mockResolvedValue({ error: null });
  countEqMock.mockResolvedValue({ count: 0 });
  deleteEqUserMock.mockResolvedValue({ error: null });
});

describe('FileUpload', () => {
  it('creates the submission lazily, only when the user sends a valid file', async () => {
    const ensure = vi.fn().mockResolvedValue({ id: 'submission-1', created: true });
    const onComplete = vi.fn();
    render(<Harness ensureSubmissionId={ensure} onComplete={onComplete} onError={vi.fn()} />);

    addFile(makeFile());
    expect(ensure).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'upload' }));

    await waitFor(() => expect(onComplete).toHaveBeenCalledWith({ uploaded: 1, failed: 0 }));
    expect(ensure).toHaveBeenCalledTimes(1);
    expect(insertMock).toHaveBeenCalledTimes(1);
  });

  it('ignores duplicate files added in the same selection', () => {
    render(<Harness ensureSubmissionId={vi.fn()} onComplete={vi.fn()} onError={vi.fn()} />);
    const file = makeFile();
    addFile(file);
    addFile(file);
    expect(screen.getAllByText('expose.pdf')).toHaveLength(1);
  });

  it('does not create a submission for an invalid file', () => {
    const ensure = vi.fn();
    render(<Harness ensureSubmissionId={ensure} onComplete={vi.fn()} onError={vi.fn()} />);
    addFile(new File(['x'], 'virus.exe', { type: 'application/octet-stream' }));
    expect(screen.queryByRole('button', { name: 'upload' })).toBeNull();
    expect(ensure).not.toHaveBeenCalled();
  });

  it('keeps failed files retryable', async () => {
    const ensure = vi.fn().mockResolvedValue({ id: 'submission-1', created: true });
    const onComplete = vi.fn();
    const onError = vi.fn();
    uploadMock.mockImplementationOnce(async () => ({ error: 'Réseau indisponible' }));
    render(<Harness ensureSubmissionId={ensure} onComplete={onComplete} onError={onError} />);

    addFile(makeFile());
    fireEvent.click(screen.getByRole('button', { name: 'upload' }));

    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(onComplete).not.toHaveBeenCalled();
    expect(ensure).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'retry' }));

    await waitFor(() => expect(onComplete).toHaveBeenCalledWith({ uploaded: 1, failed: 0 }));
    expect(ensure).toHaveBeenCalledTimes(2);
    expect(uploadMock).toHaveBeenCalledTimes(2);
  });

  it('removes a newly created empty submission when every upload fails', async () => {
    const ensure = vi.fn().mockResolvedValue({ id: 'submission-1', created: true });
    uploadMock.mockImplementation(async () => ({ error: 'Échec' }));
    render(
      <Harness ensureSubmissionId={ensure} onComplete={vi.fn()} onError={vi.fn()} />,
    );

    addFile(makeFile());
    fireEvent.click(screen.getByRole('button', { name: 'upload' }));

    await waitFor(() => expect(deleteEqUserMock).toHaveBeenCalled());
  });
});