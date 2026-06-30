import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import io from 'socket.io-client';
import {
  useGetRestaurantQuery,
  useCreateReservationMutation,
  useConfirmReservationMutation,
  useJoinWaitlistMutation,
} from '../features/apiSlice';
import { MapPin, Calendar, Clock, Users, ShieldAlert, CheckCircle2, Ticket } from 'lucide-react';

// Helper to dynamically load Razorpay script
const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const RestaurantDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  // Form states
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('19:00-21:00');
  const [guestCount, setGuestCount] = useState(2);
  const [loadingAction, setLoadingAction] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(null);

  // Waitlist suggest state
  const [suggestWaitlist, setSuggestWaitlist] = useState(false);
  const [waitlistStatus, setWaitlistStatus] = useState(null);

  // RTK Queries
  const { data: restRes, isLoading, refetch } = useGetRestaurantQuery(id);
  const [createBooking] = useCreateReservationMutation();
  const [confirmBooking] = useConfirmReservationMutation();
  const [joinQueue] = useJoinWaitlistMutation();

  // Socket Connection for live updates
  useEffect(() => {
    const socket = io('http://localhost:5000');
    socket.emit('register', user?.id || 'guest');
    socket.emit('joinRestaurant', id);

    // Listen to live availability modifications
    socket.on('availabilityUpdate', (data) => {
      console.log('Socket live update received:', data);
      refetch(); // Refetch restaurant info or tables if changed
    });

    return () => {
      socket.emit('leaveRestaurant', id);
      socket.disconnect();
    };
  }, [id, user, refetch]);

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/auth');
      return;
    }

    setLoadingAction(true);
    setSuggestWaitlist(false);
    setWaitlistStatus(null);
    setBookingSuccess(null);

    try {
      // 1. Send allocation request
      const checkoutRes = await createBooking({
        restaurantId: id,
        date,
        timeSlot,
        guestCount,
      }).unwrap();

      // 2. Open Razorpay payment gateway
      const isScriptLoaded = await loadRazorpayScript();
      if (!isScriptLoaded) {
        alert('Failed to load payment checkout SDK. Please verify internet connection.');
        setLoadingAction(false);
        return;
      }

      const { reservation, paymentId, razorpayOrder } = checkoutRes;

      const paymentOptions = {
        key: 'rzp_test_mockkey123', // matching backend config
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: 'DineBook Reservation',
        description: `Booking Fee for ${restRes?.data.name}`,
        order_id: razorpayOrder.id,
        handler: async (response) => {
          try {
            // Send confirmation verification payload
            const confirmRes = await confirmBooking({
              paymentId,
              razorpayOrderId: response.razorpay_order_id || razorpayOrder.id,
              razorpayPaymentId: response.razorpay_payment_id || `mock_pay_${Date.now()}`,
              razorpaySignature: response.razorpay_signature || 'mock_sig',
            }).unwrap();

            setBookingSuccess(confirmRes.data);
            setLoadingAction(false);
          } catch (err) {
            alert(err.data?.message || 'Payment confirmation failed.');
            setLoadingAction(false);
          }
        },
        prefill: {
          name: user?.name,
          email: user?.email,
          contact: user?.phone,
        },
        theme: {
          color: '#9e6256',
        },
      };

      if (razorpayOrder.mock) {
        // Simulated local checkout dialog modal (bypass Razorpay interface during tests/mocks)
        const proceedMock = window.confirm(
          `[SIMULATION MODE]\nNo Razorpay API key provided. Would you like to simulate a successful payment of ₹500 for this reservation?`
        );
        if (proceedMock) {
          // Trigger the handler directly
          paymentOptions.handler({
            razorpay_order_id: razorpayOrder.id,
            razorpay_payment_id: `mock_pay_${Date.now()}`,
            razorpay_signature: 'mock_sig_signature123',
          });
        } else {
          setLoadingAction(false);
        }
      } else {
        const rzp = new window.Razorpay(paymentOptions);
        rzp.open();
      }
    } catch (err) {
      if (err.data?.suggestWaitlist) {
        setSuggestWaitlist(true);
      } else {
        alert(err.data?.message || 'Reservation booking failed.');
      }
      setLoadingAction(false);
    }
  };

  const handleJoinWaitlist = async () => {
    setLoadingAction(true);
    try {
      await joinQueue({
        restaurantId: id,
        date,
        timeSlot,
        guestCount,
      }).unwrap();
      setWaitlistStatus('Success');
      setSuggestWaitlist(false);
    } catch (err) {
      alert(err.data?.message || 'Could not join the waitlist.');
    }
    setLoadingAction(false);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const restaurant = restRes?.data;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {bookingSuccess ? (
        <div className="max-w-xl mx-auto glass p-8 rounded-3xl border border-emerald-500/35 text-center my-12">
          <CheckCircle2 className="h-16 w-16 text-emerald-400 mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-slate-100 mb-2">Booking Confirmed!</h2>
          <p className="text-slate-400 text-sm mb-6">
            Your table reservation has been locked in and payment verified. A confirmation SMS/Email has been dispatched.
          </p>

          <div className="bg-slate-900/80 rounded-xl p-5 border border-slate-800 text-left space-y-2.5 text-xs mb-8">
            <p><strong className="text-slate-400">Restaurant:</strong> {restaurant?.name}</p>
            <p><strong className="text-slate-400">Date:</strong> {new Date(bookingSuccess.date).toDateString()}</p>
            <p><strong className="text-slate-400">Time Slot:</strong> {bookingSuccess.timeSlot}</p>
            <p><strong className="text-slate-400">Guests:</strong> {bookingSuccess.guestCount} Diners</p>
            <p><strong className="text-slate-400">Booking Fee Paid:</strong> ₹500 (Processed via Razorpay)</p>
          </div>

          <div className="flex space-x-4">
            <button
              onClick={() => navigate('/bookings')}
              className="flex-1 bg-brand-650 hover:bg-brand-600 text-white font-semibold py-2.5 rounded-xl text-sm transition-all"
            >
              View My Bookings
            </button>
            <button
              onClick={() => setBookingSuccess(null)}
              className="flex-1 bg-slate-905 hover:bg-slate-900 border border-slate-800 text-slate-300 py-2.5 rounded-xl text-sm transition-all"
            >
              Book Another Table
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cover Details */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-3xl overflow-hidden h-80 relative border border-slate-850">
              <img
                src={restaurant?.images[0] || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80'}
                alt={restaurant?.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>
              <div className="absolute bottom-6 left-6 right-6">
                <h1 className="text-3xl sm:text-4xl font-extrabold text-white mb-2">{restaurant?.name}</h1>
                <p className="text-slate-300 text-xs sm:text-sm flex items-center space-x-1">
                  <MapPin className="h-4 w-4 text-brand-400 shrink-0" />
                  <span>{restaurant?.address}, {restaurant?.city}</span>
                </p>
              </div>
            </div>

            <div className="glass p-6 rounded-2xl border border-slate-850 space-y-4">
              <h3 className="text-xl font-bold text-slate-200">About the Venue</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{restaurant?.description}</p>
              
              <div className="border-t border-slate-800 pt-4">
                <p className="text-xs font-semibold text-slate-400 uppercase mb-2">Cuisine Specialties</p>
                <div className="flex flex-wrap gap-2">
                  {restaurant?.cuisineCategories.map((c) => (
                    <span key={c} className="text-xs bg-brand-950/60 border border-brand-900/30 text-brand-300 px-3 py-1 rounded-full">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Booking Widget Form */}
          <div className="lg:col-span-1">
            <div className="glass p-6 rounded-2xl border border-slate-800 sticky top-24 space-y-6">
              <div>
                <h3 className="text-xl font-bold text-slate-200">Book a Table</h3>
                <p className="text-xs text-slate-400 mt-1">Pre-booking fee ₹500 (fully refundable on cancellation)</p>
              </div>

              {suggestWaitlist ? (
                <div className="bg-amber-950/40 border border-amber-800/40 p-4 rounded-xl space-y-4">
                  <div className="flex items-start space-x-2">
                    <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-bold text-amber-300">All Tables Occupied</h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        There are no matching tables for {guestCount} guests in this slot. You can join the waitlist and get auto-allocated if someone cancels.
                      </p>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <button
                      onClick={handleJoinWaitlist}
                      disabled={loadingAction}
                      className="flex-1 bg-amber-600 hover:bg-amber-500 text-white font-semibold py-2 rounded-lg text-xs transition-all"
                    >
                      {loadingAction ? 'Joining...' : 'Join Waitlist'}
                    </button>
                    <button
                      onClick={() => setSuggestWaitlist(false)}
                      className="bg-slate-900 hover:bg-slate-800 text-slate-300 px-3 py-2 rounded-lg text-xs transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : waitlistStatus === 'Success' ? (
                <div className="bg-emerald-950/40 border border-emerald-800/40 p-4 rounded-xl flex items-start space-x-3">
                  <Ticket className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-emerald-300">Joined Waitlist</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      You are in the queue! We will notify you via Email and Push notifications once a table frees up.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleBooking} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">Select Date</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                        className="bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-lg w-full pl-10 pr-4 py-2.5 text-sm text-slate-100 outline-none transition-colors"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">Select Time Slot</label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                      <select
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                        className="bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-lg w-full pl-10 pr-4 py-2.5 text-sm text-slate-100 outline-none transition-colors"
                      >
                        <option value="12:00-14:00">Lunch (12:00 PM - 02:00 PM)</option>
                        <option value="19:00-21:00">Dinner First Half (07:00 PM - 09:00 PM)</option>
                        <option value="21:00-23:00">Dinner Second Half (09:00 PM - 11:00 PM)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">Guests / Seats</label>
                    <div className="relative">
                      <Users className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={guestCount}
                        onChange={(e) => setGuestCount(parseInt(e.target.value))}
                        className="bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-lg w-full pl-10 pr-4 py-2.5 text-sm text-slate-100 outline-none transition-colors"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loadingAction}
                    className="w-full bg-gradient-to-r from-brand-650 to-brand-750 hover:from-brand-500 hover:to-brand-650 text-white font-semibold py-3 rounded-xl text-sm shadow-lg transition-all"
                  >
                    {loadingAction ? 'Processing Reservation...' : 'Reserve Table'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RestaurantDetails;
// (Clickable link: c:/Users/yakav/Desktop/Dine Booking System/frontend/src/pages/RestaurantDetails.jsx)
