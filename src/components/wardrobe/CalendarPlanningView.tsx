import React, { useEffect, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Sparkles,
  Layers,
  Clock,
  Check,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const CalendarPlanningView: React.FC = () => {
  const {
    calendarEntries,
    outfits,
    wardrobeItems,
    assignOutfitToDate,
    removeCalendarEntry,
    setActiveView,
    showToast, refreshData } = useApp();
  useEffect(() => { void refreshData(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Start on the real current month, with today selected (local date, not UTC).
  const toDateString = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const [currentDate, setCurrentDate] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1); });
  const [selectedDate, setSelectedDate] = useState<string>(() => toDateString(new Date()));
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  // Modal assign form state
  const [selectedOutfitId, setSelectedOutfitId] = useState<string>(outfits[0]?.id || '');
  const [notes, setNotes] = useState('');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Helper to format date string YYYY-MM-DD
  const formatDateString = (day: number) => {
    const m = String(month + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${year}-${m}-${d}`;
  };

  const handleDateClick = (dateStr: string) => {
    setSelectedDate(dateStr);
    const existing = (calendarEntries || []).find((e) => e.date === dateStr);
    if (!existing) {
      setIsAssignModalOpen(true);
    }
  };

  const handleAssignOutfit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOutfitId) {
      showToast('Please pick an outfit to assign', 'error');
      return;
    }

    assignOutfitToDate(selectedDate, selectedOutfitId, notes);
    setIsAssignModalOpen(false);
    setNotes('');
  };

  // Current selected entry
  const selectedEntry = (calendarEntries || []).find((e) => e.date === selectedDate);
  const selectedOutfit = (outfits || []).find((o) => o.id === selectedEntry?.outfitId);
  const selectedOutfitItems = (wardrobeItems || []).filter((i) =>
    selectedOutfit?.itemIds ? (selectedOutfit.itemIds || []).includes(i.id) : false
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 font-serif">
            Wardrobe Calendar Planner
          </h2>
          <p className="text-xs text-stone-600 mt-0.5">
            Schedule outfit combinations for upcoming events, meetings, and trips.
          </p>
        </div>

        <button
          onClick={() => setActiveView('outfit-creation')}
          className="flex items-center gap-2 px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl transition-all cursor-pointer"
        >
          <Layers className="w-4 h-4 text-emerald-600" />
          <span>Create New Outfit</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Monthly Calendar Grid */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-5">
          {/* Calendar Month Navigation */}
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-stone-900 font-serif">
              {monthNames[month]} {year}
            </h3>

            <div className="flex items-center gap-1.5">
              <button
                id="cal-prev-month-btn"
                onClick={prevMonth}
                className="p-2 rounded-xl hover:bg-stone-100 text-stone-700 transition-colors"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                id="cal-today-btn"
                onClick={() => { const now = new Date(); setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1)); setSelectedDate(toDateString(now)); }}
                className="px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 rounded-lg"
              >
                Today
              </button>
              <button
                id="cal-next-month-btn"
                onClick={nextMonth}
                className="p-2 rounded-xl hover:bg-stone-100 text-stone-700 transition-colors"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold uppercase tracking-wider text-stone-600 pb-2 border-b border-stone-100">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {/* Empty slots for start of month */}
            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-20 sm:h-24 rounded-xl bg-stone-50/40 opacity-40" />
            ))}

            {/* Days of month */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const dateStr = formatDateString(day);
              const isSelected = selectedDate === dateStr;
              const entry = (calendarEntries || []).find((e) => e.date === dateStr);
              const outfit = entry ? (outfits || []).find((o) => o.id === entry.outfitId) : null;
              const previewItem = outfit
                ? (wardrobeItems || []).find((w) => (outfit.itemIds || []).includes(w.id))
                : null;

              return (
                <div
                  key={dateStr}
                  id={`cal-day-${day}`}
                  onClick={() => handleDateClick(dateStr)}
                  className={`h-20 sm:h-24 p-1.5 sm:p-2 rounded-xl border flex flex-col justify-between transition-all cursor-pointer group relative overflow-hidden ${
                    isSelected
                      ? 'border-stone-900 bg-stone-50 ring-2 ring-stone-900/10'
                      : 'border-stone-200 hover:border-stone-400 bg-white hover:bg-stone-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className={isSelected ? 'text-stone-900 font-bold' : 'text-stone-700'}>
                      {day}
                    </span>
                    {entry && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                    )}
                  </div>

                  {/* Outfit Thumbnail / Badge on day */}
                  {outfit ? (
                    <div className="mt-1 flex items-center gap-1 bg-white p-1 rounded-lg border border-stone-200 shadow-2xs">
                      {previewItem && (
                        <img
                          src={previewItem.imageUrl}
                          alt={outfit.name}
                          className="w-5 h-5 sm:w-6 sm:h-6 rounded object-cover shrink-0"
                        />
                      )}
                      <span className="text-[10px] font-medium text-stone-900 truncate leading-tight">
                        {outfit.name}
                      </span>
                    </div>
                  ) : (
                    <div className="text-[10px] text-stone-300 opacity-0 group-hover:opacity-100 transition-opacity text-center flex items-center justify-center gap-0.5">
                      <Plus className="w-3 h-3" /> Plan
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Details Panel: Selected Date Overview */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Planned for Date
                </div>
                <h3 className="text-base font-bold text-stone-900 font-serif">
                  {selectedDate}
                </h3>
              </div>

              {selectedEntry && (
                <button
                  id="remove-calendar-plan-btn"
                  onClick={() => removeCalendarEntry(selectedEntry.id)}
                  className="text-xs text-rose-600 hover:text-rose-800 p-1.5 rounded-lg hover:bg-rose-50 flex items-center gap-1 cursor-pointer"
                  title="Remove plan"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            {selectedEntry && selectedOutfit ? (
              <div className="space-y-4">
                <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                  <div className="text-sm font-bold text-stone-900 font-serif">
                    {selectedOutfit.name}
                  </div>
                  <div className="text-xs text-stone-600 mt-0.5">
                    {selectedOutfit.occasion} • {selectedOutfit.season}
                  </div>
                  {selectedEntry.notes && (
                    <div className="mt-2 text-xs text-stone-700 bg-white p-2.5 rounded-lg border border-stone-200 italic">
                      "{selectedEntry.notes}"
                    </div>
                  )}
                </div>

                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-stone-600 mb-2">
                    Outfit Garments ({(selectedOutfitItems || []).length})
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {selectedOutfitItems.map((item) => (
                      <div
                        key={item.id}
                        className="bg-stone-50 rounded-xl border border-stone-200 p-2 flex items-center gap-2"
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1 text-[11px]">
                          <div className="font-semibold text-stone-900 truncate">
                            {item.name}
                          </div>
                          <div className="text-stone-600 text-[10px]">
                            {item.category}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  id="reassign-outfit-btn"
                  onClick={() => setIsAssignModalOpen(true)}
                  className="w-full py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  Change Assigned Look
                </button>
              </div>
            ) : (
              <div className="text-center py-8 space-y-3">
                <div className="w-10 h-10 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
                  <CalendarIcon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-stone-800">
                    No outfit planned for this day
                  </p>
                  <p className="text-[11px] text-stone-600 mt-0.5">
                    Assign a saved combination to stay organized.
                  </p>
                </div>
                <button
                  id="assign-new-plan-btn"
                  onClick={() => setIsAssignModalOpen(true)}
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Assign Outfit</span>
                </button>
              </div>
            )}
          </div>

          {/* Upcoming Schedule List */}
          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
              Upcoming Schedule ({(calendarEntries || []).length})
            </h3>
            <div className="space-y-2">
              {(calendarEntries || []).map((entry) => {
                const outfit = (outfits || []).find((o) => o.id === entry.outfitId);
                return (
                  <div
                    key={entry.id}
                    onClick={() => setSelectedDate(entry.date)}
                    className={`p-3 rounded-xl border text-xs flex items-center justify-between cursor-pointer transition-all ${
                      selectedDate === entry.date
                        ? 'border-stone-900 bg-stone-50 font-semibold'
                        : 'border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <div>
                      <div className="text-stone-900 font-medium">{entry.date}</div>
                      <div className="text-stone-600 text-[11px]">
                        {outfit?.name || 'Assigned Look'}
                      </div>
                    </div>
                    <span className="text-[10px] text-stone-600 bg-stone-100 px-2 py-0.5 rounded-md">
                      {outfit?.occasion || 'Everyday'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ASSIGN OUTFIT MODAL */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-stone-200 max-w-md w-full p-6 relative">
            <button
              onClick={() => setIsAssignModalOpen(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 p-1.5 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-stone-900 font-serif mb-1">
              Assign Outfit to {selectedDate}
            </h3>
            <p className="text-xs text-stone-600 mb-4">
              Select one of your saved outfit looks to wear on this day.
            </p>

            <form onSubmit={handleAssignOutfit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Select Outfit *
                </label>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {(outfits || []).map((outfit) => {
                    const isSelected = selectedOutfitId === outfit.id;
                    const items = (wardrobeItems || []).filter((i) =>
                      outfit.itemIds ? outfit.itemIds.includes(i.id) : false
                    );
                    return (
                      <div
                        key={outfit.id}
                        id={`select-outfit-option-${outfit.id}`}
                        onClick={() => setSelectedOutfitId(outfit.id)}
                        className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                          isSelected
                            ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-900'
                            : 'border-stone-200 hover:bg-stone-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex -space-x-2 overflow-hidden">
                            {(items.slice(0, 3) || []).map((item) => (
                              <img
                                key={item.id}
                                src={item.imageUrl}
                                alt={item.name}
                                className="w-8 h-8 rounded-full object-cover border-2 border-white"
                              />
                            ))}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-stone-900">
                              {outfit.name}
                            </div>
                            <div className="text-[10px] text-stone-600">
                              {outfit.occasion} • {(items || []).length} items
                            </div>
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-stone-900" />}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Event Note / Occasion (Optional)
                </label>
                <input
                  id="calendar-note-input"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Design critique meeting with team"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                />
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  id="confirm-assign-calendar-btn"
                  type="submit"
                  className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl shadow-xs"
                >
                  Save to Calendar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
