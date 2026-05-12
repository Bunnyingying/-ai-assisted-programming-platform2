import fs from 'node:fs';
import fsp from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import {
  getResourceById,
  insertDownloadLog
} from '../db/repositories/resources-repository.js';
import { applyResourcePolicy } from './policy.js';
import { HttpError } from '../shared/http-error.js';
import {
  getContentTypeForPath,
  resolveResourceAbsolutePath
} from './asset-resolver.js';
import { ensureOfficePreview } from './office-preview.js';

const IMAGE_TYPES = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg']);
const OFFICE_TYPES = new Set(['docx', 'pptx', 'doc']);
const TEXT_TYPES = new Set(['md', 'txt']);
const VIDEO_TYPES = new Set(['mp4']);

function canBypassVisibility(user) {
  return user?.role === 'teacher' || user?.role === 'admin';
}

function assertResourceVisibleToUser(resource, user) {
  if (!resource.is_visible_frontend && !canBypassVisibility(user)) {
    throw new HttpError(404, 'Resource not found');
  }
}

function buildRuntime(resource) {
  const enabled = Boolean(resource.effective_runtime_enabled);

  return {
    enabled,
    sandbox_url: enabled ? `/api/resources/${resource.id}/preview/asset` : null,
    notes: resource.runtime_notes_json || []
  };
}

function getDisplayMimeType(filePath) {
  return getContentTypeForPath(filePath).split(';')[0];
}

async function readTextFile(filePath) {
  return fsp.readFile(filePath, 'utf8');
}

async function resolveSourcePath(resource) {
  const sourcePath = await resolveResourceAbsolutePath(resource.file_url);
  if (!sourcePath) {
    throw new HttpError(404, 'Resource file not found');
  }
  return sourcePath;
}

async function buildPreview(resource, runtime) {
  const resourceType = String(resource.resource_type || '').toLowerCase();
  const sourcePath = await resolveSourcePath(resource);

  if (runtime.enabled && resource.preview_url) {
    return {
      kind: 'runtime_html',
      available: true,
      status: 'ready',
      mime_type: 'text/html',
      url: `/api/resources/${resource.id}/preview/asset`,
      inline_content: null,
      message: ''
    };
  }

  if (IMAGE_TYPES.has(resourceType)) {
    return {
      kind: 'image',
      available: true,
      status: 'ready',
      mime_type: getDisplayMimeType(sourcePath),
      url: `/api/resources/${resource.id}/preview/asset`,
      inline_content: null,
      message: ''
    };
  }

  if (VIDEO_TYPES.has(resourceType)) {
    return {
      kind: 'video',
      available: true,
      status: 'ready',
      mime_type: getDisplayMimeType(sourcePath),
      url: `/api/resources/${resource.id}/preview/asset`,
      inline_content: null,
      message: ''
    };
  }

  if (TEXT_TYPES.has(resourceType)) {
    return {
      kind: resourceType === 'md' ? 'markdown' : 'text',
      available: true,
      status: 'ready',
      mime_type: 'text/plain',
      url: null,
      inline_content: await readTextFile(sourcePath),
      message: ''
    };
  }

  if (resourceType === 'pdf') {
    return {
      kind: 'pdf',
      available: true,
      status: 'ready',
      mime_type: 'application/pdf',
      url: `/api/resources/${resource.id}/preview/asset`,
      inline_content: null,
      message: ''
    };
  }

  if (OFFICE_TYPES.has(resourceType)) {
    const officePreview = await ensureOfficePreview(resource, sourcePath);
    return {
      kind: 'office_pdf',
      available: officePreview.status === 'ready',
      status: officePreview.status,
      mime_type: 'application/pdf',
      url:
        officePreview.status === 'ready'
          ? `/api/resources/${resource.id}/preview/asset`
          : null,
      inline_content: null,
      message:
        officePreview.status === 'ready'
          ? ''
          : officePreview.message ||
            'Office preview is unavailable in the current environment'
    };
  }

  return {
    kind: 'unsupported',
    available: false,
    status: 'unsupported',
    mime_type: getDisplayMimeType(sourcePath),
    url: null,
    inline_content: null,
    message: 'This file type is not supported for online preview yet'
  };
}

async function getPolicyAppliedResource(id, user = null) {
  const resource = await getResourceById(id);
  if (!resource) {
    throw new HttpError(404, 'Resource not found');
  }

  const policyApplied = applyResourcePolicy(resource);
  assertResourceVisibleToUser(policyApplied, user);
  return policyApplied;
}

export async function getResourceDetail(id, user = null) {
  const resource = await getPolicyAppliedResource(id, user);
  const runtime = buildRuntime(resource);
  const preview = await buildPreview(resource, runtime);

  return {
    resource: {
      ...resource,
      runtime_enabled: resource.effective_runtime_enabled
    },
    runtime,
    preview
  };
}

export async function downloadResource(id, user) {
  const resource = await getPolicyAppliedResource(id, user);

  if (!resource.is_downloadable) {
    throw new HttpError(403, 'This resource is not downloadable');
  }

  await insertDownloadLog({
    userId: user.id,
    resourceId: resource.id,
    courseId: resource.course_id
  });

  return {
    resource_id: id,
    download_url: `/api/resources/${id}/content`,
    file_name: resource.name
  };
}

export async function getResourceRuntime(id, user = null) {
  const resource = await getPolicyAppliedResource(id, user);

  return {
    resource_id: id,
    ...buildRuntime(resource),
    runtime_reason: resource.runtime_reason
  };
}

async function resolvePreviewAssetPath(resource) {
  const sourcePath = await resolveSourcePath(resource);
  const resourceType = String(resource.resource_type || '').toLowerCase();

  if (resource.effective_runtime_enabled && resource.preview_url) {
    const runtimePath = await resolveResourceAbsolutePath(resource.preview_url);
    return runtimePath || sourcePath;
  }

  if (IMAGE_TYPES.has(resourceType) || VIDEO_TYPES.has(resourceType) || resourceType === 'pdf') {
    return sourcePath;
  }

  if (OFFICE_TYPES.has(resourceType)) {
    const preview = await ensureOfficePreview(resource, sourcePath);
    if (preview.status !== 'ready' || !preview.filePath) {
      throw new HttpError(
        503,
        'Preview is not available',
        preview.message || 'Office preview generation failed'
      );
    }
    return preview.filePath;
  }

  throw new HttpError(404, 'Preview asset not found');
}

export async function streamResourceContent(id, user, res) {
  const resource = await getPolicyAppliedResource(id, user);
  const sourcePath = await resolveSourcePath(resource);
  const contentType = getContentTypeForPath(sourcePath);

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(
      resource.name
    )}`
  });
  await pipeline(fs.createReadStream(sourcePath), res);
}

export async function streamResourcePreviewAsset(id, user, res) {
  const resource = await getPolicyAppliedResource(id, user);
  const filePath = await resolvePreviewAssetPath(resource);
  const contentType = getContentTypeForPath(filePath);

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Disposition': 'inline'
  });
  await pipeline(fs.createReadStream(filePath), res);
}
