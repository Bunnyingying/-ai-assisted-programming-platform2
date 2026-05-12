import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';

const COURSE_PATH_PREFIXES = ['/files/', '/runtime/', '/media/'];

const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.db': 'application/octet-stream',
  '.doc': 'application/msword',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.gif': 'image/gif',
  '.htm': 'text/html; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.pptx':
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.xlsx':
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.zip': 'application/zip'
};

function isSafeChildPath(root, targetPath) {
  const relative = path.relative(root, targetPath);
  return !relative.startsWith('..') && !path.isAbsolute(relative);
}

function tryResolveInRoot(root, relativePath) {
  const targetPath = path.resolve(root, relativePath);
  if (!isSafeChildPath(root, targetPath)) return null;
  return targetPath;
}

async function firstExistingPath(targets) {
  for (const target of targets) {
    if (!target) continue;
    try {
      const stat = await fs.stat(target);
      if (stat.isFile()) return target;
    } catch {
      continue;
    }
  }
  return null;
}

function extractRelativePath(assetUrl) {
  const normalized = String(assetUrl || '').split('?')[0].split('#')[0];
  const prefix = COURSE_PATH_PREFIXES.find((item) => normalized.startsWith(item));
  if (prefix) {
    return decodeURIComponent(normalized.slice(prefix.length));
  }

  if (normalized.startsWith('/uploads/')) {
    return decodeURIComponent(normalized.slice('/uploads/'.length));
  }

  return null;
}

export async function resolveResourceAbsolutePath(assetUrl) {
  const normalized = String(assetUrl || '').split('?')[0].split('#')[0];
  const prefix = COURSE_PATH_PREFIXES.find((item) => normalized.startsWith(item));
  if (prefix) {
    const relativePath = decodeURIComponent(normalized.slice(prefix.length));
    const candidates = config.coursePackRoots.map((root) =>
      tryResolveInRoot(root, relativePath)
    );
    return firstExistingPath(candidates);
  }

  if (normalized.startsWith('/uploads/')) {
    const relativePath = decodeURIComponent(normalized.slice('/uploads/'.length));
    return firstExistingPath([tryResolveInRoot(config.uploadRoot, relativePath)]);
  }

  return null;
}

export function getContentTypeForPath(filePath) {
  const ext = path.extname(String(filePath || '')).toLowerCase();
  return CONTENT_TYPES[ext] || 'application/octet-stream';
}

export function getRelativePathFromAssetUrl(assetUrl) {
  return extractRelativePath(assetUrl);
}

