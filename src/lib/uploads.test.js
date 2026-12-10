import { describe, it, expect } from 'vitest';
import { uploadProblem, uploadPath, UPLOAD_MAX_BYTES, UPLOAD_ACCEPT } from './uploads';

describe('uploadProblem', () => {
  it('accepts the four image types up to 10 MB', () => {
    for (const type of ['image/png', 'image/jpeg', 'image/webp', 'image/gif']) {
      expect(uploadProblem({ name: 'a', type, size: UPLOAD_MAX_BYTES })).toBeNull();
    }
  });

  it('refuses other types, oversized files and no file', () => {
    expect(uploadProblem({ name: 'a.svg', type: 'image/svg+xml', size: 10 })).toMatch(/Images only/);
    expect(uploadProblem({ name: 'a.pdf', type: 'application/pdf', size: 10 })).toMatch(/Images only/);
    expect(uploadProblem({ name: 'a.png', type: '', size: 10 })).toMatch(/Images only/);
    expect(uploadProblem({ name: 'a.png', type: 'image/png', size: UPLOAD_MAX_BYTES + 1 })).toMatch(/10 MB/);
    expect(uploadProblem(null)).toMatch(/Pick an image/);
  });

  it('builds the accept list from the same types', () => {
    expect(UPLOAD_ACCEPT).toBe('image/png,image/jpeg,image/webp,image/gif');
  });
});

describe('uploadPath', () => {
  const uid = '11111111-2222-3333-4444-555555555555';

  it('puts the file in the user folder with an extension from its type', () => {
    expect(uploadPath(uid, { name: 'Map.PNG', type: 'image/png' }, 123, 'abc')).toBe(`${uid}/123-abc.png`);
    expect(uploadPath(uid, { name: 'photo.jpeg', type: 'image/jpeg' }, 1, 'x')).toBe(`${uid}/1-x.jpg`);
  });

  it('never lets the file name add folders or odd characters', () => {
    expect(uploadPath(uid, { name: '../../evil.p/n?g', type: '' }, 1, 'x')).toBe(`${uid}/1-x.png`);
    expect(uploadPath(uid, { name: 'noext', type: '' }, 1, 'x')).toBe(`${uid}/1-x.bin`);
  });

  it('defaults the time and random parts', () => {
    expect(uploadPath(uid, { name: 'a.gif', type: 'image/gif' })).toMatch(new RegExp(`^${uid}/\\d+-[a-z0-9]+\\.gif$`));
  });
});
