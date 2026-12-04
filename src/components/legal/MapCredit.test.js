import { describe, it, expect } from 'vitest';
import { isDysonMap } from './MapCredit';

describe('isDysonMap', () => {
  it('recognises maps imported from Dyson Logos', () => {
    expect(isDysonMap('https://rpgcharacters.wordpress.com/wp-content/uploads/2024/01/map.png')).toBe(true);
    expect(isDysonMap('https://i0.wp.com/rpgcharacters.wordpress.com/wp-content/uploads/map.jpg?ssl=1')).toBe(true);
    expect(isDysonMap('https://dysonlogos.blog/wp-content/uploads/map.png')).toBe(true);
  });
  it('ignores other images and bad input', () => {
    expect(isDysonMap('https://suofaewpbrzbixplwzvs.supabase.co/storage/v1/object/public/maps/x.png')).toBe(false);
    expect(isDysonMap('https://i0.wp.com/someoneelse.wordpress.com/map.png')).toBe(false);
    expect(isDysonMap('')).toBe(false);
    expect(isDysonMap(null)).toBe(false);
  });
});
