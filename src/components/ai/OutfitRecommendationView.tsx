import React, { useState } from 'react';
import {
  Sparkles,
  Sun,
  CloudRain,
  Briefcase,
  Compass,
  Check,
  Save,
  Layers,
  RefreshCw,
  Tag,
  Lightbulb,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Occasion, Season } from '../../types';

export const OutfitRecommendationView: React.FC = () => {
  const { wardrobeItems, addOutfit, showToast, setActiveView } = useApp();

  const [occasion, setOccasion] = useState<Occasion>('Casual');
  const [season, setSeason] = useState<Season>('All-Season');
  const [styleVibe, setStyleVibe] = useState('Minimalist & Clean');
  const [temperatureNote, setTemperatureNote] = useState('Mild (18°C / 64°F)');

  const [isLoading, setIsLoading] = useState(false);
  const [recommendationResult, setRecommendationResult] = useState<{
    outfitName: string;
    itemIds: string[];
    stylistAdvice: string;
    sustainabilityTip: string;
    reasons: string[];
    alternatives: number;
    fit: string;
    warnings: string[];
    nameHint: string;
    suggestedListings: { id: string; name: string; price: number; colour: string; size: string; condition: string; imageUrl: string }[];
  } | null>(null);
  const [variant, setVariant] = useState(0);

  const vibes = [
    'Minimalist & Clean',
    'Relaxed Tailoring',
    'Monochrome Chic',
    'Smart Casual Contemporary',
    'Nordic Capsule',
  ];

  const vibeHelp: Record<string, string> = {
    'Minimalist & Clean': 'Neutral colours, solid pieces, no more than two colours in the outfit.',
    'Relaxed Tailoring': 'Raises the dress level and prefers structured pieces (shirts, trousers, blazers, loafers) in a relaxed fit; sporty items are marked down.',
    'Monochrome Chic': 'Keeps the whole outfit in one colour family, for example all black or black, grey and white.',
    'Smart Casual Contemporary': 'Mixes one smarter piece with one casual piece for an elevated everyday look.',
    'Nordic Capsule': 'Soft, muted colours such as beige, cream, grey, navy, olive and white; bright colours and heavy black are marked down.',
  };

  const handleGenerateRecommendation = async (nextVariant = 0) => {
    setIsLoading(true);
    setVariant(nextVariant);
    try {
      const response = await fetch('/api/ai/outfit-recommendation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          occasion,
          season,
          styleVibe,
          variant: nextVariant,
        }),
      });

      if (!response.ok) {
        throw new Error('API request failed');
      }

      const data = await response.json();
      setRecommendationResult({
        outfitName: data.outfitName || `${styleVibe} ${occasion} Edit`,
        itemIds: Array.isArray(data.recommendedItemIds) ? data.recommendedItemIds : [],
        stylistAdvice: data.stylistAdvice || '',
        sustainabilityTip: data.sustainabilityTip || '',
        reasons: Array.isArray(data.reasons) ? data.reasons : [],
        alternatives: Number(data.alternatives || 0),
        fit: String(data.fit || 'good'),
        warnings: Array.isArray(data.warnings) ? data.warnings : [],
        nameHint: String(data.nameHint || ''),
        suggestedListings: Array.isArray(data.suggestedListings) ? data.suggestedListings : [],
      });
      showToast('Outfit built from your wardrobe.', 'success');
    } catch {
      showToast('Could not generate a recommendation. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveToWardrobeOutfits = () => {
    if (!recommendationResult) return;

    addOutfit({
      name: recommendationResult.outfitName,
      itemIds: recommendationResult.itemIds,
      occasion,
      season,
      tags: ['AI-Recommended', styleVibe.split(' ')[0]],
      previewImage: (wardrobeItems || []).find((i) => i.id === recommendationResult.itemIds[0])?.imageUrl,
    });

    showToast('Outfit saved to your saved coordinates!', 'success');
  };

  const recommendedItems = (wardrobeItems || []).filter((i) =>
    recommendationResult?.itemIds ? (recommendationResult.itemIds || []).includes(i.id) : false
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-bold text-stone-900 font-serif">
            AI Stylist & Outfit Recommendation
          </h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            Local AI styling
          </span>
        </div>
        <p className="text-xs text-stone-600 mt-0.5">
          Generate bespoke, occasion-ready outfit coordinates assembled directly from your personal wardrobe pieces.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Input Selection Parameters */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-5">
          <h3 className="text-sm font-bold text-stone-900 font-serif flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-700" />
            <span>Set Outfit Context</span>
          </h3>

          {/* Occasion */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Occasion
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Casual', 'Business', 'Formal', 'Sport', 'Party', 'Travel'] as Occasion[]).map(
                (occ) => (
                  <button
                    key={occ}
                    type="button"
                    onClick={() => setOccasion(occ)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      occasion === occ
                        ? 'bg-stone-900 text-white shadow-xs'
                        : 'bg-stone-50 border border-stone-200 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {occ}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Season & Weather */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Weather & Season
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Spring', 'Summer', 'Autumn', 'Winter', 'All-Season'] as Season[]).map((sea) => (
                <button
                  key={sea}
                  type="button"
                  onClick={() => setSeason(sea)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    season === sea
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'bg-stone-50 border border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {sea}
                </button>
              ))}
            </div>
          </div>

          {/* Style Aesthetic */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Aesthetic Direction
            </label>
            <select
              id="ai-style-vibe-select"
              value={styleVibe}
              onChange={(e) => setStyleVibe(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            >
              {vibes.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
            <p id="ai-vibe-caption" className="text-[11px] text-stone-500 mt-1.5 leading-relaxed">{vibeHelp[styleVibe]}</p>
          </div>

          {/* Available pieces counter note */}
          <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs text-stone-600 flex items-center justify-between">
            <span>Wardrobe Pieces available:</span>
            <span className="font-bold text-stone-900">{(wardrobeItems || []).length} items</span>
          </div>

          <button
            id="generate-ai-outfit-btn"
            onClick={() => handleGenerateRecommendation(0)}
            disabled={isLoading}
            className="w-full py-3.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Analyzing Wardrobe Palette...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate AI Outfit Look</span>
              </>
            )}
          </button>
        </div>

        {/* Right: Recommendation Results */}
        <div className="lg:col-span-7">
          {recommendationResult ? (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-6">
              {/* Title and Save action */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                    {recommendationResult.fit === 'good' ? 'Curated Recommendation' : recommendationResult.fit === 'none' ? 'No Match Yet' : recommendationResult.fit === 'partial' ? 'Partial Match' : 'Best Available - Weak Match'}
                  </span>
                  <h3 className="text-xl font-bold text-stone-900 font-serif mt-1">
                    {recommendationResult.outfitName}
                  </h3>
                  <p className="text-xs text-stone-600">
                    {occasion} • {season} • {styleVibe}
                  </p>
                </div>

                {recommendationResult.alternatives > 1 && (
                  <button id="another-ai-outfit-btn" onClick={() => handleGenerateRecommendation(variant + 1)} className="flex items-center gap-2 px-4 py-2 bg-white border border-stone-300 text-stone-800 text-xs font-semibold rounded-xl cursor-pointer self-start sm:self-auto">
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Try Another</span>
                  </button>
                )}
                <button
                  id="save-ai-outfit-btn"
                  onClick={handleSaveToWardrobeOutfits}
                  disabled={recommendationResult.itemIds.length === 0}
                  className="disabled:opacity-40 flex items-center gap-2 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer self-start sm:self-auto"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Outfit</span>
                </button>
              </div>

              {/* Garment Cards Grid */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-stone-600">
                  Recommended Wardrobe Pieces ({(recommendedItems || []).length})
                </div>

                {recommendedItems.length === 0 && <p className="text-xs text-stone-600">No wardrobe pieces matched yet.</p>}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {(recommendedItems || []).map((item) => (
                    <div
                      key={item.id}
                      className="bg-stone-50 rounded-xl border border-stone-200 overflow-hidden"
                    >
                      <div className="aspect-[3/4] bg-stone-100">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-2.5 bg-white text-xs">
                        <div className="font-semibold text-stone-900 truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-stone-600">
                          {item.category} • {item.colour}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stylist Reasoning Box */}
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-stone-900 font-serif">
                  <Lightbulb className="w-4 h-4 text-amber-600" />
                  <span>AI Styling Reasoning</span>
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">
                  {recommendationResult.stylistAdvice}
                </p>
                {recommendationResult.warnings.length > 0 && (
                  <ul id="ai-fit-warnings" className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3 list-disc pl-6 space-y-1">
                    {recommendationResult.warnings.map((warning, index) => <li key={index}>{warning}</li>)}
                  </ul>
                )}
                {recommendationResult.reasons.length > 0 && (
                  <ul className="text-xs text-stone-700 leading-relaxed list-disc pl-4 space-y-1">
                    {recommendationResult.reasons.map((reason, index) => <li key={index}>{reason}</li>)}
                  </ul>
                )}
              </div>

              {recommendationResult.nameHint && <p className="text-[11px] text-stone-500">{recommendationResult.nameHint}</p>}
              {recommendationResult.suggestedListings.length > 0 && (
                <div id="ai-suggested-listings" className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-stone-600">Complete the look with pre-loved pieces</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {recommendationResult.suggestedListings.map((listing) => (
                      <button key={listing.id} type="button" onClick={() => setActiveView('marketplace')} className="text-left bg-stone-50 rounded-xl border border-stone-200 overflow-hidden hover:border-stone-400 cursor-pointer">
                        <div className="aspect-[3/4] bg-stone-100"><img src={listing.imageUrl} alt={listing.name} className="w-full h-full object-cover" /></div>
                        <div className="p-2.5 bg-white text-xs">
                          <div className="font-semibold text-stone-900 truncate">{listing.name}</div>
                          <div className="text-[11px] text-stone-600">{listing.colour} • Size {listing.size} • ${Number(listing.price).toFixed(0)}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sustainability Footprint Box */}
              <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Sustainable Impact</span>
                </div>
                <p className="text-[11px] text-emerald-800">
                  {recommendationResult.sustainabilityTip}
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-12 text-center border border-stone-200 shadow-sm space-y-4">
              <div className="w-16 h-16 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-stone-900 font-serif">
                Ready to assemble your next look
              </h3>
              <p className="text-xs text-stone-600 max-w-sm mx-auto">
                Select your occasion, season, and style preference on the left to trigger the AI outfit algorithm.
              </p>
              <button
                onClick={() => handleGenerateRecommendation(0)}
                className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-xs"
              >
                Curate Outfit Now
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
