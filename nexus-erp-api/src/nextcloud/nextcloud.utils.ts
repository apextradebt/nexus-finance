import { XMLParser } from 'fast-xml-parser';
import { extname } from 'path';
import { WebDavEntry } from './nextcloud.types';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  removeNSPrefix: true,
  isArray: (tagName) => tagName === 'response',
});

export function slugifyProjectName(title: string): string {
  const normalized = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return normalized || 'projet';
}

export function normalizeFolderPath(folderPath: string): string {
  const trimmed = folderPath.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}` : '';
}

export function encodeWebDavPath(path: string): string {
  return path
    .replace(/\\/g, '/')
    .split('/')
    .filter((segment) => segment.length > 0)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export function sanitizeFilename(filename: string): string {
  const cleaned = filename.replace(/[\\/]/g, '').trim();
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    throw new Error('Nom de fichier invalide');
  }
  return cleaned;
}

export function parseWebDavPropfind(
  xml: string,
  user: string,
  requestedFolderPath: string,
): WebDavEntry[] {
  if (!xml || typeof xml !== 'string') {
    return [];
  }

  const parsed = xmlParser.parse(xml) as {
    multistatus?: { response?: Array<Record<string, unknown>> };
  };

  const responses = parsed?.multistatus?.response ?? [];
  const davBasePrefix = `/remote.php/dav/files/${encodeURIComponent(user)}`;
  const normalizedRequested = normalizeFolderPath(requestedFolderPath).replace(/\/+$/, '');

  const entries: WebDavEntry[] = [];

  for (const item of responses) {
    const rawHref = String(item.href ?? '');
    const decodedHref = decodeURIComponent(rawHref).replace(/\/+$/, '');
    const decodedBasePrefix = decodeURIComponent(davBasePrefix);

    const relativePath = decodedHref.startsWith(decodedBasePrefix)
      ? decodedHref.slice(decodedBasePrefix.length) || '/'
      : decodedHref;

    // Ignore the parent folder itself
    if (normalizeFolderPath(relativePath) === normalizedRequested) {
      continue;
    }

    const propstatRaw = item.propstat;
    const propstat = Array.isArray(propstatRaw)
      ? (propstatRaw[0] as Record<string, unknown>)
      : (propstatRaw as Record<string, unknown> | undefined);

    const prop = (propstat?.prop ?? {}) as Record<string, unknown>;
    const resourceType = prop.resourcetype as Record<string, unknown> | string | undefined;
    const isDirectory =
      typeof resourceType === 'object' &&
      resourceType !== null &&
      Object.prototype.hasOwnProperty.call(resourceType, 'collection');

    const segments = relativePath.split('/').filter(Boolean);
    const fallbackName = segments[segments.length - 1] ?? '';
    const displayName = prop.displayname ? String(prop.displayname) : fallbackName;
    const name = displayName || fallbackName;

    const size = Number(prop.getcontentlength ?? 0) || 0;
    const mimeType = prop.getcontenttype
      ? String(prop.getcontenttype)
      : isDirectory
        ? 'inode/directory'
        : 'application/octet-stream';
    const lastModifiedRaw = prop.getlastmodified ? String(prop.getlastmodified) : '';
    const lastModified = lastModifiedRaw
      ? new Date(lastModifiedRaw).toISOString()
      : new Date().toISOString();

    const ext = isDirectory ? '' : extname(name).replace(/^\./, '').toLowerCase();

    entries.push({
      href: rawHref,
      name,
      path: normalizeFolderPath(relativePath),
      size,
      mimeType,
      lastModified,
      isDirectory,
      extension: ext,
    });
  }

  return entries;
}
