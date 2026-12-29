import { useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { uploadMediaFile } from '../../lib/firebase';
import { deleteRoom, saveRoom } from '../../lib/hostelService';
import { AvailabilityStatus, RoomRecord, RoomType } from '../../types/hostel';
import { isSafeMediaUrl, validateUploadFile } from '../../utils/media';
import { calculateAvailableBeds, formatRoomPrice } from '../../utils/validation';
import { SafeImage } from '../ui/SafeImage';

const ROOM_TYPES: RoomType[] = [
  'Single Sharing',
  'Double Sharing',
  'Triple Sharing',
  'Four Sharing',
  'Custom',
];

const AVAILABILITY_OPTIONS: AvailabilityStatus[] = [
  'Ask for availability',
  'Available',
  'Limited',
  'Full',
];

export function RoomsManager({
  rooms,
  onRefresh,
  onNotify,
}: {
  rooms: RoomRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<RoomRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState('');
  const [roomType, setRoomType] = useState<RoomType>('Single Sharing');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(0);
  const [priceLabel, setPriceLabel] = useState('');
  const [capacity, setCapacity] = useState(1);
  const [totalBeds, setTotalBeds] = useState(0);
  const [occupiedBeds, setOccupiedBeds] = useState(0);
  const [facilitiesText, setFacilitiesText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [availability, setAvailability] = useState<AvailabilityStatus>('Ask for availability');
  const [securityDeposit, setSecurityDeposit] = useState(0);
  const [electricityNote, setElectricityNote] = useState('');
  const [mealsIncluded, setMealsIncluded] = useState(true);
  const [isPublished, setIsPublished] = useState(true);

  const openCreate = () => {
    setEditingRoom(null);
    setTitle('');
    setRoomType('Single Sharing');
    setDescription('');
    setPrice(0);
    setPriceLabel('');
    setCapacity(1);
    setTotalBeds(0);
    setOccupiedBeds(0);
    setFacilitiesText('Comfortable bed, Personal storage, Study space');
    setImages(['/assets/hostel/room-single.png']);
    setNewImageUrl('');
    setAvailability('Ask for availability');
    setSecurityDeposit(0);
    setElectricityNote('Shared sub-meter');
    setMealsIncluded(true);
    setIsPublished(true);
    setEditorOpen(true);
  };

  const openEdit = (room: RoomRecord) => {
    setEditingRoom(room);
    setTitle(room.title);
    setRoomType(room.roomType);
    setDescription(room.description);
    setPrice(room.price);
    setPriceLabel(room.priceLabel || '');
    setCapacity(room.capacity);
    setTotalBeds(room.totalBeds);
    setOccupiedBeds(room.occupiedBeds);
    setFacilitiesText((room.facilities || []).join(', '));
    setImages(room.images || []);
    setNewImageUrl('');
    setAvailability(room.availability);
    setSecurityDeposit(room.securityDeposit || 0);
    setElectricityNote(room.electricityNote || '');
    setMealsIncluded(Boolean(room.mealsIncluded));
    setIsPublished(room.isPublished);
    setEditorOpen(true);
  };

  const handleUploadImage = async (file?: File) => {
    if (!file) return;
    const check = validateUploadFile(file, 'image');
    if (!check.valid) {
      onNotify('error', check.error || 'Invalid image file.');
      return;
    }
    setUploading(true);
    try {
      const url = await uploadMediaFile(file, 'hostel-images');
      setImages((prev) => [...prev.slice(0, 7), url]);
      onNotify('success', 'Room image uploaded.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error
          ? `Upload failed: ${err.message}`
          : 'Upload failed. You can also add a direct image URL.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      onNotify('error', 'Please enter a room title.');
      return;
    }
    const safeOccupied = Math.min(totalBeds, Math.max(0, occupiedBeds));
    setSaving(true);
    try {
      await saveRoom(
        {
          title,
          roomType,
          description,
          price,
          priceLabel,
          capacity,
          totalBeds,
          occupiedBeds: safeOccupied,
          availableBeds: calculateAvailableBeds(totalBeds, safeOccupied),
          facilities: facilitiesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          images: images.filter((u) => isSafeMediaUrl(u)),
          availability,
          securityDeposit,
          electricityNote,
          mealsIncluded,
          isPublished,
          displayOrder: editingRoom ? editingRoom.displayOrder : rooms.length + 1,
        },
        editingRoom?.id
      );
      await onRefresh();
      setEditorOpen(false);
      onNotify('success', 'Room saved successfully.');
    } catch {
      onNotify('error', 'Could not save room.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (room: RoomRecord) => {
    try {
      await saveRoom({ ...room, isPublished: !room.isPublished }, room.id);
      await onRefresh();
      onNotify('success', room.isPublished ? 'Room unpublished.' : 'Room published.');
    } catch {
      onNotify('error', 'Could not update room visibility.');
    }
  };

  const confirmRemove = async () => {
    if (!confirmDelete) return;
    try {
      await deleteRoom(confirmDelete.id);
      await onRefresh();
      setConfirmDelete(null);
      onNotify('success', 'Room deleted.');
    } catch {
      onNotify('error', 'Could not delete room.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white">Manage Rooms &amp; Pricing</h2>
          <p className="text-sm text-[#C9BEB3]">
            Update rent, available beds, room photos, and publishing status anytime.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold glow-orange-btn cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add Room
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {rooms.map((room) => (
          <div key={room.id} className="bg-[#231815] border border-white/10 rounded-2xl overflow-hidden flex flex-col">
            <div className="relative aspect-[16/9] bg-[#140E0C]">
              <SafeImage
                src={room.images?.[0] || '/assets/hostel/room-single.png'}
                alt={room.title}
                className="w-full h-full object-cover"
              />
              <span
                className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                  room.isPublished ? 'bg-emerald-500/85 text-white' : 'bg-[#140E0C]/85 text-[#C9BEB3]'
                }`}
              >
                {room.isPublished ? 'Published' : 'Draft'}
              </span>
            </div>

            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] text-[#D8B98B]">{room.roomType}</span>
                  <h3 className="font-serif text-lg font-bold text-white">{room.title}</h3>
                </div>
                <span className="text-sm font-bold text-[#DE7E52] tabular-nums">
                  {formatRoomPrice(room.price, room.priceLabel)}
                </span>
              </div>

              <div className="mt-3 text-xs text-[#C9BEB3] space-y-1 tabular-nums">
                <p>Status: <span className="text-white">{room.availability}</span></p>
                <p>Capacity: <span className="text-white">{room.capacity}</span> · Beds: <span className="text-white">{room.availableBeds} free / {room.totalBeds} total</span></p>
              </div>

              <div className="mt-auto pt-4 flex items-center justify-end gap-2 border-t border-white/8">
                <button
                  type="button"
                  onClick={() => togglePublish(room)}
                  aria-label={room.isPublished ? `Hide ${room.title}` : `Publish ${room.title}`}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-[#D8B98B] cursor-pointer"
                >
                  {room.isPublished ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(room)}
                  aria-label={`Edit ${room.title}`}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-white cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(room)}
                  aria-label={`Delete ${room.title}`}
                  className="p-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Editor Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditorOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#231815] border border-white/15 rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-white">
                {editingRoom ? 'Edit Room' : 'Add New Room'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="w-8 h-8 rounded-full bg-white/5 text-white flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Room Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Room Type</label>
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value as RoomType)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
                >
                  {ROOM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white resize-none"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Rent (₹, 0 = Contact)</label>
                <input
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Capacity</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Total Beds</label>
                <input
                  type="number"
                  min={0}
                  value={totalBeds}
                  onChange={(e) => setTotalBeds(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Occupied Beds</label>
                <input
                  type="number"
                  min={0}
                  max={totalBeds}
                  value={occupiedBeds}
                  onChange={(e) => setOccupiedBeds(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Custom Price Label (optional)</label>
                <input
                  type="text"
                  value={priceLabel}
                  onChange={(e) => setPriceLabel(e.target.value)}
                  placeholder="e.g., From ₹6,500/mo"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Availability Status</label>
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as AvailabilityStatus)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
                >
                  {AVAILABILITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Security Deposit (₹, 0 = Ask)</label>
                <input
                  type="number"
                  min={0}
                  value={securityDeposit}
                  onChange={(e) => setSecurityDeposit(Number(e.target.value) || 0)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Electricity Note</label>
                <input
                  type="text"
                  value={electricityNote}
                  onChange={(e) => setElectricityNote(e.target.value)}
                  placeholder="e.g., As per sub-meter"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-white cursor-pointer py-2.5">
                <input
                  type="checkbox"
                  checked={mealsIncluded}
                  onChange={(e) => setMealsIncluded(e.target.checked)}
                  className="accent-[#B8512A] w-4 h-4"
                />
                Meals included
              </label>
            </div>

            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Room Facilities (comma-separated)</label>
              <input
                type="text"
                value={facilitiesText}
                onChange={(e) => setFacilitiesText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
              />
            </div>

            {/* Room Images Manager */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs text-[#EFE6DB]">Room Photos ({images.length}/8)</label>
                <label className="inline-flex items-center gap-1.5 text-xs text-[#DE7E52] font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  {uploading ? 'Uploading...' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      handleUploadImage(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="Or paste HTTPS image URL..."
                  className="flex-1 px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newImageUrl.trim() && isSafeMediaUrl(newImageUrl)) {
                      setImages((prev) => [...prev.slice(0, 7), newImageUrl.trim()]);
                      setNewImageUrl('');
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-white cursor-pointer"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {images.map((url, i) => (
                  <div key={`${url}-${i}`} className="relative w-20 h-14 rounded-lg overflow-hidden border border-white/15">
                    <SafeImage src={url} alt={`Room preview ${i + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                      aria-label="Remove photo"
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/80 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="accent-[#B8512A] w-4 h-4"
              />
              Published on website
            </label>

            <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
              <button type="button" onClick={() => setEditorOpen(false)} className="px-5 py-2.5 rounded-full border border-white/15 text-sm text-white cursor-pointer">Cancel</button>
              <button type="button" disabled={saving} onClick={handleSave} className="px-6 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold cursor-pointer">
                {saving ? 'Saving...' : 'Save Room'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm bg-[#231815] border border-white/15 rounded-2xl p-6 text-center">
            <Trash2 className="w-9 h-9 text-rose-400 mx-auto mb-3" />
            <h3 className="font-serif text-lg font-bold text-white mb-2">Delete room?</h3>
            <p className="text-sm text-[#C9BEB3] mb-6">&ldquo;{confirmDelete.title}&rdquo; will be permanently deleted.</p>
            <div className="flex justify-center gap-3">
              <button type="button" onClick={() => setConfirmDelete(null)} className="px-5 py-2 rounded-full border border-white/15 text-sm text-white cursor-pointer">Cancel</button>
              <button type="button" onClick={confirmRemove} className="px-5 py-2 rounded-full bg-rose-600 text-sm font-semibold text-white cursor-pointer">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
