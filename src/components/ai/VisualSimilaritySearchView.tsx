import React, { useRef, useState } from 'react';
import {
  Search,
  UploadCloud,
  Image as ImageIcon,
  Sparkles,
  ArrowRight,
  ShoppingBag,
  Layers,
  CheckCircle2,
  Sliders,
  Eye,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductDetailsModal } from '../marketplace/ProductDetailsModal';
import { api, uploadImage } from '../../lib/api';

export const VisualSimilaritySearchView: React.FC = () => {
  const {
    wardrobeItems,
    marketplaceProducts,
    selectedProduct,
    setSelectedProduct,
    showToast,
  } = useApp();

  const [inputImageUrl, setInputImageUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [searchDomain, setSearchDomain] = useState<'both' | 'wardrobe' | 'marketplace'>('both');
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [matchScores, setMatchScores] = useState<Record<string, number>>({});
  const [skippedItems, setSkippedItems] = useState<{ name: string; reason: string }[]>([]);
  const [searchEngine, setSearchEngine] = useState<'not-run' | 'local fallback' | 'EfficientNet + FAISS'>('not-run');

  const handleImageUpload = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return showToast('Please select an image file.', 'error');
    uploadImage(file).then((url) => { setInputImageUrl(url); setMatchScores({}); setHasSearched(false); setSearchEngine('not-run'); }).catch((error: Error) => showToast(error.message, 'error'));
  };

  const handleRunSearch = async () => {
    if (!inputImageUrl.trim()) {
      showToast('Please upload an image to analyze', 'error');
      return;
    }

    setIsSearching(true);
    try {
      const result = await api<{ matches: { id: string; similarity: number }[]; engine: 'local fallback' | 'EfficientNet + FAISS'; skipped?: { name: string; reason: string }[] }>('/api/ai/visualSearch', { method: 'POST', body: JSON.stringify({ imageUrl: inputImageUrl, domain: searchDomain }) });
      setMatchScores(Object.fromEntries(result.matches.map((match) => [match.id, match.similarity])));
      setSearchEngine(result.engine);
      setSkippedItems(result.skipped || []);
      setHasSearched(true);
      showToast('Visual similarity analysis complete!', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Visual search could not be completed.', 'error');
    } finally {
      setIsSearching(false);
    }
  };

  // Ranked results come from the real similarity scores returned by the server.
  const describeScore = (score: number) => (score >= 85 ? 'Very close visual match' : score >= 70 ? 'Similar colour, shape and layout' : score >= 55 ? 'Some visual similarity' : 'Loosely related');
  const ranked = <T extends { id: string }>(list: T[], limit: number) =>
    (list || []).filter((entry) => matchScores[entry.id] !== undefined).sort((a, b) => matchScores[b.id] - matchScores[a.id]).slice(0, limit)
      .map((entry) => ({ ...entry, matchScore: Math.round(matchScores[entry.id]), reason: describeScore(matchScores[entry.id]) }));
  const wardrobeMatches = ranked(wardrobeItems, 4);
  const marketplaceMatches = ranked(marketplaceProducts, 6);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-bold text-stone-900 font-serif">
            Visual Similarity Search
          </h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            Vision AI
          </span>
        </div>
        <p className="text-xs text-stone-600 mt-0.5">
          Scan any clothing inspiration image to find matching pieces in your wardrobe or pre-loved circular marketplace.
        </p>
          {searchEngine !== 'not-run' && <p className="text-[11px] mt-1 text-stone-500">Search engine: {searchEngine}{searchEngine === 'local fallback' ? ' (start the Python service for EfficientNet + FAISS)' : ''}</p>}
      </div>

      {/* Top Input Section */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Query Image Preview */}
          <div className="md:col-span-4 aspect-[4/3] rounded-xl bg-stone-100 overflow-hidden relative border border-stone-200">
            {inputImageUrl ? <img src={inputImageUrl} alt="Search reference" className="w-full h-full object-cover object-center" /> : <div className="w-full h-full flex items-center justify-center text-xs text-stone-500">Upload a clothing photo</div>}
            <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-stone-900/90 text-white backdrop-blur-xs">
              Query Image
            </span>
          </div>

          {/* Form Controls */}
          <div className="md:col-span-8 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Clothing Image
              </label>
              <div className="flex gap-2">
                <input ref={fileInputRef} id="visual-search-file-input" type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e.target.files?.[0])} />
                <button type="button" onClick={() => fileInputRef.current?.click()} className="flex-1 bg-stone-50 border border-dashed border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-700 flex items-center gap-2"><UploadCloud className="w-4 h-4" />{inputImageUrl ? 'Change uploaded image' : 'Choose image from device'}</button>
                <button
                  id="run-visual-search-btn"
                  onClick={handleRunSearch}
                  disabled={isSearching}
                  className="px-5 py-2 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer shrink-0"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{isSearching ? 'Analyzing...' : 'Search Matches'}</span>
                </button>
              </div>
            </div>


            {/* Search Target Toggle */}
            <div className="flex items-center gap-2 pt-2 text-xs">
              <span className="text-stone-600 font-medium">Search Domain:</span>
              {(['both', 'wardrobe', 'marketplace'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setSearchDomain(d)}
                  className={`px-3 py-1 rounded-lg capitalize transition-colors cursor-pointer ${
                    searchDomain === d
                      ? 'bg-stone-200 font-bold text-stone-900'
                      : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  {d === 'both' ? 'Wardrobe + Marketplace' : d}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Results Section */}
      {!hasSearched && (
        <div className="bg-white rounded-2xl p-8 border border-dashed border-stone-300 text-center text-xs text-stone-600">
          Upload a clothing photo and press <b>Search Matches</b> to rank similar pieces from your wardrobe and the circular marketplace.
        </div>
      )}

      {hasSearched && (
        <div className="space-y-8">
          {skippedItems.length > 0 && <p className="text-[11px] text-amber-700">{skippedItems.length} item photo(s) could not be read ({skippedItems.slice(0, 3).map((i) => `${i.name}: ${i.reason}`).join('; ')}).</p>}
          {/* Section 1: In Your Wardrobe */}
          {(searchDomain === 'both' || searchDomain === 'wardrobe') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-stone-800" />
                  <h3 className="text-base font-bold text-stone-900 font-serif">
                    Matches in Your Digital Wardrobe
                  </h3>
                </div>
                <span className="text-xs text-stone-600">
                  {(wardrobeMatches || []).length} items found
                </span>
              </div>

              {wardrobeMatches.length === 0 && <p className="text-xs text-stone-600">No wardrobe items with a readable photo were found to compare.</p>}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(wardrobeMatches || []).map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl p-4 border border-stone-200 shadow-sm flex items-center gap-4 hover:border-stone-400 transition-all"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-20 h-24 rounded-xl object-cover border border-stone-200 shrink-0"
                    />
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {item.matchScore}% Visual Similarity
                        </span>
                      </div>
                      <h4 className="font-semibold text-xs text-stone-900 truncate">
                        {item.name}
                      </h4>
                      <p className="text-[11px] text-stone-600 line-clamp-1">
                        {item.reason}
                      </p>
                      <div className="text-[10px] text-stone-600">
                        Category: {item.category} • Colour: {item.colour}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 2: In Pre-Loved Marketplace */}
          {(searchDomain === 'both' || searchDomain === 'marketplace') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-emerald-700" />
                  <h3 className="text-base font-bold text-stone-900 font-serif">
                    Available in Circular Marketplace
                  </h3>
                </div>
                <span className="text-xs text-stone-600">
                  {(marketplaceMatches || []).length} matching pre-loved listings
                </span>
              </div>

              {marketplaceMatches.length === 0 && <p className="text-xs text-stone-600">No active marketplace listings with a photo were found to compare.</p>}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(marketplaceMatches || []).map((prod) => (
                  <div
                    key={prod.id}
                    onClick={() => setSelectedProduct(prod)}
                    className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden group hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
                  >
                    <div className="aspect-[4/3] bg-stone-100 relative overflow-hidden">
                      <img
                        src={prod.imageUrl}
                        alt={prod.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/95 text-stone-900 shadow-xs">
                        {prod.matchScore}% Match
                      </span>
                    </div>

                    <div className="p-4 space-y-2">
                      <div className="text-[11px] text-stone-600">
                        {prod.sellerName} • Size {prod.size}
                      </div>
                      <h4 className="font-semibold text-xs text-stone-900 line-clamp-1">
                        {prod.name}
                      </h4>
                      <p className="text-[11px] text-stone-600 line-clamp-1 italic">
                        "{prod.reason}"
                      </p>

                      <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                        <span className="font-bold text-sm text-stone-900 font-serif">
                          ${prod.price}
                        </span>
                        <span className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1">
                          <span>View Item</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {selectedProduct && (
        <ProductDetailsModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
};
