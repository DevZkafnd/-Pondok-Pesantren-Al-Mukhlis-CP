import type { Core } from '@strapi/strapi';

const allowedMediaTypes = [
  'image/*',
  'video/*',
  'audio/*',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.*',
  'text/plain',
  'text/csv',
];

const deniedTypes = [
  'image/svg+xml',
  'application/vnd.microsoft.portable-executable',
  'application/x-msdownload',
  'application/x-msdos-program',
  'application/x-executable',
  'application/x-dosexec',
  'application/x-sh',
  'text/x-shellscript',
  'application/x-mach-binary',
];

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Plugin => {
  const uploadProvider = env('UPLOAD_PROVIDER', 'local');
  const uploadConfig =
    uploadProvider === 'local'
      ? { provider: 'local' }
      : uploadProvider === 'aws-s3'
        ? {
            provider: 'aws-s3',
            providerOptions: {
              s3Options: {
                credentials: {
                  accessKeyId: env('R2_ACCESS_KEY_ID'),
                  secretAccessKey: env('R2_SECRET_ACCESS_KEY'),
                },
                region: env('R2_REGION', 'auto'),
                endpoint: env('R2_ENDPOINT'),
                params: {
                  Bucket: env('R2_BUCKET'),
                },
              },
              baseUrl: env('R2_PUBLIC_URL'),
              rootPath: '',
            },
          }
        : (() => {
            throw new Error(
              `Unsupported UPLOAD_PROVIDER: ${uploadProvider}. Use "local" or "aws-s3".`
            );
          })();

  return {
    'users-permissions': {
      config: {
        jwtManagement: 'refresh',
        sessions: {
          httpOnly: true,
        },
      },
    },
    upload: {
      config: {
        ...uploadConfig,
        actionOptions: {
          upload: {},
          uploadStream: {},
          delete: {},
        },
        security: {
          allowedTypes: allowedMediaTypes,
          deniedTypes,
        },
      },
    },
  };
};

export default config;
