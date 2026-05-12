import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '..');
const workspaceRoot = path.resolve(backendRoot, '..');
const courseSourceRoot = path.resolve(workspaceRoot, 'course-sourse');

function loadLocalEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex <= 0) continue;

    const key = trimmed.slice(0, separatorIndex).trim();
    if (!key || process.env[key]) continue;

    let value = trimmed.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

loadLocalEnvFile(path.resolve(backendRoot, '.env'));

export const config = {
  port: Number(process.env.PORT || 3001),
  databaseUrl: process.env.DATABASE_URL || '',
  frontendRoot: path.resolve(workspaceRoot, 'frontend-skeleton'),
  uploadRoot: path.resolve(backendRoot, 'uploads'),
  previewCacheRoot:
    process.env.PREVIEW_CACHE_ROOT ||
    path.resolve(backendRoot, 'uploads', 'previews'),
  coursePackRoots: [
    path.resolve(
      courseSourceRoot,
      'submit-ai-course-files',
      'ai-course-dev-resource-pack-v1.0-20260430'
    ),
    path.resolve(courseSourceRoot, 'drafts-course-files')
  ],
  officeConverter: process.env.OFFICE_CONVERTER || 'libreoffice',
  libreOfficeBin: process.env.LIBREOFFICE_BIN || 'soffice',
  previewMaxSourceMb: Number(process.env.PREVIEW_MAX_SOURCE_MB || 100),
  allowDevAuth: process.env.ALLOW_DEV_AUTH !== 'false',
  devUsers: {
    admin: '00000000-0000-0000-0000-000000000001',
    teacher: '00000000-0000-0000-0000-000000000002',
    student: '00000000-0000-0000-0000-000000000003'
  }
};

export function hasDatabaseConfig() {
  return Boolean(
    config.databaseUrl ||
      process.env.PGHOST ||
      process.env.PGUSER ||
      process.env.PGDATABASE
  );
}
