import { ok } from '../shared/response.js';
import {
  downloadResource,
  getResourceDetail,
  getResourceRuntime,
  streamResourceContent,
  streamResourcePreviewAsset
} from './service.js';

export async function getResourceDetailHandler({ params, user }) {
  return ok(await getResourceDetail(params.id, user));
}

export async function downloadResourceHandler({ params, user }) {
  return ok(await downloadResource(params.id, user));
}

export async function getResourceRuntimeHandler({ params, user }) {
  return ok(await getResourceRuntime(params.id, user));
}

export async function getResourceContentHandler({ params, user, res }) {
  await streamResourceContent(params.id, user, res);
  return { status: 200, body: null };
}

export async function getResourcePreviewAssetHandler({ params, user, res }) {
  await streamResourcePreviewAsset(params.id, user, res);
  return { status: 200, body: null };
}
