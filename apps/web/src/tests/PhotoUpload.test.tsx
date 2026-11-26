import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PhotoUpload } from '../components/forms/PhotoUpload';

const mocks = vi.hoisted(() => ({
  photo: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock('../services/resources', () => ({
  uploadService: { photo: mocks.photo },
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ showToast: mocks.showToast }),
}));

function fileInput(container: HTMLElement): HTMLInputElement {
  return container.querySelector('input[type="file"]') as HTMLInputElement;
}

describe('PhotoUpload', () => {
  beforeEach(() => {
    mocks.photo.mockResolvedValue({
      employeeId: 'emp-1',
      photoUrl: '/uploads/avatar.png',
      fullName: 'Jane Doe',
    });
  });

  it('uploads an image and reports the stored URL', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onUploaded = vi.fn();
    const { container } = render(
      <PhotoUpload onChange={onChange} onUploaded={onUploaded} employeeId="emp-1" />,
    );

    const file = new File([new Uint8Array([137, 80, 78, 71])], 'avatar.png', { type: 'image/png' });
    await user.upload(fileInput(container), file);

    await waitFor(() => expect(mocks.photo).toHaveBeenCalledWith(file, 'emp-1'));
    expect(onChange).toHaveBeenCalledWith('/uploads/avatar.png');
    expect(onUploaded).toHaveBeenCalledWith('/uploads/avatar.png');
    expect(mocks.showToast).toHaveBeenCalledWith('Photo uploaded successfully');
  });

  it('rejects oversized images before calling the API', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(<PhotoUpload onChange={onChange} />);

    const file = new File(['tiny'], 'large.png', { type: 'image/png' });
    Object.defineProperty(file, 'size', { value: 5 * 1024 * 1024 + 1 });
    await user.upload(fileInput(container), file);

    expect(mocks.photo).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(mocks.showToast).toHaveBeenCalledWith('Image must be 5 MB or smaller', 'error');
  });

  it('rejects unsupported file types', () => {
    const onChange = vi.fn();
    const { container } = render(<PhotoUpload onChange={onChange} />);

    const file = new File(['not an image'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(fileInput(container), { target: { files: [file] } });

    expect(mocks.photo).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(mocks.showToast).toHaveBeenCalledWith('Choose a JPEG, PNG, WebP or GIF image', 'error');
  });

  it('clears the photo when Remove is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<PhotoUpload value="/uploads/existing.png" onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: /remove/i }));

    expect(onChange).toHaveBeenCalledWith(null);
  });
});
