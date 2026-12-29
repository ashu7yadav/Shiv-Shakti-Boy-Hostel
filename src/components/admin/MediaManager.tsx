import { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Link as LinkIcon,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { GALLERY_CATEGORIES } from '../../data/defaults';
import { deleteUploadedMediaFile, uploadMediaFile } from '../../lib/firebase';
import { deleteGalleryItem, saveGalleryItem } from '../../lib/hostelService';
import { GalleryCategory, GalleryItemRecord, GallerySize, MediaType } from '../../types/hostel';
import { getVideoEmbedInfo, isSafeMediaUrl, validateUploadFile } from '../../utils/media';
import { SafeImage } from '../ui/SafeImage';

export function MediaManager({
  items,
  mode,
  onRefresh,
  onNotify,
}: {
  items: GalleryItemRecord[];
  mode: 'image' | 'video';
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItemRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<GalleryItemRecord | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GalleryCategory>('Rooms');
  const [size, setSize] = useState<GallerySize>('standard');
  const [mediaUrl, setMediaUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [inputMode, setInputMode] = useState<'upload' | 'url'>('upload');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (item.mediaType !== mode) return false;
      const matchCat = categoryFilter === 'All' || item.category === categoryFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [items, mode, categoryFilter, search]);

  const openCreate = () => {
    setEditingItem(null);
    setTitle('');
    setDescription('');
    setCategory('Rooms');
    setSize('standard');
    setMediaUrl('');
    setThumbnailUrl('');
    setIsPublished(true);
    setInputMode(mode === 'video' ? 'url' : 'upload');
    setUploadProgress(null);
    setEditorOpen(true);
  };

  const openEdit = (item: GalleryItemRecord) => {
    setEditingItem(item);
    setTitle(item.title);
    setDescription(item.description);
    setCategory(item.category);
    setSize(item.size || 'standard');
    setMediaUrl(item.mediaUrl);
    setThumbnailUrl(item.thumbnailUrl);
    setIsPublished(item.isPublished);
    setInputMode('url');
    setUploadProgress(null);
    setEditorOpen(true);
  };

  const handleFileUpload = async (file: File) => {
    const check = validateUploadFile(file, mode);
    if (!check.valid) {
      onNotify('error', check.error || 'Unsupported file.');
      return;
    }

    setUploadProgress(1);
    try {
      const url = await uploadMediaFile(
        file,
        mode === 'image' ? 'hostel-images' : 'hostel-videos',
        (percent) => setUploadProgress(percent)
      );
      setMediaUrl(url);
      if (mode === 'image') {
        setThumbnailUrl(url);
      }
      if (!title.trim()) {
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
        setTitle(cleanName.slice(0, 80));
      }
      onNotify('success', `${mode === 'image' ? 'Photo' : 'Video'} uploaded! Click Save to publish.`);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error
          ? `Upload failed: ${err.message}. You can also paste a direct HTTPS link.`
          : 'Upload failed. You can also paste a direct HTTPS link.'
      );
    } finally {
      setUploadProgress(null);
    }
  };

  const handleMultiDrop = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (files.length === 1) {
      await handleFileUpload(files[0]);
      return;
    }
    // Quick bulk upload directly into the gallery!
    setSaving(true);
    let uploaded = 0;
    try {
      for (const file of Array.from(files).slice(0, 10)) {
        const check = validateUploadFile(file, mode);
        if (!check.valid) continue;
        setUploadProgress(5);
        const url = await uploadMediaFile(
          file,
          mode === 'image' ? 'hostel-images' : 'hostel-videos',
          (p) => setUploadProgress(p)
        );
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 80);
        await saveGalleryItem({
          title: cleanTitle || (mode === 'image' ? 'Hostel Photo' : 'Hostel Video'),
          description: '',
          mediaType: mode as MediaType,
          mediaUrl: url,
          thumbnailUrl: mode === 'image' ? url : '',
          category,
          size: 'standard',
          isPublished: true,
          displayOrder: items.length + uploaded + 1,
        });
        uploaded += 1;
      }
      await onRefresh();
      onNotify('success', `Uploaded and published ${uploaded} ${mode === 'image' ? 'photos' : 'videos'}.`);
      setEditorOpen(false);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error
          ? `Bulk upload interrupted: ${err.message}`
          : 'Bulk upload interrupted. Please try uploading items individually.'
      );
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      onNotify('error', 'Please enter a title.');
      return;
    }
    if (!mediaUrl.trim() || !isSafeMediaUrl(mediaUrl)) {
      onNotify('error', `Please upload a ${mode} or enter a valid http(s) URL.`);
      return;
    }

    let resolvedThumb = thumbnailUrl.trim();
    if (mode === 'video' && !resolvedThumb) {
      const info = getVideoEmbedInfo(mediaUrl);
      if (info.thumbnailUrl) resolvedThumb = info.thumbnailUrl;
    } else if (mode === 'image' && !resolvedThumb) {
      resolvedThumb = mediaUrl.trim();
    }

    setSaving(true);
    try {
      await saveGalleryItem(
        {
          title,
          description,
          mediaType: mode,
          mediaUrl,
          thumbnailUrl: resolvedThumb,
          category,
          size,
          isPublished,
          displayOrder: editingItem ? editingItem.displayOrder : items.length + 1,
        },
        editingItem?.id
      );
      await onRefresh();
      setEditorOpen(false);
      onNotify('success', `${mode === 'image' ? 'Photo' : 'Video'} saved successfully.`);
    } catch {
      onNotify('error', 'Failed to save media item.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item: GalleryItemRecord) => {
    try {
      await saveGalleryItem({ ...item, isPublished: !item.isPublished }, item.id);
      await onRefresh();
      onNotify('success', item.isPublished ? 'Hidden from public website.' : 'Published to live gallery.');
    } catch {
      onNotify('error', 'Could not update visibility.');
    }
  };

  const handleReorder = async (item: GalleryItemRecord, delta: number) => {
    const idx = filtered.findIndex((i) => i.id === item.id);
    const swapItem = filtered[idx + delta];
    if (!swapItem) return;
    try {
      await Promise.all([
        saveGalleryItem({ ...item, displayOrder: swapItem.displayOrder }, item.id),
        saveGalleryItem({ ...swapItem, displayOrder: item.displayOrder }, swapItem.id),
      ]);
      await onRefresh();
    } catch {
      onNotify('error', 'Could not reorder items.');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deleteGalleryItem(confirmDelete.id);
      if (confirmDelete.mediaUrl.startsWith('/api/media/')) {
        await deleteUploadedMediaFile(confirmDelete.mediaUrl);
      }
      if (
        confirmDelete.thumbnailUrl &&
        confirmDelete.thumbnailUrl !== confirmDelete.mediaUrl &&
        confirmDelete.thumbnailUrl.startsWith('/api/media/')
      ) {
        await deleteUploadedMediaFile(confirmDelete.thumbnailUrl);
      }
      await onRefresh();
      setConfirmDelete(null);
      onNotify('success', 'Media item removed.');
    } catch {
      onNotify('error', 'Could not delete item.');
    }
  };

  const previewVideoInfo = mode === 'video' && mediaUrl ? getVideoEmbedInfo(mediaUrl) : null;

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white">
            {mode === 'image' ? 'Photo Gallery Manager' : 'Video Library Manager'}
          </h2>
          <p className="text-sm text-[#C9BEB3]">
            {mode === 'image'
              ? 'Upload, organize, hide, or remove hostel photos anytime.'
              : 'Add YouTube links or upload MP4/WebM hostel tour videos anytime.'}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold glow-orange-btn cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add {mode === 'image' ? 'Photo' : 'Video'}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#C9BEB3] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${mode === 'image' ? 'photos' : 'videos'}...`}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#231815] border border-white/10 text-sm text-white placeholder-[#C9BEB3]/70 focus:outline-none focus:border-[#B8512A]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by gallery category"
          className="px-4 py-2.5 rounded-xl bg-[#231815] border border-white/10 text-sm text-white focus:outline-none focus:border-[#B8512A]"
        >
          {GALLERY_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Media Grid */}
      {filtered.length === 0 ? (
        <div className="bg-[#231815] border border-dashed border-white/15 rounded-2xl p-12 text-center">
          {mode === 'image' ? (
            <ImageIcon className="w-10 h-10 text-[#D8B98B]/60 mx-auto mb-3" aria-hidden="true" />
          ) : (
            <Film className="w-10 h-10 text-[#D8B98B]/60 mx-auto mb-3" aria-hidden="true" />
          )}
          <p className="text-base font-medium text-white mb-1">
            No {mode === 'image' ? 'photos' : 'videos'} yet
          </p>
          <p className="text-sm text-[#C9BEB3] mb-5">
            Click the button below to add your first {mode === 'image' ? 'hostel photo' : 'tour video'}.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B8512A] text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add First {mode === 'image' ? 'Photo' : 'Video'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item, idx) => {
            const vidInfo = mode === 'video' ? getVideoEmbedInfo(item.mediaUrl) : null;
            const thumb =
              item.thumbnailUrl || (mode === 'video' ? vidInfo?.thumbnailUrl : item.mediaUrl) || '';
            return (
              <div
                key={item.id}
                className="bg-[#231815] border border-white/10 rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-[#140E0C]">
                  <SafeImage src={thumb} alt={item.title} className="w-full h-full object-cover" />
                  {mode === 'video' && (
                    <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="w-11 h-11 rounded-full bg-[#B8512A]/90 text-white flex items-center justify-center shadow-lg">
                        <Play className="w-5 h-5 ml-0.5 fill-white" aria-hidden="true" />
                      </span>
                    </span>
                  )}
                  <span
                    className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                      item.isPublished
                        ? 'bg-emerald-500/85 text-white'
                        : 'bg-[#140E0C]/85 text-[#C9BEB3] border border-white/15'
                    }`}
                  >
                    {item.isPublished ? 'Published' : 'Hidden'}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col">
                  <span className="text-[11px] font-medium text-[#D8B98B]">{item.category}</span>
                  <h3 className="text-sm font-semibold text-white mt-0.5 truncate">{item.title}</h3>
                  {item.description && (
                    <p className="text-xs text-[#C9BEB3] mt-1 line-clamp-2">{item.description}</p>
                  )}

                  <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-white/8">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleReorder(item, -1)}
                        aria-label={`Move ${item.title} up`}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-white cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === filtered.length - 1}
                        onClick={() => handleReorder(item, 1)}
                        aria-label={`Move ${item.title} down`}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-white cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(item)}
                        aria-label={item.isPublished ? `Hide ${item.title}` : `Publish ${item.title}`}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#D8B98B] cursor-pointer"
                      >
                        {item.isPublished ? (
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        aria-label={`Edit ${item.title}`}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(item)}
                        aria-label={`Delete ${item.title}`}
                        className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditorOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-[#231815] border border-white/15 rounded-3xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-white">
                {editingItem ? 'Edit' : 'Add'} {mode === 'image' ? 'Photo' : 'Video'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Source Selector Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#140E0C] border border-white/10">
              <button
                type="button"
                onClick={() => setInputMode('upload')}
                className={`inline-flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  inputMode === 'upload' ? 'bg-[#B8512A] text-white' : 'text-[#C9BEB3] hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Upload File
              </button>
              <button
                type="button"
                onClick={() => setInputMode('url')}
                className={`inline-flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  inputMode === 'url' ? 'bg-[#B8512A] text-white' : 'text-[#C9BEB3] hover:text-white'
                }`}
              >
                <LinkIcon className="w-3.5 h-3.5" aria-hidden="true" />
                {mode === 'video' ? 'YouTube / Video URL' : 'Paste Image URL'}
              </button>
            </div>

            {inputMode === 'upload' ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleMultiDrop(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors ${
                  dragActive
                    ? 'border-[#B8512A] bg-[#B8512A]/10'
                    : 'border-white/15 bg-[#140E0C]/70 hover:border-[#D8B98B]/50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple={mode === 'image' && !editingItem}
                  accept={mode === 'image' ? 'image/*' : 'video/mp4,video/webm,video/quicktime,video/ogg'}
                  className="hidden"
                  onChange={(e) => {
                    const files = e.target.files;
                    handleMultiDrop(files);
                    e.target.value = '';
                  }}
                />
                <Upload className="w-8 h-8 text-[#D8B98B] mx-auto mb-2" aria-hidden="true" />
                <p className="text-sm font-medium text-white">
                  Click or drag &amp; drop {mode === 'image' ? 'photo(s) here' : 'a video here'}
                </p>
                <p className="text-xs text-[#C9BEB3] mt-1">
                  {mode === 'image' ? 'JPG, PNG, WebP (max 10 MB each)' : 'MP4, WebM, MOV (max 80 MB)'}
                </p>
                {uploadProgress !== null && (
                  <div className="mt-4">
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#B8512A] transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#D8B98B] mt-1 tabular-nums">
                      Uploading... {uploadProgress}%
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">
                  {mode === 'video' ? 'YouTube, Vimeo, or MP4 URL *' : 'Direct Image URL (HTTPS) *'}
                </label>
                <input
                  type="url"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder={
                    mode === 'video'
                      ? 'https://www.youtube.com/watch?v=...'
                      : 'https://example.com/hostel-room.jpg'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                />
              </div>
            )}

            {/* Live Preview */}
            {mediaUrl && isSafeMediaUrl(mediaUrl) && (
              <div className="rounded-xl overflow-hidden border border-white/10 bg-[#140E0C]">
                {mode === 'image' ? (
                  <SafeImage src={mediaUrl} alt="Preview" className="w-full max-h-48 object-cover" />
                ) : previewVideoInfo?.kind === 'youtube' || previewVideoInfo?.kind === 'vimeo' ? (
                  <div className="aspect-video">
                    <iframe
                      title="Video preview"
                      src={previewVideoInfo.embedUrl.replace('&autoplay=1', '').replace('?autoplay=1', '')}
                      className="w-full h-full"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <video src={mediaUrl} controls className="w-full max-h-48 bg-black" />
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Spacious Double Room"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as GalleryCategory)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                >
                  {GALLERY_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {mode === 'video' && (
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">
                  Custom Thumbnail URL (optional — YouTube auto-detects)
                </label>
                <input
                  type="url"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Description (optional)</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short caption shown in the gallery viewer"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A] resize-none"
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="accent-[#B8512A] w-4 h-4"
                />
                Publish immediately on website
              </label>

              {mode === 'image' && (
                <select
                  value={size}
                  onChange={(e) => setSize(e.target.value as GallerySize)}
                  aria-label="Card display height"
                  className="px-3 py-1.5 rounded-lg bg-[#140E0C] border border-white/12 text-xs text-white"
                >
                  <option value="standard">Standard Height</option>
                  <option value="tall">Tall Featured Card</option>
                </select>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-5 py-2.5 rounded-full border border-white/15 text-sm text-white hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving || uploadProgress !== null}
                onClick={handleSave}
                className="px-6 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Item'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete */}
      {confirmDelete && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm bg-[#231815] border border-white/15 rounded-2xl p-6 text-center">
            <Trash2 className="w-9 h-9 text-rose-400 mx-auto mb-3" aria-hidden="true" />
            <h3 className="font-serif text-lg font-bold text-white mb-2">Remove this {mode}?</h3>
            <p className="text-sm text-[#C9BEB3] mb-6">
              &ldquo;{confirmDelete.title}&rdquo; will be removed from the gallery.
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-5 py-2 rounded-full border border-white/15 text-sm text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
