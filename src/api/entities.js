import { supabase } from './supabaseClient';
import { fetchAllPages } from '@/lib/fetchAllPages';
import { guardWrite, readOnlyFromDbError } from '@/lib/readOnly';
import { uploadProblem, uploadPath } from '@/lib/uploads';

function parseSort(sortStr) {
  if (!sortStr) return null;
  const ascending = !sortStr.startsWith('-');
  const column = sortStr.replace(/^-/, '');
  return { column, ascending };
}

function createEntityAPI(tableName) {
  return {
    async list(sortBy) {
      return fetchAllPages(() => {
        let q = supabase.from(tableName).select('*');
        if (sortBy) {
          const { column, ascending } = parseSort(sortBy);
          q = q.order(column, { ascending });
        }
        // Stable tiebreaker so pages never skip or repeat rows.
        return q.order('id', { ascending: true });
      });
    },

    async filter(query = {}, sortBy = null, limit = null) {
      const build = () => {
        let q = supabase.from(tableName).select('*');
        for (const [key, val] of Object.entries(query)) {
          if (val !== undefined && val !== null) {
            q = q.eq(key, val);
          }
        }
        if (sortBy) {
          const { column, ascending } = parseSort(sortBy);
          q = q.order(column, { ascending });
        }
        return q;
      };
      if (limit) {
        const { data, error } = await build().limit(limit);
        if (error) throw error;
        return data || [];
      }
      // No explicit limit: fetch every row in 1000-row pages.
      return fetchAllPages(() => build().order('id', { ascending: true }));
    },

    async create(payload) {
      guardWrite(tableName, 'create', { payload });
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from(tableName)
        .insert({ ...payload, created_by: user?.id })
        .select()
        .single();
      if (error) throw readOnlyFromDbError(tableName, error) || error;
      return data;
    },

    async update(id, payload) {
      guardWrite(tableName, 'update', { id, payload });
      const { data, error } = await supabase
        .from(tableName)
        .update({ ...payload, updated_date: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw readOnlyFromDbError(tableName, error) || error;
      return data;
    },

    async delete(id) {
      guardWrite(tableName, 'delete', { id });
      const { error } = await supabase.from(tableName).delete().eq('id', id);
      if (error) throw error;
    },
  };
}

export const Campaign = createEntityAPI('campaigns');
export const WorldEntity = createEntityAPI('world_entities');
export const Session = createEntityAPI('sessions');
export const Relationship = createEntityAPI('relationships');
export const CampaignMap = createEntityAPI('campaign_maps');
export const QuickNote = createEntityAPI('quick_notes');
export const RandomTable = createEntityAPI('random_tables');
export const PartyInventory = createEntityAPI('party_inventory');
export const PlayerNote = createEntityAPI('player_notes');
export const Feedback = createEntityAPI('feedback');
export const Announcement = createEntityAPI('announcements');
export const Changelog = createEntityAPI('changelog');
export const Setting = createEntityAPI('app_settings');
export const BattleMap = createEntityAPI('battle_maps');
export const EntityType = createEntityAPI('entity_types');

// Images only (PNG, JPEG, WebP, GIF), up to 10 MB, stored under the user's own
// folder: "<user id>/<file>". The bucket and its storage policies enforce the same.
export async function UploadFile({ file }) {
  const problem = uploadProblem(file);
  if (problem) throw new Error(problem);
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  if (!userId) throw new Error('Sign in to upload images.');
  const fileName = uploadPath(userId, file);
  const { error } = await supabase.storage.from('uploads').upload(fileName, file, { contentType: file.type });
  if (error) throw error;
  const { data } = supabase.storage.from('uploads').getPublicUrl(fileName);
  return { file_url: data.publicUrl };
}

export const functions = {
  invoke: async (name, payload) => {
    const FUNCTION_MAP = {
      exportCampaign: 'export-campaign',
      importCampaign: 'import-campaign',
      importDndBeyondCharacter: 'import-dndbeyond',
      exportAccount: 'export-account',
      deleteAccount: 'delete-account',
      partyInventory: 'party-inventory',
      battleMap: 'battle-map',
      createCheckout: 'create-checkout',
      createBillingPortal: 'create-billing-portal',
      d20Assist: 'd20-assist',
    };
    const fnName = FUNCTION_MAP[name] || name;
    const { data, error } = await supabase.functions.invoke(fnName, { body: payload });
    if (error) {
      // Edge functions reply { error: '…' } on failure; prefer that over the
      // client's generic "Edge Function returned a non-2xx status code".
      try {
        const body = await error.context?.json?.();
        if (body?.error) error.message = String(body.error);
      } catch { /* not JSON */ }
      throw error;
    }
    return { data };
  },
};

export const auth = {
  me: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  },
  isAuthenticated: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return !!session;
  },
  logout: async (redirectUrl) => {
    await supabase.auth.signOut();
    if (redirectUrl) window.location.href = redirectUrl;
  },
  redirectToLogin: () => {},
};
