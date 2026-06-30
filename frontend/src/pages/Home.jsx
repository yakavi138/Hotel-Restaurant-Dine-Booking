import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGetRestaurantsQuery, useLazyGetRestaurantsByLocationQuery } from '../features/apiSlice';
import { MapPin, Search, Star, DollarSign, Award, Compass, RefreshCw } from 'lucide-react';

const CUISINES = ['Italian', 'Continental', 'North Indian', 'Mughlai', 'Asian', 'Chinese', 'Thai', 'Desserts'];
const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Pune', 'Chennai'];

const Home = () => {
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [selectedCuisines, setSelectedCuisines] = useState([]);
  const [price, setPrice] = useState('');
  const [rating, setRating] = useState('');

  // Location search state
  const [coords, setCoords] = useState(null);
  const [isLocating, setIsLocating] = useState(false);

  // RTK Queries
  const { data: normalRes, isLoading: isLoadingNormal, refetch } = useGetRestaurantsQuery({
    search: search || undefined,
    city: city || undefined,
    cuisine: selectedCuisines.length > 0 ? selectedCuisines.join(',') : undefined,
    price: price || undefined,
    rating: rating || undefined,
  }, { skip: !!coords });

  const [triggerLocationQuery, { data: locationRes, isLoading: isLoadingLocation }] = useLazyGetRestaurantsByLocationQuery();

  const handleCuisineToggle = (cuisine) => {
    if (selectedCuisines.includes(cuisine)) {
      setSelectedCuisines(selectedCuisines.filter((c) => c !== cuisine));
    } else {
      setSelectedCuisines([...selectedCuisines, cuisine]);
    }
    setCoords(null); // Clear location search when toggle filters
  };

  const handleNearMe = () => {
    setIsLocating(true);
    setSearch('');
    setCity('');
    setSelectedCuisines([]);
    setPrice('');
    setRating('');

    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      setIsLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCoords({ lat: latitude, lng: longitude });
        triggerLocationQuery({ lat: latitude, lng: longitude, distance: 10000 });
        setIsLocating(false);
      },
      (error) => {
        console.error('Geolocation error:', error);
        alert('Could not retrieve your location. Showing default listings.');
        setIsLocating(false);
        setCoords(null);
      }
    );
  };

  const clearLocationFilter = () => {
    setCoords(null);
    refetch();
  };

  const displayedRestaurants = coords ? locationRes?.data : normalRes?.data;
  const isLoading = coords ? isLoadingLocation : isLoadingNormal;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Hero section */}
      <div className="relative rounded-3xl overflow-hidden mb-12 p-8 sm:p-16 text-center bg-gradient-to-br from-slate-900 via-slate-950 to-brand-950 border border-slate-800 shadow-2xl">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-brand-300 via-slate-900 to-slate-950"></div>
        <h1 className="text-4xl sm:text-6xl font-extrabold mb-4 tracking-tight leading-none">
          Reserve Your Table at the <span className="gold-gradient-text">Finest Dining</span>
        </h1>
        <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto mb-8 font-sans">
          Discover handpicked restaurants, view live seat maps, and secure your dining spot instantly with secure payment.
        </p>

        {/* Search Bar */}
        <div className="max-w-xl mx-auto bg-slate-900/90 border border-slate-800 focus-within:border-brand-500 rounded-2xl flex items-center px-4 py-3 shadow-lg transition-colors">
          <Search className="h-5 w-5 text-slate-500 mr-3 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCoords(null);
            }}
            placeholder="Search by restaurant name..."
            className="bg-transparent text-sm text-slate-100 placeholder-slate-500 outline-none w-full"
          />
          <button
            onClick={handleNearMe}
            disabled={isLocating}
            className="flex items-center space-x-1.5 bg-brand-950/60 hover:bg-brand-900/60 text-brand-300 hover:text-brand-200 border border-brand-800/40 text-xs px-3.5 py-1.5 rounded-xl transition-all"
          >
            <Compass className={`h-3.5 w-3.5 ${isLocating ? 'animate-spin' : ''}`} />
            <span>Near Me</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass p-6 rounded-2xl border border-slate-800 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-200 text-lg">Filters</h3>
              {coords && (
                <button onClick={clearLocationFilter} className="text-xs text-brand-400 hover:underline">
                  Reset Proximity
                </button>
              )}
            </div>

            {/* City Selection */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">City</label>
              <select
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setCoords(null);
                }}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-brand-500"
              >
                <option value="">All Cities</option>
                {CITIES.map((c) => (
                  <option key={c} value={c.toLowerCase()}>{c}</option>
                ))}
              </select>
            </div>

            {/* Price Range */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Pricing Bracket</label>
              <div className="grid grid-cols-3 gap-2">
                {['Budget', 'Mid-range', 'Fine Dining'].map((p) => (
                  <button
                    key={p}
                    onClick={() => {
                      setPrice(price === p ? '' : p);
                      setCoords(null);
                    }}
                    className={`text-[10px] font-semibold py-2 rounded-lg border transition-all ${
                      price === p
                        ? 'bg-brand-500/20 text-brand-300 border-brand-500/60 shadow'
                        : 'bg-slate-900/60 border-slate-850 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Ratings Selection */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Minimum Rating</label>
              <select
                value={rating}
                onChange={(e) => {
                  setRating(e.target.value);
                  setCoords(null);
                }}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-brand-500"
              >
                <option value="">Any Rating</option>
                <option value="4.5">4.5+ ★ Premium</option>
                <option value="4.0">4.0+ ★ Good</option>
                <option value="3.5">3.5+ ★ Standard</option>
              </select>
            </div>

            {/* Cuisines Grid */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Cuisines</label>
              <div className="flex flex-wrap gap-1.5">
                {CUISINES.map((c) => {
                  const active = selectedCuisines.includes(c);
                  return (
                    <button
                      key={c}
                      onClick={() => handleCuisineToggle(c)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                        active
                          ? 'bg-brand-650 text-white border-brand-500/50'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Restaurant Listing Grid */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-4">
              <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 text-sm">Searching restaurant availability...</p>
            </div>
          ) : displayedRestaurants && displayedRestaurants.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {displayedRestaurants.map((res) => (
                <div key={res._id} className="glass glass-hover rounded-2xl overflow-hidden flex flex-col h-full group border border-slate-800/80">
                  <div className="h-48 overflow-hidden relative">
                    <img
                      src={res.images[0] || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80'}
                      alt={res.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 right-3 bg-slate-900/90 backdrop-blur border border-slate-800 text-amber-400 text-xs font-bold px-2 py-1 rounded-lg flex items-center space-x-1 shadow">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      <span>{res.averageRating.toFixed(1)}</span>
                    </div>

                    <div className="absolute bottom-3 left-3 bg-brand-950/80 backdrop-blur text-brand-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider border border-brand-800/40">
                      {res.pricingRange}
                    </div>
                  </div>

                  <div className="p-5 flex flex-col flex-grow">
                    <h3 className="text-lg font-bold text-slate-100 mb-1 group-hover:text-brand-300 transition-colors">
                      {res.name}
                    </h3>
                    <p className="text-xs text-slate-400 mb-3 flex items-center space-x-1">
                      <MapPin className="h-3 w-3 shrink-0 text-slate-500" />
                      <span className="truncate">{res.address}, {res.city}</span>
                    </p>
                    <p className="text-xs text-slate-300 line-clamp-2 mb-4 flex-grow">
                      {res.description}
                    </p>

                    <div className="flex flex-wrap gap-1 mb-4">
                      {res.cuisineCategories.slice(0, 3).map((c) => (
                        <span key={c} className="text-[10px] bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded-md">
                          {c}
                        </span>
                      ))}
                    </div>

                    <Link
                      to={`/restaurants/${res._id}`}
                      className="w-full bg-slate-900 hover:bg-brand-950 border border-brand-800/30 hover:border-brand-700/60 text-brand-300 hover:text-white text-center py-2.5 rounded-xl text-sm font-semibold transition-all"
                    >
                      Book Table
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="glass p-12 text-center rounded-2xl border border-slate-800 flex flex-col items-center justify-center">
              <Award className="h-12 w-12 text-slate-600 mb-4" />
              <h4 className="text-xl font-bold text-slate-200">No Restaurants Found</h4>
              <p className="text-slate-400 text-sm mt-1 max-w-sm">
                Try widening your search queries, choosing a different city, or resetting the location criteria.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Home;
// (Clickable link: c:/Users/yakav/Desktop/Dine Booking System/frontend/src/pages/Home.jsx)
