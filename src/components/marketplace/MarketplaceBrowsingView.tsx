import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Filter,
  ShoppingBag,
  Heart,
  Tag,
  Star,
  Sparkles,
  ArrowUpDown,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MarketplaceProduct } from '../../types';
import { ProductDetailsModal } from './ProductDetailsModal';

export const MarketplaceBrowsingView: React.FC = () => {
  const {
    marketplaceProducts,
    addToCart,
    toggleWishlist,
    isInWishlist,
    selectedProduct,
    setSelectedProduct,
  } = useApp();

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const { globalSearch: headerSearch } = useApp();
  useEffect(() => { setSearchQuery(headerSearch); }, [headerSearch]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSize, setSelectedSize] = useState<string>('All');
  const [selectedColour, setSelectedColour] = useState<string>('All');
  const [selectedCondition, setSelectedCondition] = useState<string>('All');
  const [maxPrice, setMaxPrice] = useState<number>(300);
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high'>('featured');

  const categories = ['All', 'Outerwear', 'Tops', 'Bottoms', 'Dresses', 'Shoes', 'Accessories'];
  const sizes = ['All', 'XS', 'S', 'M', 'L', 'XL', '29W', '30W', '36 EU', '38 EU', '39 EU', '41 EU', 'Medium', 'One Size'];
  const colours = ['All', 'Grey', 'Cream', 'Denim', 'Olive', 'Black', 'Navy', 'Brown', 'Burgundy', 'White'];

  const filteredProducts = useMemo(() => {
    return (marketplaceProducts || [])
      .filter((p) => {
        if (!p || p.status !== 'active') return false;

        const matchSearch =
          searchQuery.trim() === '' ||
          (p.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.sellerName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.description || '').toLowerCase().includes(searchQuery.toLowerCase());

        const matchCat = selectedCategory === 'All' || p.category === selectedCategory;
        const matchSize = selectedSize === 'All' || p.size === selectedSize;
        const matchColour = selectedColour === 'All' || (p.colour || '').toLowerCase() === selectedColour.toLowerCase();
        const matchCondition = selectedCondition === 'All' || p.condition === selectedCondition;
        const matchPrice = (p.price ?? 0) <= maxPrice;

        return matchSearch && matchCat && matchSize && matchColour && matchCondition && matchPrice;
      })
      .sort((a, b) => {
        if (sortBy === 'price-low') return a.price - b.price;
        if (sortBy === 'price-high') return b.price - a.price;
        return 0; // featured default
      });
  }, [
    marketplaceProducts,
    searchQuery,
    selectedCategory,
    selectedSize,
    selectedColour,
    selectedCondition,
    maxPrice,
    sortBy,
  ]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900 rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden shadow-sm">
        <div className="relative z-10 max-w-xl space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-800/60">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Sustainable Circular Marketplace</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold font-serif leading-tight">
            Curated Pre-Loved Luxury & Capsule Essentials
          </h2>
          <p className="text-xs sm:text-sm text-stone-300">
            Extend the life cycle of premium clothing. Verified quality, transparent condition ratings, and circular fashion economy.
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="marketplace-search-input"
              type="text"
              placeholder="Search pre-loved items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            />
          </div>

          {/* Category */}
          <div>
            <select
              id="marketplace-category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>

          {/* Size */}
          <div>
            <select
              id="marketplace-size-filter"
              value={selectedSize}
              onChange={(e) => setSelectedSize(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            >
              {sizes.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All Sizes' : `Size: ${s}`}
                </option>
              ))}
            </select>
          </div>

          {/* Colour */}
          <div>
            <select
              id="marketplace-colour-filter"
              value={selectedColour}
              onChange={(e) => setSelectedColour(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            >
              {colours.map((col) => (
                <option key={col} value={col}>
                  {col === 'All' ? 'All Colours' : col}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div>
            <select
              id="marketplace-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            >
              <option value="featured">Featured Curations</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Price Slider and Condition tags */}
        <div className="pt-2 border-t border-stone-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <span className="text-xs font-semibold text-stone-700 whitespace-nowrap">
              Max Price: ${maxPrice}
            </span>
            <input
              id="price-range-slider"
              type="range"
              min={30}
              max={300}
              step={10}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-32 sm:w-44 accent-stone-900"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-stone-600 font-medium">Condition:</span>
            {['All', 'Like New', 'Excellent', 'Good'].map((cond) => (
              <button
                key={cond}
                onClick={() => setSelectedCondition(cond)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  selectedCondition === cond
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {cond}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Product Results Grid */}
      {(filteredProducts || []).length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-stone-200">
          <Tag className="w-10 h-10 text-stone-300 mx-auto mb-2" />
          <h3 className="text-base font-bold text-stone-900 font-serif">
            No marketplace items match your filter
          </h3>
          <p className="text-xs text-stone-600 mt-1 max-w-sm mx-auto">
            Try adjusting your maximum price or search keywords.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setSelectedSize('All');
              setSelectedColour('All');
              setSelectedCondition('All');
              setMaxPrice(300);
            }}
            className="mt-4 px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-semibold cursor-pointer"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {(filteredProducts || []).map((product) => {
            const isFavorited = isInWishlist(product.id);
            return (
              <div
                key={product.id}
                id={`product-card-${product.id}`}
                className="group bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                {/* Product Image */}
                <div
                  className="relative aspect-[3/4] bg-stone-100 overflow-hidden cursor-pointer"
                  onClick={() => setSelectedProduct(product)}
                >
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />

                  <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-white/95 text-stone-800 shadow-xs backdrop-blur-xs">
                      {product.condition}
                    </span>
                  </div>

                  <button
                    id={`wishlist-toggle-${product.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWishlist(product.id);
                    }}
                    className={`absolute top-2.5 right-2.5 p-1.5 rounded-full shadow-xs backdrop-blur-xs transition-colors cursor-pointer ${
                      isFavorited
                        ? 'bg-rose-500 text-white'
                        : 'bg-white/90 text-stone-600 hover:text-stone-900 hover:bg-white'
                    }`}
                    title={isFavorited ? 'Remove from wishlist' : 'Save to wishlist'}
                  >
                    <Heart className={`w-4 h-4 ${isFavorited ? 'fill-white' : ''}`} />
                  </button>
                </div>

                {/* Content */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-stone-600 mb-1">
                      <span className="truncate">{product.sellerName}</span>
                      <span>Size {product.size}</span>
                    </div>

                    <h3
                      onClick={() => setSelectedProduct(product)}
                      className="font-medium text-xs text-stone-900 line-clamp-2 hover:text-emerald-700 cursor-pointer"
                    >
                      {product.name}
                    </h3>
                  </div>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold text-stone-900 font-serif">
                        ${product.price}
                      </span>
                      {product.originalPrice && (
                        <span className="ml-1.5 text-[11px] text-stone-400 line-through">
                          ${product.originalPrice}
                        </span>
                      )}
                    </div>

                    <button
                      id={`add-to-cart-btn-${product.id}`}
                      onClick={() => addToCart(product, 1)}
                      className="p-2 rounded-xl bg-stone-100 hover:bg-stone-900 hover:text-white text-stone-800 transition-all cursor-pointer shadow-2xs"
                      title="Add to Shopping Cart"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Product Details Modal */}
      {selectedProduct && (
        <ProductDetailsModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
};
