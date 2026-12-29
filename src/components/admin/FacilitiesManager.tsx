import { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import { FACILITY_ICON_OPTIONS } from '../../data/defaults';
import { deleteFacility, saveFacility } from '../../lib/hostelService';
import { FacilityRecord } from '../../types/hostel';
import { HostelIcon } from '../ui/IconMap';

export function FacilitiesManager({
  facilities,
  onRefresh,
  onNotify,
}: {
  facilities: FacilityRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<FacilityRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<FacilityRecord | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('Wifi');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setIcon('Wifi');
    setIsPublished(true);
    setEditorOpen(true);
  };

  const openEdit = (fac: FacilityRecord) => {
    setEditing(fac);
    setTitle(fac.title);
    setDescription(fac.description);
    setIcon(fac.icon);
    setIsPublished(fac.isPublished);
    setEditorOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      onNotify('error', 'Please enter a facility title.');
      return;
    }
    setSaving(true);
    try {
      await saveFacility(
        {
          title,
          description,
          icon,
          imageUrl: editing?.imageUrl || '',
          isPublished,
          displayOrder: editing ? editing.displayOrder : facilities.length + 1,
        },
        editing?.id
      );
      await onRefresh();
      setEditorOpen(false);
      onNotify('success', 'Facility saved.');
    } catch {
      onNotify('error', 'Could not save facility.');
    } finally {
      setSaving(false);
    }
  };

  const handleReorder = async (fac: FacilityRecord, delta: number) => {
    const idx = facilities.findIndex((f) => f.id === fac.id);
    const swap = facilities[idx + delta];
    if (!swap) return;
    try {
      await Promise.all([
        saveFacility({ ...fac, displayOrder: swap.displayOrder }, fac.id),
        saveFacility({ ...swap, displayOrder: fac.displayOrder }, swap.id),
      ]);
      await onRefresh();
    } catch {
      onNotify('error', 'Could not reorder facilities.');
    }
  };

  const handleToggle = async (fac: FacilityRecord) => {
    try {
      await saveFacility({ ...fac, isPublished: !fac.isPublished }, fac.id);
      await onRefresh();
    } catch {
      onNotify('error', 'Could not toggle visibility.');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deleteFacility(confirmDelete.id);
      await onRefresh();
      setConfirmDelete(null);
      onNotify('success', 'Facility deleted.');
    } catch {
      onNotify('error', 'Could not delete facility.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white">Manage Facilities</h2>
          <p className="text-sm text-[#C9BEB3]">
            Add, edit, reorder, or hide amenities displayed on the public website.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold glow-orange-btn cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add Facility
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {facilities.map((fac, idx) => (
          <div key={fac.id} className="bg-[#231815] border border-white/10 rounded-2xl p-5 flex flex-col">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-[#B8512A]/15 border border-[#B8512A]/30 text-[#DE7E52] flex items-center justify-center shrink-0">
                <HostelIcon name={fac.icon} className="w-5 h-5" />
              </div>
              <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${fac.isPublished ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-[#C9BEB3]'}`}>
                {fac.isPublished ? 'Visible' : 'Hidden'}
              </span>
            </div>
            <h3 className="text-base font-semibold text-white">{fac.title}</h3>
            <p className="text-xs text-[#C9BEB3] mt-1 flex-1 leading-relaxed">{fac.description}</p>
            <div className="mt-4 pt-3 border-t border-white/8 flex items-center justify-between">
              <div className="flex gap-1">
                <button type="button" disabled={idx === 0} onClick={() => handleReorder(fac, -1)} aria-label={`Move ${fac.title} up`} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-white cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                <button type="button" disabled={idx === facilities.length - 1} onClick={() => handleReorder(fac, 1)} aria-label={`Move ${fac.title} down`} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-white cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => handleToggle(fac)} aria-label="Toggle visibility" className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#D8B98B] cursor-pointer">{fac.isPublished ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}</button>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => openEdit(fac)} aria-label={`Edit ${fac.title}`} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => setConfirmDelete(fac)} aria-label={`Delete ${fac.title}`} className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editorOpen && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setEditorOpen(false)} role="dialog" aria-modal="true">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[#231815] border border-white/15 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-white">{editing ? 'Edit Facility' : 'Add Facility'}</h3>
              <button type="button" onClick={() => setEditorOpen(false)} className="w-8 h-8 rounded-full bg-white/5 text-white flex items-center justify-center cursor-pointer" aria-label="Close"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Facility Title *</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Description</label>
              <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white resize-none" />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-2">Choose Icon</label>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {FACILITY_ICON_OPTIONS.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setIcon(name)}
                    aria-label={name}
                    className={`h-9 rounded-lg flex items-center justify-center border cursor-pointer transition-colors ${
                      icon === name
                        ? 'bg-[#B8512A] border-[#B8512A] text-white'
                        : 'bg-[#140E0C] border-white/10 text-[#C9BEB3] hover:text-white'
                    }`}
                  >
                    <HostelIcon name={name} className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="accent-[#B8512A] w-4 h-4" />
              Show on website
            </label>
            <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
              <button type="button" onClick={() => setEditorOpen(false)} className="px-5 py-2 rounded-full border border-white/15 text-sm text-white cursor-pointer">Cancel</button>
              <button type="button" disabled={saving} onClick={handleSave} className="px-6 py-2 rounded-full bg-[#B8512A] text-white text-sm font-semibold cursor-pointer">{saving ? 'Saving...' : 'Save Facility'}</button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm bg-[#231815] border border-white/15 rounded-2xl p-6 text-center">
            <Trash2 className="w-9 h-9 text-rose-400 mx-auto mb-3" />
            <h3 className="font-serif text-lg font-bold text-white mb-2">Delete facility?</h3>
            <p className="text-sm text-[#C9BEB3] mb-6">&ldquo;{confirmDelete.title}&rdquo; will be removed.</p>
            <div className="flex justify-center gap-3">
              <button type="button" onClick={() => setConfirmDelete(null)} className="px-5 py-2 rounded-full border border-white/15 text-sm text-white cursor-pointer">Cancel</button>
              <button type="button" onClick={handleDelete} className="px-5 py-2 rounded-full bg-rose-600 text-sm font-semibold text-white cursor-pointer">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
