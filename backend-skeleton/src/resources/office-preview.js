import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { config } from '../config.js';

const previewJobs = new Map();

function buildPreviewPaths(resource, sourcePath) {
  const sourceExt = path.extname(sourcePath);
  const previewDir = path.resolve(config.previewCacheRoot, resource.id);
  const previewFilePath = path.resolve(previewDir, `${resource.id}.pdf`);

  return {
    previewDir,
    previewFilePath,
    sourceExt
  };
}

async function fileExists(filePath) {
  try {
    const stat = await fs.stat(filePath);
    return stat.isFile();
  } catch {
    return false;
  }
}

async function ensurePreviewDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

function getLibreOfficeCommand() {
  const bin = config.libreOfficeBin;
  if (process.platform !== 'win32') return bin;

  if (bin.toLowerCase().endsWith('soffice.exe')) {
    return `${bin.slice(0, -4)}.com`;
  }

  return bin;
}

function getLibreOfficeArguments(sourcePath, previewDir) {
  const ext = path.extname(sourcePath).toLowerCase();
  const convertTarget =
    ext === '.pptx' ? 'pdf:impress_pdf_Export' : 'pdf';

  return ['--headless', '--convert-to', convertTarget, '--outdir', previewDir, sourcePath];
}

async function convertWithLibreOffice(sourcePath, previewDir) {
  await ensurePreviewDir(previewDir);

  return new Promise((resolve, reject) => {
    const child = spawn(
      getLibreOfficeCommand(),
      getLibreOfficeArguments(sourcePath, previewDir),
      {
        windowsHide: true
      }
    );

    let stderr = '';

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (error) => {
      reject(error);
    });

    child.on('close', (code) => {
      if (code !== 0) {
        reject(
          new Error(
            stderr.trim() ||
              `LibreOffice conversion failed with exit code ${code}`
          )
        );
        return;
      }

      resolve();
    });
  });
}

async function runConversion(resource, sourcePath) {
  const { previewDir, previewFilePath } = buildPreviewPaths(resource, sourcePath);
  const sourceStat = await fs.stat(sourcePath);
  const maxBytes = config.previewMaxSourceMb * 1024 * 1024;

  if (sourceStat.size > maxBytes) {
    throw new Error(
      `Source file exceeds preview limit of ${config.previewMaxSourceMb} MB`
    );
  }

  await convertWithLibreOffice(sourcePath, previewDir);

  const converted = path.resolve(
    previewDir,
    `${path.basename(sourcePath, path.extname(sourcePath))}.pdf`
  );

  if (converted !== previewFilePath && (await fileExists(converted))) {
    await fs.copyFile(converted, previewFilePath);
  }

  if (!(await fileExists(previewFilePath))) {
    throw new Error('Converted PDF was not created');
  }

  return previewFilePath;
}

export async function ensureOfficePreview(resource, sourcePath) {
  const paths = buildPreviewPaths(resource, sourcePath);
  if (await fileExists(paths.previewFilePath)) {
    return {
      status: 'ready',
      filePath: paths.previewFilePath
    };
  }

  if (!previewJobs.has(resource.id)) {
    previewJobs.set(
      resource.id,
      runConversion(resource, sourcePath).finally(() => {
        previewJobs.delete(resource.id);
      })
    );
  }

  try {
    const filePath = await previewJobs.get(resource.id);
    return {
      status: 'ready',
      filePath
    };
  } catch (error) {
    return {
      status: 'failed',
      filePath: null,
      message: String(error?.message || error)
    };
  }
}
