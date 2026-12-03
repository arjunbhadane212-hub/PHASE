// Avatar picker — the grid of 15 default profile pictures. Opened from the
// profile panel's avatar. Selecting one calls set_avatar() and refreshes the
// user so every surface (league rows, profile, panel) updates at once.

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { X, Check, Loader2 } from '../icons';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../contexts/AuthContext';
import { AVATAR_IDS } from '../../art/avatars';
import Avatar from '../Avatar';

export default function AvatarPicker({ open, onClose }) {
  const { user, refreshUser } = useAuth();
  const [saving, setSaving] = useState(null);
  const current = user?.avatar_id;
  const name = `${user?.first_name || ''} ${user?.last_name || ''}`.trim();

  const choose = async (id) => {
    if (saving || id === current) { if (id === current) onClose?.(); return; }
    setSaving(id);
    try {
      const { error } = await supabase.rpc('set_avatar', { p_avatar_id: id });
      if (error) throw error;
      await refreshUser().catch(() => {});
      toast.success('Profile picture updated');
      onClose?.();
    } catch (e) {
      toast.error(e?.message || "Couldn't update your picture. Try again.");
    } finally {
      setSaving(null);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[10050] flex items-end sm:items-center justify-center p-0 sm:p-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={onClose}
          data-testid="avatar-picker"
        >
          <div className="absolute inset-0 bg-black/55" />
          <motion.div
            className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 pb-8 sm:pb-6"
            style={{ background: 'var(--gm-card)' }}
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-display text-[22px] text-[color:var(--gm-ink)]">Pick your picture</h3>
              <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center text-[color:var(--gm-muted)] hover:text-[color:var(--gm-ink)]" aria-label="Close">
                <X className="w-4 h-4" strokeWidth={2.5} />
              </button>
            </div>
            <p className="text-[14px] text-[color:var(--gm-muted)] mb-4">Choose a look. You can change it any time.</p>

            <div className="grid grid-cols-5 gap-3">
              {AVATAR_IDS.map((id) => {
                const isCurrent = id === current;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => choose(id)}
                    disabled={!!saving}
                    className="relative rounded-full transition-transform active:scale-95 disabled:opacity-60"
                    style={isCurrent ? { boxShadow: '0 0 0 3px var(--gm-ink)' } : undefined}
                    data-testid={`avatar-option-${id}`}
                    aria-label={`Avatar ${id}`}
                  >
                    <Avatar avatarId={id} name={name} size={54} />
                    {isCurrent && (
                      <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: 'var(--gm-ink)' }}>
                        <Check className="w-3 h-3 text-[color:var(--gm-bg)]" strokeWidth={3} />
                      </span>
                    )}
                    {saving === id && (
                      <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/30">
                        <Loader2 className="w-5 h-5 animate-spin text-white" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
