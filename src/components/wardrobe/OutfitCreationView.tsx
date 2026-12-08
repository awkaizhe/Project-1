import React, { useEffect, useState } from 'react';
import {
  Layers,
  Sparkles,
  Plus,
  Trash2,
  Save,
  Check,
  Calendar,
  Tag,
  ArrowRight,
  HelpCircle,
  Eye,
  Filter,
  Pencil,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ClothingCategory, ClothingItem, Occasion, Season } from '../../types';

export const OutfitCreationView: React.FC = () => {
  const {
    wardrobeItems,
    outfits,
    addOutfit,
    deleteOutfit,
    updateOutfit,
    assignOutfitToDate,
    showToast,
    showConfirmDialog,
    setActiveView, refreshData } = useApp();
  useEffect(() => { void refreshData(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [outfitName, setOutfitName] = useState('');
  const [occasion, setOccasion] = useState<Occasion>('Casual');
  const [season, setSeason] = useState<Season>('All-Season');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(['Tailored', 'Everyday']);

  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [editingId, setEditingId] = useState<string | null>(null);

  const startEdit = (outfit: { id: string; name: string; itemIds: string[]; occasion: Occasion; season: Season; tags?: string[] }) => {
    setEditingId(outfit.id);
    setSelectedItemIds(outfit.itemIds);
    setOutfitName(outfit.name);
    setOccasion(outfit.occasion);
    setSeason(outfit.season);
    setTags(outfit.tags || []);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setSelectedItemIds([]);
    setOutfitName('');
  };

  const selectedItems = (wardrobeItems || []).filter((item) => (selectedItemIds || []).includes(item.id));

  const toggleItemSelection = (id: string) => {
    if ((selectedItemIds || []).includes(id)) {
      setSelectedItemIds((selectedItemIds || []).filter((itemId) => itemId !== id));
    } else {
      if ((selectedItemIds || []).length >= 6) {
        showToast('Maximum 6 pieces per outfit combination', 'info');
        return;
      }
      setSelectedItemIds([...(selectedItemIds || []), id]);
    }
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSaveOutfit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((selectedItemIds || []).length < 2) {
      showToast('Please select at least 2 clothing items to form an outfit', 'error');
      return;
    }
    if (!outfitName.trim()) {
      showToast('Please enter a name for your outfit look', 'error');
      return;
    }

    if (editingId) {
      updateOutfit(editingId, { name: outfitName.trim(), itemIds: selectedItemIds, occasion, season, tags, previewImage: selectedItems[0]?.imageUrl });
      cancelEdit();
      return;
    }

    addOutfit({
      name: outfitName.trim(),
      itemIds: selectedItemIds,
      occasion,
      season,
      tags,
      previewImage: selectedItems[0]?.imageUrl,
    });

    // Reset
    setSelectedItemIds([]);
    setOutfitName('');
  };

  const handleDeleteOutfit = (outfitId: string, name: string) => {
    showConfirmDialog({
      title: 'Delete Styled Outfit',
      message: `Are you sure you want to remove "${name}" from your saved outfits?`,
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: () => {
        deleteOutfit(outfitId);
      },
    });
  };

  const filteredWardrobe = (wardrobeItems || []).filter((item) => {
    if (!item) return false;
    if (categoryFilter === 'All') return true;
    return item.category === categoryFilter;
  });

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 font-serif">
            Outfit Studio Workspace
          </h2>
          <p className="text-xs text-stone-600 mt-0.5">
            Select items from your wardrobe to style, layer and save custom coordinates.
          </p>
        </div>

        <button
          onClick={() => setActiveView('ai-outfit-recommendation')}
          className="flex items-center gap-2 px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl transition-all cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-emerald-600" />
          <span>Ask AI to Recommend Outfit</span>
        </button>
      </div>

      {/* Main Studio Canvas Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Center: Interactive Visual Outfit Canvas */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-stone-800" />
                <span className="font-semibold text-stone-900 text-sm font-serif">
                  Outfit Combination Canvas
                </span>
              </div>
              <span className="text-xs text-stone-600 font-medium">
                {(selectedItemIds || []).length} piece{(selectedItemIds || []).length === 1 ? '' : 's'} selected
              </span>
            </div>

            {/* Visual Canvas Display Area */}
            <div className="py-6 min-h-[340px] flex items-center justify-center">
              {(selectedItems || []).length === 0 ? (
                <div className="text-center p-8 border-2 border-dashed border-stone-200 rounded-2xl w-full">
                  <Layers className="w-10 h-10 text-stone-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-stone-800 font-serif">
                    Your canvas is empty
                  </p>
                  <p className="text-xs text-stone-600 mt-1 max-w-xs mx-auto">
                    Click items in the wardrobe drawer below to assemble an outfit look.
                  </p>
                </div>
              ) : (
                <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {(selectedItems || []).map((item) => (
                    <div
                      key={item.id}
                      className="group relative bg-stone-50 rounded-xl border border-stone-200 overflow-hidden shadow-xs hover:border-stone-400 transition-all"
                    >
                      <div className="aspect-[3/4] relative">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover object-center"
                        />
                        <button
                          id={`remove-canvas-item-${item.id}`}
                          onClick={() => toggleItemSelection(item.id)}
                          className="absolute top-2 right-2 p-1.5 rounded-full bg-stone-900/80 hover:bg-stone-900 text-white shadow-md transition-all cursor-pointer"
                          title="Remove from Canvas"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-white/95 text-stone-800 shadow-xs">
                          {item.category}
                        </span>
                      </div>
                      <div className="p-2 text-center bg-white">
                        <div className="text-xs font-medium text-stone-900 truncate">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-stone-600">{item.colour}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Canvas Actions */}
            {(selectedItems || []).length > 0 && (
              <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedItemIds([])}
                  className="text-xs text-stone-600 hover:text-rose-600 cursor-pointer font-medium"
                >
                  Clear Canvas
                </button>
                {(selectedItemIds || []).length >= 2 ? (
                  <span className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Ready to save
                  </span>
                ) : (
                  <span className="text-xs text-amber-700 font-medium">
                    Select {2 - (selectedItemIds || []).length} more piece{2 - (selectedItemIds || []).length === 1 ? '' : 's'} to save
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Wardrobe Items Picker Drawer */}
          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-stone-900 font-serif">
                Select from Wardrobe Items
              </h3>

              {/* Category pills */}
              <div className="flex flex-wrap gap-1">
                {['All', 'Tops', 'Bottoms', 'Outerwear', 'Dresses', 'Shoes', 'Accessories'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-stone-900 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Compact Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-[360px] overflow-y-auto pr-1">
              {filteredWardrobe.map((item) => {
                const isSelected = selectedItemIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    id={`picker-item-${item.id}`}
                    onClick={() => toggleItemSelection(item.id)}
                    className={`relative rounded-xl border overflow-hidden cursor-pointer transition-all group ${
                      isSelected
                        ? 'border-stone-900 ring-2 ring-stone-900'
                        : 'border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    <div className="aspect-[3/4] bg-stone-100 relative">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      {isSelected && (
                        <div className="absolute inset-0 bg-stone-900/30 flex items-center justify-center backdrop-blur-2xs">
                          <div className="w-6 h-6 rounded-full bg-stone-900 text-white flex items-center justify-center shadow-md">
                            <Check className="w-4 h-4" />
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="p-1.5 bg-white text-[11px]">
                      <div className="font-medium text-stone-900 truncate">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-stone-600 truncate">{item.category}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Sidebar: Outfit Metadata & Save Form */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleSaveOutfit} className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-5">
            <h3 className="text-base font-bold text-stone-900 font-serif">
              {editingId ? 'Edit Outfit Details' : 'Save Outfit Details'}
            </h3>
            {(selectedItemIds || []).length < 2 && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                Select at least 2 wardrobe items before saving an outfit. You currently selected {(selectedItemIds || []).length}.
              </p>
            )}

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Outfit Name *
              </label>
              <input
                id="outfit-name-input"
                type="text"
                required
                value={outfitName}
                onChange={(e) => setOutfitName(e.target.value)}
                placeholder="e.g. Minimalist Coffee Meeting Look"
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Occasion
                </label>
                <select
                  id="outfit-occasion-select"
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value as Occasion)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white"
                >
                  {['Casual', 'Formal', 'Business', 'Sport', 'Party', 'Travel'].map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Season
                </label>
                <select
                  id="outfit-season-select"
                  value={season}
                  onChange={(e) => setSeason(e.target.value as Season)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white"
                >
                  {['Spring', 'Summer', 'Autumn', 'Winter', 'All-Season'].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Style Tags
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {(tags || []).map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs bg-stone-100 text-stone-800"
                  >
                    <span>{t}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(t)}
                      className="text-stone-400 hover:text-rose-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="e.g. Monochrome, Date Night..."
                  className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 text-xs text-stone-900 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl"
                >
                  Add
                </button>
              </div>
            </div>

            <button
              id="save-outfit-btn"
              type="submit"
              className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{editingId ? 'Update Outfit Look' : 'Save Outfit Look'}</span>
            </button>
            {editingId && (
              <button id="cancel-edit-outfit-btn" type="button" onClick={cancelEdit} className="w-full mt-2 py-2.5 text-xs font-semibold text-stone-700 border border-stone-300 rounded-xl">Cancel editing</button>
            )}
          </form>

          {/* Saved Outfits List */}
          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-900 font-serif">
                Saved Outfit Looks ({(outfits || []).length})
              </h3>
              <button
                onClick={() => setActiveView('calendar-planning')}
                className="text-xs text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>Calendar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              {(outfits || []).map((outfit) => {
                const itemsInOutfit = (wardrobeItems || []).filter((i) =>
                  outfit.itemIds ? outfit.itemIds.includes(i.id) : false
                );
                return (
                  <div
                    key={outfit.id}
                    className="p-3.5 rounded-xl border border-stone-200 hover:border-stone-300 bg-stone-50/50 transition-all space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-stone-900">
                          {outfit.name}
                        </div>
                        <div className="text-[10px] text-stone-600">
                          {outfit.occasion} • {outfit.season} • {(itemsInOutfit || []).length} pieces
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          id={`edit-outfit-${outfit.id}`}
                          onClick={() => startEdit({ ...outfit, occasion: outfit.occasion as Occasion, season: outfit.season as Season })}
                          className="p-1 text-stone-400 hover:text-stone-900 rounded-lg hover:bg-stone-100 transition-colors"
                          title="Edit outfit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteOutfit(outfit.id, outfit.name)}
                          className="p-1 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                          title="Delete outfit"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Mini Item Thumbnails */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {(itemsInOutfit || []).map((item) => (
                        <img
                          key={item.id}
                          src={item.imageUrl}
                          alt={item.name}
                          title={item.name}
                          className="w-10 h-10 rounded-lg object-cover border border-stone-200 shrink-0"
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
