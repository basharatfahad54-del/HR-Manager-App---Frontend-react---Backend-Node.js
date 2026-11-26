import { Avatar, Button, Stack, Typography } from '@mui/material';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { useRef, useState, type ChangeEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiErrorMessage } from '../../services/apiClient';
import { uploadService } from '../../services/resources';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

type PhotoUploadProps = {
  value?: string | null;
  onChange: (photoUrl: string | null) => void;
  onBlur?: () => void;
  onUploaded?: (photoUrl: string) => void;
  employeeId?: string;
  error?: string;
};

export function PhotoUpload({
  value,
  onChange,
  onBlur,
  onUploaded,
  employeeId,
  error,
}: PhotoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { showToast } = useToast();

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      showToast('Choose a JPEG, PNG, WebP or GIF image', 'error');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      showToast('Image must be 5 MB or smaller', 'error');
      return;
    }

    setUploading(true);
    try {
      const result = await uploadService.photo(file, employeeId);
      onChange(result.photoUrl);
      onBlur?.();
      onUploaded?.(result.photoUrl);
      showToast('Photo uploaded successfully');
    } catch (uploadError) {
      showToast(apiErrorMessage(uploadError, 'Could not upload photo'), 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Stack spacing={1} sx={{ gridColumn: { md: 'span 2' } }}>
      <Typography variant="subtitle2">Profile photo</Typography>
      <Stack direction="row" spacing={2} alignItems="center">
        <Avatar src={value ?? undefined} alt="Profile photo preview" sx={{ width: 64, height: 64 }}>
          {value ? null : '?'}
        </Avatar>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          aria-label="Upload photo"
          onChange={handleFile}
          style={{ display: 'none' }}
        />
        <Button
          type="button"
          variant="outlined"
          size="small"
          startIcon={<PhotoCameraIcon />}
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? 'Uploading…' : value ? 'Change photo' : 'Upload photo'}
        </Button>
        {value && (
          <Button
            type="button"
            size="small"
            color="error"
            startIcon={<DeleteOutlineIcon />}
            onClick={() => {
              onChange(null);
              onBlur?.();
            }}
            disabled={uploading}
          >
            Remove
          </Button>
        )}
      </Stack>
      <Typography variant="caption" color="text.secondary">
        JPEG, PNG, WebP or GIF. Maximum 5 MB.
      </Typography>
      {error && (
        <Typography variant="caption" color="error">
          {error}
        </Typography>
      )}
    </Stack>
  );
}
