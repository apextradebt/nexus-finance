import {
  parseWebDavPropfind,
  sanitizeFilename,
  slugifyProjectName,
} from './nextcloud.utils';

describe('nextcloud.utils', () => {
  it('slugifyProjectName normalizes accents and special chars', () => {
    expect(slugifyProjectName('Déploiement Infrastructure Cloud')).toBe(
      'deploiement-infrastructure-cloud',
    );
    expect(slugifyProjectName('  Audit & Acquisition SCI 2026! ')).toBe(
      'audit-acquisition-sci-2026',
    );
  });

  it('sanitizeFilename blocks path traversal', () => {
    expect(sanitizeFilename('rapport.pdf')).toBe('rapport.pdf');
    expect(() => sanitizeFilename('..')).toThrow();
    expect(() => sanitizeFilename('.')).toThrow();
  });

  it('parseWebDavPropfind parses XML and skips the parent folder itself', () => {
    const sampleXml = `<?xml version="1.0"?>
    <d:multistatus xmlns:d="DAV:">
      <d:response>
        <d:href>/remote.php/dav/files/nextcloud/NEXUS-ERP/Projects/cloud-erp/</d:href>
        <d:propstat>
          <d:prop>
            <d:resourcetype><d:collection/></d:resourcetype>
            <d:getlastmodified>Wed, 25 Nov 2026 10:00:00 GMT</d:getlastmodified>
          </d:prop>
        </d:propstat>
      </d:response>
      <d:response>
        <d:href>/remote.php/dav/files/nextcloud/NEXUS-ERP/Projects/cloud-erp/.notes/</d:href>
        <d:propstat>
          <d:prop>
            <d:resourcetype><d:collection/></d:resourcetype>
          </d:prop>
        </d:propstat>
      </d:response>
      <d:response>
        <d:href>/remote.php/dav/files/nextcloud/NEXUS-ERP/Projects/cloud-erp/specs.pdf</d:href>
        <d:propstat>
          <d:prop>
            <d:getcontentlength>102400</d:getcontentlength>
            <d:getcontenttype>application/pdf</d:getcontenttype>
            <d:getlastmodified>Wed, 25 Nov 2026 10:15:00 GMT</d:getlastmodified>
            <d:resourcetype/>
          </d:prop>
        </d:propstat>
      </d:response>
    </d:multistatus>`;

    const entries = parseWebDavPropfind(
      sampleXml,
      'nextcloud',
      '/NEXUS-ERP/Projects/cloud-erp',
    );

    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({ name: '.notes', isDirectory: true });
    expect(entries[1]).toMatchObject({
      name: 'specs.pdf',
      size: 102400,
      mimeType: 'application/pdf',
      extension: 'pdf',
      isDirectory: false,
    });
  });
});
