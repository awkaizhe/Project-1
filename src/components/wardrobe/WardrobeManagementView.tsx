import React, { useEffect, useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Filter,
  MoreVertical,
  Eye,
  Edit2,
  Trash2,
  X,
  Sparkles,
  Tag,
  Calendar,
  Check,
  UploadCloud,
  Image as ImageIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ClothingCategory,
  ClothingColour,
  ClothingItem,
  Occasion,
  Season,
} from '../../types';
import { uploadImage } from '../../lib/api';

const CATEGORIES: ClothingCategory[] = [
  'Tops',
  'Bottoms',
  'Outerwear',
  'Dresses',
  'Shoes',
  'Accessories',
];

const COLOURS: ClothingColour[] = [
  'Black',
  'White',
  'Navy',
  'Beige',
  'Olive',
  'Brown',
  'Grey',
  'Cream',
  'Burgundy',
  'Denim',
];

const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter', 'All-Season'];

const OCCASIONS: Occasion[] = ['Casual', 'Formal', 'Business', 'Sport', 'Party', 'Travel'];

export const WardrobeManagementView: React.FC = () => {
  const {
    wardrobeItems,
    addClothingItem,
    updateClothingItem,
    deleteClothingItem,
    showConfirmDialog,
    showToast, refreshData } = useApp();
  useEffect(() => { void refreshData(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const { globalSearch: headerSearch } = useApp();
  useEffect(() => { setSearchQuery(headerSearch); }, [headerSearch]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedColour, setSelectedColour] = useState<string>('All');
  const [selectedSeason, setSelectedSeason] = useState<string>('All');
  const [selectedOccasion, setSelectedOccasion] = useState<string>('All');

  // Active Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [viewingItem, setViewingItem] = useState<ClothingItem | null>(null);
  const [editingItem, setEditingItem] = useState<ClothingItem | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Add Item Form State
  const [formData, setFormData] = useState({
    name: '',
    category: 'Tops' as ClothingCategory,
    colour: 'White' as ClothingColour,
    season: 'All-Season' as Season,
    occasion: 'Casual' as Occasion,
    imageUrl: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80',
    brand: '',
    size: 'M',
    material: '',
    notes: '',
  });

  // Edit Form State
  const [editFormData, setEditFormData] = useState<Partial<ClothingItem>>({});

  // Filter logic
  const filteredItems = useMemo(() => {
    return (wardrobeItems || []).filter((item) => {
      if (!item) return false;
      const matchSearch =
        searchQuery.trim() === '' ||
        (item.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.brand || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.colour || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchCol = selectedColour === 'All' || item.colour === selectedColour;
      const matchSea = selectedSeason === 'All' || item.season === selectedSeason || item.season === 'All-Season';
      const matchOcc = selectedOccasion === 'All' || item.occasion === selectedOccasion;

      return matchSearch && matchCat && matchCol && matchSea && matchOcc;
    });
  }, [wardrobeItems, searchQuery, selectedCategory, selectedColour, selectedSeason, selectedOccasion]);

  const handleOpenAddModal = () => {
    setFormData({
      name: '',
      category: 'Tops',
      colour: 'White',
      season: 'All-Season',
      occasion: 'Casual',
      imageUrl: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80',
      brand: '',
      size: 'M',
      material: '',
      notes: '',
    });
    setIsAddModalOpen(true);
  };

  const handleCreateItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    addClothingItem({
      name: formData.name.trim(),
      category: formData.category,
      colour: formData.colour,
      season: formData.season,
      occasion: formData.occasion,
      imageUrl: formData.imageUrl.trim() || 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80',
      brand: formData.brand.trim(),
      size: formData.size.trim(),
      material: formData.material.trim(),
      notes: formData.notes.trim(),
    });

    setIsAddModalOpen(false);
  };

  const handleOpenEdit = (item: ClothingItem) => {
    setEditingItem(item);
    setEditFormData({ ...item });
    setActiveMenuId(null);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    updateClothingItem(editingItem.id, editFormData);
    setEditingItem(null);
  };

  const handleDeletePrompt = (item: ClothingItem) => {
    setActiveMenuId(null);
    showConfirmDialog({
      title: 'Delete Clothing Item',
      message: `Are you sure you want to remove "${item.name}" from your wardrobe? This cannot be undone.`,
      confirmText: 'Delete Item',
      isDestructive: true,
      onConfirm: () => {
        deleteClothingItem(item.id);
      },
    });
  };

  const sampleImagePresets = [
    { label: 'Poplin White Shirt', url: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80' },
    { label: 'Wide-Leg Trousers', url: 'https://images.unsplash.com/photo-1509551388413-e18d0ac5d495?auto=format&fit=crop&w=800&q=80' },
    { label: 'Cashmere Knit', url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80' },
    { label: 'Wool Blazer', url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80' },
    { label: 'Penny Loafers', url: 'https://images.unsplash.com/photo-1582588678413-dbf45f4823e9?auto=format&fit=crop&w=800&q=80' },
    { label: 'Silk Slip Dress', url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 font-serif">
            Digital Wardrobe
          </h2>
          <p className="text-xs text-stone-600 mt-0.5">
            {(wardrobeItems || []).length} items catalogued in your personal collection
          </p>
        </div>

        <button
          id="add-clothing-btn"
          onClick={handleOpenAddModal}
          className="flex items-center gap-2 px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl transition-all shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Clothing</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-sm space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="wardrobe-search-input"
              type="text"
              placeholder="Search by name, brand..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            />
          </div>

          {/* Category Filter */}
          <div>
            <select
              id="wardrobe-category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Colour Filter */}
          <div>
            <select
              id="wardrobe-colour-filter"
              value={selectedColour}
              onChange={(e) => setSelectedColour(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            >
              <option value="All">All Colours</option>
              {COLOURS.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>

          {/* Season Filter */}
          <div>
            <select
              id="wardrobe-season-filter"
              value={selectedSeason}
              onChange={(e) => setSelectedSeason(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            >
              <option value="All">All Seasons</option>
              {SEASONS.map((sea) => (
                <option key={sea} value={sea}>
                  {sea}
                </option>
              ))}
            </select>
          </div>

          {/* Occasion Filter */}
          <div>
            <select
              id="wardrobe-occasion-filter"
              value={selectedOccasion}
              onChange={(e) => setSelectedOccasion(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            >
              <option value="All">All Occasions</option>
              {OCCASIONS.map((occ) => (
                <option key={occ} value={occ}>
                  {occ}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Filters Clear Button if filtered */}
        {(searchQuery || selectedCategory !== 'All' || selectedColour !== 'All' || selectedSeason !== 'All' || selectedOccasion !== 'All') && (
          <div className="flex items-center justify-between text-xs pt-1">
            <span className="text-stone-600 font-medium">
              Showing {(filteredItems || []).length} matching clothing items
            </span>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setSelectedColour('All');
                setSelectedSeason('All');
                setSelectedOccasion('All');
              }}
              className="text-emerald-700 hover:text-emerald-800 font-semibold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Clothing Items Visual Grid */}
      {(filteredItems || []).length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-stone-200">
          <div className="w-12 h-12 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-3">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-stone-900 font-serif">
            No clothing items found
          </h3>
          <p className="text-xs text-stone-600 mt-1 max-w-sm mx-auto">
            Try adjusting your search criteria or add new garments to your digital closet.
          </p>
          <button
            onClick={handleOpenAddModal}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Item
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {(filteredItems || []).map((item) => (
            <div
              key={item.id}
              className="group bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col relative"
            >
              {/* Image Canvas */}
              <div className="relative aspect-[3/4] bg-stone-100 overflow-hidden cursor-pointer" onClick={() => setViewingItem(item)}>
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />

                {/* Badges */}
                <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-white/95 text-stone-800 shadow-xs backdrop-blur-xs">
                    {item.category}
                  </span>
                </div>

                {/* 3-Dot Menu Button */}
                <div className="absolute top-2.5 right-2.5">
                  <button
                    id={`wardrobe-menu-btn-${item.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveMenuId(activeMenuId === item.id ? null : item.id);
                    }}
                    className="p-1.5 rounded-lg bg-white/90 text-stone-700 hover:text-stone-900 hover:bg-white shadow-xs backdrop-blur-xs transition-colors cursor-pointer"
                    title="Options"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {/* Dropdown Menu */}
                  {activeMenuId === item.id && (
                    <div className="absolute right-0 mt-1 w-32 bg-white rounded-xl shadow-lg border border-stone-200 py-1 z-20 text-xs">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setViewingItem(item);
                          setActiveMenuId(null);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-stone-50 flex items-center gap-2 text-stone-700 font-medium cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEdit(item);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-stone-50 flex items-center gap-2 text-stone-700 font-medium cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeletePrompt(item);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-rose-50 flex items-center gap-2 text-rose-600 font-medium cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Card Meta Content */}
              <div className="p-3.5 flex-1 flex flex-col justify-between">
                <div>
                  <h3
                    onClick={() => setViewingItem(item)}
                    className="font-medium text-stone-900 text-xs line-clamp-1 hover:text-emerald-700 cursor-pointer"
                    title={item.name}
                  >
                    {item.name}
                  </h3>
                  <p className="text-[11px] text-stone-600 mt-0.5">
                    {item.brand || 'Personal Wardrobe'}
                  </p>
                </div>

                <div className="flex items-center justify-between mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-600">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full border border-stone-300 inline-block bg-stone-300" style={{
                      backgroundColor:
                        item.colour.toLowerCase() === 'white' ? '#FFFFFF' :
                        item.colour.toLowerCase() === 'black' ? '#1A1A1A' :
                        item.colour.toLowerCase() === 'navy' ? '#1B2A4A' :
                        item.colour.toLowerCase() === 'olive' ? '#556B2F' :
                        item.colour.toLowerCase() === 'beige' ? '#D2B48C' :
                        item.colour.toLowerCase() === 'burgundy' ? '#800020' :
                        item.colour.toLowerCase() === 'grey' ? '#808080' :
                        item.colour.toLowerCase() === 'denim' ? '#4682B4' : '#E5E7EB'
                    }} />
                    <span>{item.colour}</span>
                  </div>
                  <span>{item.occasion}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ----------------- IN-PAGE MODALS ----------------- */}

      {/* 1. ADD CLOTHING MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-stone-200 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 relative">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 p-1.5 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-stone-900 font-serif mb-1">
              Add New Clothing Item
            </h3>
            <p className="text-xs text-stone-600 mb-5">
              Catalogue a new piece into your digital capsule closet.
            </p>

            <form onSubmit={handleCreateItem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Item Name *
                </label>
                <input
                  id="add-item-name-input"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Oversized Poplin Shirt"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Category *
                  </label>
                  <select
                    id="add-item-category-select"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as ClothingCategory })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Colour *
                  </label>
                  <select
                    id="add-item-colour-select"
                    value={formData.colour}
                    onChange={(e) => setFormData({ ...formData, colour: e.target.value as ClothingColour })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                  >
                    {COLOURS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Season *
                  </label>
                  <select
                    id="add-item-season-select"
                    value={formData.season}
                    onChange={(e) => setFormData({ ...formData, season: e.target.value as Season })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                  >
                    {SEASONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Occasion *
                  </label>
                  <select
                    id="add-item-occasion-select"
                    value={formData.occasion}
                    onChange={(e) => setFormData({ ...formData, occasion: e.target.value as Occasion })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                  >
                    {OCCASIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Brand (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="e.g. Totême, COS"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Size
                  </label>
                  <input
                    type="text"
                    value={formData.size}
                    onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                    placeholder="e.g. M, 38 EU"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                  />
                </div>
              </div>

              {/* Photo upload */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Clothing Photo
                </label>
                <input
                  id="add-item-image-file-input"
                  type="file"
                  accept="image/*"
                  onChange={(e) => { const file = e.target.files?.[0]; if (file) uploadImage(file).then((imageUrl) => setFormData({ ...formData, imageUrl })).catch((error: Error) => showToast(error.message, 'error')); }}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                />
                <p className="text-[11px] text-stone-600 mt-1">Upload JPG, PNG, or WEBP from your device.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Styling Notes & Fabric Composition
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="100% organic cotton, dry clean only, pairs well with loafers..."
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                />
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  id="submit-add-clothing-btn"
                  type="submit"
                  className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl shadow-xs"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. VIEW CLOTHING MODAL */}
      {viewingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-stone-200 max-w-md w-full overflow-hidden relative">
            <button
              onClick={() => setViewingItem(null)}
              className="absolute top-3.5 right-3.5 z-10 bg-white/90 p-1.5 rounded-full text-stone-600 hover:text-stone-900 shadow-xs"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="aspect-[4/3] bg-stone-100 overflow-hidden relative">
              <img
                src={viewingItem.imageUrl}
                alt={viewingItem.name}
                className="w-full h-full object-cover object-center"
              />
              <span className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-white/95 text-stone-900 shadow-xs">
                {viewingItem.category}
              </span>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <h3 className="text-xl font-bold text-stone-900 font-serif">
                  {viewingItem.name}
                </h3>
                <p className="text-xs text-stone-600">
                  {viewingItem.brand || 'Personal Collection'} • Added {viewingItem.addedAt}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-100">
                  <div className="text-[10px] text-stone-600 uppercase font-semibold">Colour</div>
                  <div className="text-xs font-bold text-stone-900 mt-0.5">{viewingItem.colour}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-100">
                  <div className="text-[10px] text-stone-600 uppercase font-semibold">Season</div>
                  <div className="text-xs font-bold text-stone-900 mt-0.5">{viewingItem.season}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-100">
                  <div className="text-[10px] text-stone-600 uppercase font-semibold">Occasion</div>
                  <div className="text-xs font-bold text-stone-900 mt-0.5">{viewingItem.occasion}</div>
                </div>
              </div>

              {viewingItem.material && (
                <div className="text-xs text-stone-700 bg-stone-50 p-3 rounded-xl border border-stone-100">
                  <span className="font-semibold">Material:</span> {viewingItem.material}
                </div>
              )}

              {viewingItem.notes && (
                <div className="text-xs text-stone-600 italic">
                  "{viewingItem.notes}"
                </div>
              )}

              <div className="pt-2 flex items-center justify-between">
                <button
                  onClick={() => {
                    handleOpenEdit(viewingItem);
                    setViewingItem(null);
                  }}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  Edit Details
                </button>
                <button
                  onClick={() => setViewingItem(null)}
                  className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. EDIT CLOTHING MODAL */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-stone-200 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 relative">
            <button
              onClick={() => setEditingItem(null)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 p-1.5 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-stone-900 font-serif mb-1">
              Edit Clothing Item
            </h3>
            <p className="text-xs text-stone-600 mb-5">
              Update details for "{editingItem.name}".
            </p>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Item Name
                </label>
                <input
                  type="text"
                  required
                  value={editFormData.name || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Category
                  </label>
                  <select
                    value={editFormData.category || 'Tops'}
                    onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value as ClothingCategory })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Colour
                  </label>
                  <select
                    value={editFormData.colour || 'White'}
                    onChange={(e) => setEditFormData({ ...editFormData, colour: e.target.value as ClothingColour })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white"
                  >
                    {COLOURS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Season
                  </label>
                  <select
                    value={editFormData.season || 'All-Season'}
                    onChange={(e) => setEditFormData({ ...editFormData, season: e.target.value as Season })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white"
                  >
                    {SEASONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Occasion
                  </label>
                  <select
                    value={editFormData.occasion || 'Casual'}
                    onChange={(e) => setEditFormData({ ...editFormData, occasion: e.target.value as Occasion })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white"
                  >
                    {OCCASIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Image URL
                </label>
                <input
                  type="text"
                  value={editFormData.imageUrl || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, imageUrl: e.target.value })}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={editFormData.notes || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs text-stone-900 focus:bg-white"
                />
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl"
                >
                  Update Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
